import { formatKoreanDate } from "./Dashboard";
import type { PaymentReceipt } from "./PaymentReceipt";
import type { BillingCycle, PlanId } from "./Plan";

export type PaymentMethodType = "card" | "kakao" | "naver" | "toss";
export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "canceled"
  | "refunded";

export const DEFAULT_BILLING_INTERVAL_DAYS = 30;

export interface BillingKeyRecord {
  userId: string;
  customerKey: string;
  billingKey: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  billingIntervalDays: number;
  cardCompany?: string | null;
  cardNumber?: string | null;
  issuedAtIso: string;
}

export interface DueBillingKeyRecord extends BillingKeyRecord {
  nextBillingAtIso: string;
  userEmail?: string | null;
  customerName?: string | null;
}

export interface TossBillingIssueRequest {
  authKey: string;
  customerKey: string;
}

export interface TossBillingIssueResponse {
  billingKey: string;
  customerKey: string;
  authenticatedAt?: string | null;
  cardCompany?: string | null;
  cardNumber?: string | null;
  card?: {
    number?: string | null;
    cardType?: string | null;
    ownerType?: string | null;
  } | null;
}

export interface TossBillingChargeRequest {
  billingKey: string;
  customerKey: string;
  amount: number;
  orderId: string;
  orderName: string;
  customerEmail?: string;
  customerName?: string;
}

export interface PaymentStatusRecord {
  orderNumber: string;
  userId: string | null;
  planId: PlanId;
  billingCycle: BillingCycle;
  status: PaymentStatus;
  totalAmountKrw: number;
  paymentMethod?: PaymentMethodType;
  paymentMethodDetail?: string | null;
  reasonCode?: string | null;
  reasonMessage?: string | null;
  updatedAtIso: string;
}

export interface PaymentConfirmRequest {
  paymentKey: string;
  orderId: string;
  amount: number;
}

export interface TossPaymentConfirmResponse {
  paymentKey: string;
  orderId: string;
  orderName: string;
  status: string;
  totalAmount: number;
  method?: string | null;
  easyPay?: {
    provider?: string | null;
  } | null;
  card?: {
    number?: string | null;
    company?: string | null;
  } | null;
  approvedAt?: string | null;
  receipt?: {
    url?: string | null;
  } | null;
}

export interface ConfirmedPaymentRecord {
  userId: string;
  orderNumber: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  paymentMethod: PaymentMethodType;
  paymentMethodDetail: string;
  subtotalKrw: number;
  vatKrw: number;
  totalAmountKrw: number;
  approvedAtIso: string;
  nextBillingAtIso: string;
  receiptUrl: string | null;
  pgTransactionId: string;
}

const ORDER_ID_REGEX = /^[A-Za-z0-9_-]{6,64}$/;

export function buildTossOrderId(
  planId: PlanId,
  billingCycle: BillingCycle,
  uniqueSuffix?: string
): string {
  const rawSuffix =
    uniqueSuffix ??
    (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : `${Date.now()}${Math.random().toString(36).slice(2, 8)}`);

  const safeSuffix = rawSuffix.replace(/[^A-Za-z0-9_-]/g, "");
  return `CN-${planId}-${billingCycle}-${safeSuffix}`.slice(0, 64);
}

export function buildTossOrderName(
  planName: string,
  billingCycle: BillingCycle
): string {
  const cycleLabel = billingCycle === "annual" ? "연간 구독" : "월간 구독";
  return `CloudNote ${planName} 플랜 (${cycleLabel})`;
}

export function validatePaymentConfirmInput(input: {
  paymentKey?: unknown;
  orderId?: unknown;
  amount?: unknown;
}):
  | { valid: true; data: PaymentConfirmRequest }
  | { valid: false; error: string } {
  const paymentKey =
    typeof input.paymentKey === "string" ? input.paymentKey.trim() : "";
  const orderId = typeof input.orderId === "string" ? input.orderId.trim() : "";
  const amount =
    typeof input.amount === "number"
      ? input.amount
      : typeof input.amount === "string" && input.amount.trim() !== ""
        ? Number(input.amount)
        : Number.NaN;

  if (!paymentKey) {
    return { valid: false, error: "결제 키(paymentKey)가 누락되었습니다." };
  }
  if (!ORDER_ID_REGEX.test(orderId)) {
    return { valid: false, error: "유효하지 않은 주문 번호(orderId)입니다." };
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    return { valid: false, error: "유효하지 않은 결제 금액입니다." };
  }

  return {
    valid: true,
    data: {
      paymentKey,
      orderId,
      amount,
    },
  };
}

export function verifyPaymentAmount(
  expectedPlanPriceKrw: number,
  requestedAmountKrw: number
): boolean {
  if (expectedPlanPriceKrw <= 0 || requestedAmountKrw <= 0) {
    return false;
  }
  return expectedPlanPriceKrw === requestedAmountKrw;
}

export function mapTossMethodToPaymentMethod(
  tossMethod?: string | null,
  easyPayProvider?: string | null,
  cardNumber?: string | null
): { paymentMethod: PaymentMethodType; detail: string } {
  if (tossMethod === "간편결제" && easyPayProvider) {
    if (easyPayProvider.includes("카카오")) {
      return { paymentMethod: "kakao", detail: easyPayProvider };
    }
    if (easyPayProvider.includes("네이버")) {
      return { paymentMethod: "naver", detail: easyPayProvider };
    }
    if (easyPayProvider.includes("토스")) {
      return { paymentMethod: "toss", detail: easyPayProvider };
    }
    return { paymentMethod: "card", detail: easyPayProvider };
  }

  if (tossMethod === "카드") {
    return {
      paymentMethod: "card",
      detail: cardNumber ? `신용/체크카드 (${cardNumber})` : "신용/체크카드",
    };
  }

  return {
    paymentMethod: "card",
    detail: tossMethod?.trim() || "토스페이먼츠 테스트 결제",
  };
}

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function computeNextBillingKstParts(
  approvedAtIso: string,
  billingCycle: BillingCycle
): { year: number; month: number; day: number } {
  const base = new Date(approvedAtIso);
  const safeBase = Number.isNaN(base.getTime()) ? new Date() : base;

  const kstDate = new Date(safeBase.getTime() + KST_OFFSET_MS);
  const baseYear = kstDate.getUTCFullYear();
  const baseMonth = kstDate.getUTCMonth();
  const baseDay = kstDate.getUTCDate();

  const totalMonths =
    baseYear * 12 + baseMonth + (billingCycle === "annual" ? 12 : 1);
  const year = Math.floor(totalMonths / 12);
  const month = totalMonths % 12;

  const lastDayOfTargetMonth = new Date(
    Date.UTC(year, month + 1, 0)
  ).getUTCDate();
  const day = Math.min(baseDay, lastDayOfTargetMonth);

  return { year, month, day };
}

/**
 * 시간(시/분/초)을 고려하지 않고 KST 날짜 기준으로 정확히 한 달 뒤(월간)
 * 또는 1년 뒤(연간) 자정(00:00:00+09:00)을 계산합니다. 말일 보정을 포함합니다.
 */
export function calculateNextBillingDate(
  approvedAtIso: string,
  billingCycle: BillingCycle = "monthly"
): Date {
  const { year, month, day } = computeNextBillingKstParts(
    approvedAtIso,
    billingCycle
  );
  return new Date(Date.UTC(year, month, day, 0, 0, 0, 0) - KST_OFFSET_MS);
}

/**
 * 시간은 제외하고 KST 기준 정확히 한 달(또는 1년) 뒤 날짜의 자정 ISO 문자열
 * (`YYYY-MM-DDT00:00:00+09:00`)을 반환합니다.
 */
export function formatNextBillingDateKstIso(
  approvedAtIso: string,
  billingCycle: BillingCycle = "monthly"
): string {
  const { year, month, day } = computeNextBillingKstParts(
    approvedAtIso,
    billingCycle
  );
  const mm = String(month + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}T00:00:00+09:00`;
}

/**
 * UTC/오프셋 ISO 문자열 또는 Date를 KST(Asia/Seoul, UTC+9) 날짜 키(`YYYY-MM-DD`)로 변환합니다.
 */
export function getKstDateKey(dateOrIso: Date | string): string | null {
  const date = typeof dateOrIso === "string" ? new Date(dateOrIso) : dateOrIso;
  if (Number.isNaN(date.getTime())) return null;
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  const year = kst.getUTCFullYear();
  const month = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const day = String(kst.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * UTC DB(`timestamptz`) 타임스탬프를 서버 타임존과 무관하게 KST 시각 라벨로 포맷합니다.
 */
export function formatKoreanDateTimeKst(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return formatKoreanDate(isoDate);
  }
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  const hh = String(kst.getUTCHours()).padStart(2, "0");
  const mm = String(kst.getUTCMinutes()).padStart(2, "0");
  const ss = String(kst.getUTCSeconds()).padStart(2, "0");
  return `${kst.getUTCFullYear()}년 ${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일 ${hh}:${mm}:${ss}`;
}

export function mapTossConfirmResponseToReceipt(
  response: TossPaymentConfirmResponse,
  meta: {
    planName: string;
    billingCycle: BillingCycle;
    userEmail?: string | null;
    nextBillingAtIso?: string | null;
  }
): PaymentReceipt {
  const approvedAtIso = response.approvedAt ?? new Date().toISOString();
  const nextBillingIso =
    meta.nextBillingAtIso ??
    formatNextBillingDateKstIso(approvedAtIso, meta.billingCycle);
  const mappedMethod = mapTossMethodToPaymentMethod(
    response.method,
    response.easyPay?.provider,
    response.card?.number
  );

  return {
    orderNumber: response.orderId,
    planName: `CloudNote ${meta.planName}`,
    billingCycleLabel: meta.billingCycle === "annual" ? "연간 갱신" : "월간 갱신",
    totalAmountKrw: response.totalAmount,
    paymentMethodDetail: mappedMethod.detail,
    approvedAtLabel: formatKoreanDateTimeKst(approvedAtIso),
    nextBillingDateLabel: formatKoreanDate(nextBillingIso),
    userEmail: meta.userEmail ?? "guest@cloudnote.io",
    receiptUrl: response.receipt?.url ?? null,
  };
}

const USER_CANCEL_CODES: ReadonlySet<string> = new Set([
  "USER_CANCEL",
  "PAY_PROCESS_CANCELED",
  "PAY_PROCESS_ABORTED",
]);

const VALID_PAYMENT_STATUSES: ReadonlySet<PaymentStatus> = new Set([
  "pending",
  "paid",
  "failed",
  "canceled",
  "refunded",
]);

export function isUserCancelErrorCode(code?: string | null): boolean {
  if (!code) return false;
  return USER_CANCEL_CODES.has(code.trim().toUpperCase());
}

export function classifyTossErrorStatus(
  code?: string | null
): "canceled" | "failed" {
  return isUserCancelErrorCode(code) ? "canceled" : "failed";
}

export function canTransitionPaymentStatus(
  from: PaymentStatus | null,
  to: PaymentStatus
): boolean {
  if (from === null || from === "pending") {
    return to !== "refunded";
  }
  if (from === "paid") {
    return to === "paid" || to === "refunded";
  }
  return from === to;
}

export function formatPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case "pending":
      return "결제 진행 중";
    case "paid":
      return "결제 완료";
    case "canceled":
      return "사용자 취소";
    case "failed":
      return "결제 실패";
    case "refunded":
      return "환불 완료";
  }
}

export function validatePaymentStatusInput(input: {
  orderId?: unknown;
  status?: unknown;
  amount?: unknown;
}):
  | {
      valid: true;
      data: {
        orderId: string;
        status: PaymentStatus;
        amount?: number;
      };
    }
  | { valid: false; error: string } {
  const orderId = typeof input.orderId === "string" ? input.orderId.trim() : "";
  const status = typeof input.status === "string" ? input.status.trim() : "";

  if (!ORDER_ID_REGEX.test(orderId)) {
    return { valid: false, error: "유효하지 않은 주문 번호(orderId)입니다." };
  }

  if (!VALID_PAYMENT_STATUSES.has(status as PaymentStatus)) {
    return { valid: false, error: "유효하지 않은 결제 상태(status)입니다." };
  }

  if (input.amount !== undefined && input.amount !== null && input.amount !== "") {
    const amount =
      typeof input.amount === "number" ? input.amount : Number(input.amount);
    if (!Number.isInteger(amount) || amount <= 0) {
      return { valid: false, error: "유효하지 않은 결제 금액입니다." };
    }
    return {
      valid: true,
      data: {
        orderId,
        status: status as PaymentStatus,
        amount,
      },
    };
  }

  return {
    valid: true,
    data: {
      orderId,
      status: status as PaymentStatus,
    },
  };
}

const CUSTOMER_KEY_REGEX = /^[A-Za-z0-9_.=@-]{2,50}$/;

export function validateBillingIssueInput(input: {
  authKey?: unknown;
  customerKey?: unknown;
}):
  | { valid: true; data: TossBillingIssueRequest }
  | { valid: false; error: string } {
  const authKey = typeof input.authKey === "string" ? input.authKey.trim() : "";
  const customerKey =
    typeof input.customerKey === "string" ? input.customerKey.trim() : "";

  if (!authKey) {
    return { valid: false, error: "빌링 인증키(authKey)가 누락되었습니다." };
  }
  if (!CUSTOMER_KEY_REGEX.test(customerKey)) {
    return {
      valid: false,
      error: "유효하지 않은 고객 식별키(customerKey)입니다.",
    };
  }

  return {
    valid: true,
    data: { authKey, customerKey },
  };
}

export function calculateNextBillingDateByDays(
  approvedAtIso: string,
  intervalDays: number = DEFAULT_BILLING_INTERVAL_DAYS
): Date {
  const safeDays =
    Number.isInteger(intervalDays) && intervalDays > 0
      ? intervalDays
      : DEFAULT_BILLING_INTERVAL_DAYS;
  const base = new Date(approvedAtIso);
  const safeBase = Number.isNaN(base.getTime()) ? new Date() : base;
  return new Date(safeBase.getTime() + safeDays * 24 * 60 * 60 * 1000);
}

export function extractCardLast4(cardNumber?: string | null): string | null {
  if (!cardNumber) return null;
  const digits = cardNumber.replace(/[^0-9]/g, "");
  if (digits.length < 4) return null;
  return digits.slice(-4);
}

export interface KstDateBounds {
  dateKey: string;
  startIso: string;
  endIso: string;
}

/**
 * 기준 날짜의 한국 표준시(KST, UTC+9) 하루 전체(00:00:00.000 ~ 23:59:59.999)에 해당하는
 * UTC ISO 경계를 반환합니다. 시간과 관계없이 해당 날짜의 모든 결제 대상을 조회할 때 사용합니다.
 */
export function getKstDateBounds(referenceDate: Date = new Date()): KstDateBounds {
  const kstMs = referenceDate.getTime() + KST_OFFSET_MS;
  const kstDate = new Date(kstMs);
  const year = kstDate.getUTCFullYear();
  const month = kstDate.getUTCMonth();
  const day = kstDate.getUTCDate();

  const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const startUtcMs = Date.UTC(year, month, day, 0, 0, 0, 0) - KST_OFFSET_MS;
  const endUtcMs = Date.UTC(year, month, day, 23, 59, 59, 999) - KST_OFFSET_MS;

  return {
    dateKey,
    startIso: new Date(startUtcMs).toISOString(),
    endIso: new Date(endUtcMs).toISOString(),
  };
}

export function isDueOnSameDayKst(
  nextBillingAtIso: string | null | undefined,
  referenceDate: Date = new Date()
): boolean {
  if (!nextBillingAtIso) return false;
  const targetMs = new Date(nextBillingAtIso).getTime();
  if (Number.isNaN(targetMs)) return false;

  const bounds = getKstDateBounds(referenceDate);
  const startMs = new Date(bounds.startIso).getTime();
  const endMs = new Date(bounds.endIso).getTime();
  return targetMs >= startMs && targetMs <= endMs;
}
