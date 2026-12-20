"use client";

import {
  loadTossPayments,
  type TossPaymentsPayment,
} from "@tosspayments/tosspayments-sdk";
import { useEffect, useMemo, useState } from "react";
import {
  buildTossOrderId,
  classifyTossErrorStatus,
  formatPaymentStatusLabel,
  type PaymentStatus,
  type PaymentStatusRecord,
} from "@/src/domain/entities/Payment";
import type { PaymentReceipt } from "@/src/domain/entities/PaymentReceipt";
import {
  calculateOrderTotals,
  formatKrwCurrency,
  formatKrwWon,
  type BillingCycle,
  type Plan,
  type PlanId,
} from "@/src/domain/entities/Plan";
import { getTossBillingClientKey } from "@/src/infrastructure/payments/tossEnv";
import { AlertBanner } from "@/src/presentation/components/AlertBanner";
import { MaterialIcon } from "@/src/presentation/components/MaterialIcon";
import { PlanCard } from "@/src/presentation/components/PlanCard";
import { SegmentedTabs } from "@/src/presentation/components/SegmentedTabs";
import { StatusPill } from "@/src/presentation/components/StatusPill";

interface PaymentCheckoutClientProps {
  plans: Plan[];
  initialPlanId?: PlanId;
  customerKey?: string;
  customerEmail?: string;
  customerName?: string;
  initialStatuses?: PaymentStatusRecord[];
  hasBillingKey?: boolean;
  registeredCardLabel?: string | null;
}

const BILLING_OPTIONS = [
  { value: "monthly", label: "월간 결제" },
  { value: "annual", label: "연간 결제", badge: "2개월 무료" },
] as const;

function getStatusPillVariant(
  status: PaymentStatus
): "primary" | "surface" | "error" {
  if (status === "paid") return "primary";
  if (status === "failed") return "error";
  return "surface";
}

export function PaymentCheckoutClient({
  plans,
  initialPlanId = "pro",
  customerKey,
  customerEmail,
  customerName,
  initialStatuses = [],
  hasBillingKey = false,
  registeredCardLabel = null,
}: PaymentCheckoutClientProps) {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>(
    initialPlanId === "free" ? "pro" : initialPlanId
  );
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [paymentClient, setPaymentClient] =
    useState<TossPaymentsPayment | null>(null);
  const [isSdkReady, setIsSdkReady] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const [isCharging, setIsCharging] = useState(false);
  const [recentStatuses, setRecentStatuses] =
    useState<PaymentStatusRecord[]>(initialStatuses);
  const [notice, setNotice] = useState<{
    variant: "info" | "error";
    message: string;
  } | null>(null);

  const effectiveCustomerKey = useMemo(() => {
    if (customerKey?.trim()) return customerKey.trim();
    return "guest_billing_customer";
  }, [customerKey]);

  const isAnnual = billingCycle === "annual";
  const billingScheduleLabel = isAnnual ? "매년 동일 날짜" : "매월 동일 날짜";
  const selectedPlan =
    plans.find((p) => p.id === selectedPlanId) ??
    plans.find((p) => p.id === "pro") ??
    plans[0];

  const selectedPrice = selectedPlan
    ? isAnnual
      ? selectedPlan.annualPriceKrw
      : selectedPlan.monthlyPriceKrw
    : 9900;

  const totals = calculateOrderTotals(selectedPrice);

  // Initialize TossPayments SDK v2 Payment (Billing Auth) client
  useEffect(() => {
    let cancelled = false;

    async function initTossPayment() {
      try {
        const tossPayments = await loadTossPayments(getTossBillingClientKey());
        if (cancelled) return;
        const client = tossPayments.payment({
          customerKey: effectiveCustomerKey,
        });
        setPaymentClient(client);
        setIsSdkReady(true);
      } catch {
        if (!cancelled) {
          setNotice({
            variant: "error",
            message:
              "토스페이먼츠 빌링 SDK를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.",
          });
        }
      }
    }

    void initTossPayment();
    return () => {
      cancelled = true;
    };
  }, [effectiveCustomerKey]);

  async function recordPaymentStatus(payload: {
    orderId: string;
    planId: PlanId;
    billingCycle: BillingCycle;
    amount: number;
    status: PaymentStatus;
    reasonCode?: string;
    reasonMessage?: string;
  }) {
    try {
      const response = await fetch("/api/payments/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) return;
      const data = (await response.json()) as { record?: PaymentStatusRecord };
      if (data.record) {
        const savedRecord = data.record;
        setRecentStatuses((prev) => [
          savedRecord,
          ...prev.filter((item) => item.orderNumber !== savedRecord.orderNumber),
        ]);
      }
    } catch {
      // Best-effort status persistence
    }
  }

  async function handleBillingAuthClick() {
    if (!agreeTerms) {
      setNotice({
        variant: "info",
        message: "정기 결제 및 이용약관에 동의해주세요.",
      });
      return;
    }

    if (!paymentClient || !isSdkReady) {
      setNotice({
        variant: "info",
        message: "토스페이먼츠 빌링 모듈을 준비 중입니다. 잠시 후 다시 시도해주세요.",
      });
      return;
    }

    setNotice(null);
    setIsRequesting(true);

    const planId: PlanId = selectedPlan?.id ?? "pro";
    const orderId = buildTossOrderId(planId, billingCycle);
    const origin = window.location.origin;

    // 1. 결제 모듈 시작 상태(pending) 기록
    await recordPaymentStatus({
      orderId,
      planId,
      billingCycle,
      amount: totals.totalKrw,
      status: "pending",
    });

    try {
      await paymentClient.requestBillingAuth({
        method: "CARD",
        successUrl: `${origin}/payment/done?plan=${planId}&cycle=${billingCycle}&orderId=${orderId}`,
        failUrl: `${origin}/payment/fail?plan=${planId}&cycle=${billingCycle}&orderId=${orderId}`,
        customerEmail: customerEmail || "tester@cloudnote.io",
        customerName: customerName || "CloudNote 사용자",
      });
    } catch (error) {
      const err = error as { code?: string; message?: string };
      const classifiedStatus = classifyTossErrorStatus(err?.code);

      // 2. 사용자 의도적 취소(canceled) 또는 카드 등록 실패(failed) 상태 기록
      await recordPaymentStatus({
        orderId,
        planId,
        billingCycle,
        amount: totals.totalKrw,
        status: classifiedStatus,
        reasonCode:
          err?.code ||
          (classifiedStatus === "canceled"
            ? "USER_CANCEL"
            : "BILLING_AUTH_FAILED"),
        reasonMessage:
          err?.message ||
          (classifiedStatus === "canceled"
            ? "사용자가 카드 등록을 취소했습니다."
            : "카드 등록 중 오류가 발생했습니다."),
      });

      if (classifiedStatus === "canceled") {
        setNotice({
          variant: "info",
          message:
            "카드 등록이 취소되었습니다. 필요할 때 다시 시도하실 수 있습니다.",
        });
      } else {
        setNotice({
          variant: "error",
          message:
            err?.message ||
            "카드 등록 요청 중 오류가 발생했습니다. 다시 시도해주세요.",
        });
      }
    } finally {
      setIsRequesting(false);
    }
  }

  async function handleDirectRecurringCharge() {
    if (!agreeTerms) {
      setNotice({
        variant: "info",
        message: "정기 결제 및 이용약관에 동의해주세요.",
      });
      return;
    }

    setNotice(null);
    setIsCharging(true);

    try {
      const planId: PlanId = selectedPlan?.id ?? "pro";
      const response = await fetch("/api/payments/billing/charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          billingCycle,
          customerKey: effectiveCustomerKey,
        }),
      });

      const payload = (await response.json()) as {
        receipt?: PaymentReceipt;
        billingIntervalDays?: number;
        message?: string;
      };

      if (!response.ok || !payload.receipt) {
        setNotice({
          variant: "error",
          message:
            payload.message ??
            "등록된 카드로 정기 결제를 실행하지 못했습니다.",
        });
        return;
      }

      setRecentStatuses((prev) => [
        {
          orderNumber: payload.receipt!.orderNumber,
          userId: customerKey ?? null,
          planId,
          billingCycle,
          status: "paid",
          totalAmountKrw: payload.receipt!.totalAmountKrw,
          updatedAtIso: new Date().toISOString(),
        },
        ...prev.filter(
          (item) => item.orderNumber !== payload.receipt!.orderNumber
        ),
      ]);

      setNotice({
        variant: "info",
        message: `정기 결제가 완료되었습니다! 다음 결제 예정일: ${payload.receipt.nextBillingDateLabel}`,
      });
    } catch {
      setNotice({
        variant: "error",
        message: "정기 결제 서버와 통신 중 오류가 발생했습니다.",
      });
    } finally {
      setIsCharging(false);
    }
  }

  return (
    <div className="relative w-full max-w-7xl mx-auto px-margin md:px-margin-desktop py-space-xl overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[720px] h-[340px] bg-gradient-to-b from-primary-container/10 via-surface-container-high/40 to-transparent blur-3xl pointer-events-none -z-10 rounded-full" />

      {/* Header Section */}
      <div className="flex flex-col items-center text-center max-w-3xl mx-auto mt-4 mb-space-2xl">
        <div className="inline-flex items-center gap-space-xs px-space-md py-1 rounded-full bg-surface-container-high text-primary text-label-md mb-space-md shadow-sm">
          <MaterialIcon className="text-[16px]" filled name="verified" />
          <span>신뢰할 수 있는 자동결제(빌링) 구독 정책</span>
        </div>
        <h1 className="text-headline-xl text-on-surface tracking-tight mb-space-sm">
          구독 플랜 선택
        </h1>
        <p className="text-body-lg text-on-surface-variant max-w-2xl">
          카드를 한 번 등록하면 매월 동일 날짜에 안전하게 자동 결제됩니다. 언제든
          변경 및 해지할 수 있습니다.
        </p>

        {/* Shared Billing Cycle Toggle */}
        <SegmentedTabs
          className="mt-space-xl bg-surface-container shadow-inner"
          onChange={setBillingCycle}
          options={BILLING_OPTIONS}
          value={billingCycle}
        />
      </div>

      {/* Shared 3 Plan Selection Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-desktop items-stretch mb-space-2xl">
        {plans.map((plan) => {
          const isPro = plan.id === "pro";
          const isFree = plan.id === "free";
          const isSelected = selectedPlanId === plan.id;
          const price = isAnnual ? plan.annualPriceKrw : plan.monthlyPriceKrw;

          const action = isFree ? (
            <button
              className="w-full py-2.5 rounded-lg bg-surface-container text-label-md text-on-surface-variant cursor-not-allowed text-center"
              disabled
              type="button"
            >
              현재 이용 중
            </button>
          ) : isSelected ? (
            <button
              className="w-full py-2.5 rounded-lg bg-primary-container text-on-primary text-label-md font-semibold shadow-sm hover:bg-primary transition-colors flex items-center justify-center gap-2 cursor-pointer"
              type="button"
            >
              <MaterialIcon
                className="text-[18px]"
                name="radio_button_checked"
              />
              <span>선택됨 (Checked)</span>
            </button>
          ) : (
            <button
              className="w-full py-2.5 rounded-lg bg-surface-container text-label-md text-on-surface hover:bg-surface-container-high transition-colors text-center font-medium cursor-pointer"
              onClick={() => setSelectedPlanId(plan.id)}
              type="button"
            >
              선택하기
            </button>
          );

          return (
            <PlanCard
              key={plan.id}
              action={action}
              headerRight={
                isSelected ? (
                  <div className="w-6 h-6 rounded-full bg-primary-container text-on-primary flex items-center justify-center shadow-sm">
                    <MaterialIcon className="text-[18px]" name="check" />
                  </div>
                ) : (
                  <MaterialIcon
                    className="text-secondary text-2xl"
                    name={isFree ? "spa" : "apartment"}
                  />
                )
              }
              highlighted={isSelected}
              onClick={() => {
                if (!isFree) setSelectedPlanId(plan.id);
              }}
              plan={plan}
              priceText={isFree ? formatKrwCurrency(0) : formatKrwWon(price)}
              subLabel={
                isFree
                  ? "Starter"
                  : isPro
                    ? "Professional"
                    : "Scale & Security"
              }
              topBadge={isPro ? "BEST / 추천 플랜" : undefined}
              unitText={
                isFree
                  ? "/ 월"
                  : isAnnual
                    ? "/ 연간 (2개월 무료)"
                    : plan.id === "enterprise"
                      ? "/ 사용자당 월"
                      : "/ 30일"
              }
            />
          );
        })}
      </div>

      {/* Billing Checkout Panel */}
      <div className="w-full bg-surface-container-lowest rounded-xl shadow-md p-space-xl lg:p-space-2xl">
        <div className="flex items-center justify-between pb-space-lg mb-space-xl border-b border-surface-container">
          <div className="flex items-center gap-space-sm">
            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary-container text-on-primary">
              <MaterialIcon className="text-[18px]" name="credit_card" />
            </span>
            <div>
              <h2 className="text-headline-sm text-on-surface">
                자동결제(빌링) 카드 등록 및 정기결제
              </h2>
              <p className="text-body-sm text-on-surface-variant">
                토스페이먼츠 빌링키를 발급받아 {billingScheduleLabel}에
                정기 결제를 진행합니다.
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded bg-primary-fixed text-on-primary-fixed text-label-sm font-medium">
              <MaterialIcon className="text-[14px]" name="autorenew" />
              <span>토스페이먼츠 빌링 모드</span>
            </span>
            <div className="flex items-center gap-1 px-3 py-1 rounded bg-surface-container text-on-surface-variant text-label-sm">
              <MaterialIcon className="text-[14px]" name="shield" />
              <span>256-bit SSL 암호화</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop">
          {/* Left: Billing Info & Registered Card */}
          <div className="lg:col-span-7 flex flex-col gap-space-md">
            <div className="rounded-xl bg-surface p-space-lg border border-surface-container space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-label-md font-semibold text-on-surface">
                  정기결제(빌링) 진행 절차
                </span>
                <StatusPill variant="primary">매월 동일 날짜 결제</StatusPill>
              </div>
              <ol className="space-y-3 text-body-sm text-on-surface-variant">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-primary-fixed text-on-primary-fixed text-label-sm font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    <strong className="text-on-surface">
                      토스페이먼츠 카드 등록창
                    </strong>
                    에서 정기결제용 신용/체크카드를 인증합니다.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-primary-fixed text-on-primary-fixed text-label-sm font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    서버에서{" "}
                    <strong className="text-on-surface">빌링키(BillingKey)</strong>
                    를 발급받아 데이터베이스에 암호화 저장합니다.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-primary-fixed text-on-primary-fixed text-label-sm font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>
                    저장된 빌링키로{" "}
                    <strong className="text-on-surface">
                      최초 결제가 즉시 실행
                    </strong>
                    되며, 이후 {billingScheduleLabel}에 정기 결제 엔드포인트로
                    자동 갱신됩니다.
                  </span>
                </li>
              </ol>

              {hasBillingKey && (
                <div className="mt-4 pt-4 border-t border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-label-md font-semibold text-on-surface">
                      등록된 자동결제 카드
                    </p>
                    <p className="text-body-sm text-on-surface-variant">
                      {registeredCardLabel || "등록된 카드 (빌링키 저장됨)"}
                    </p>
                  </div>
                  <button
                    className="px-4 py-2.5 rounded-lg bg-surface-container-high text-on-surface text-label-md font-semibold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer disabled:opacity-60"
                    disabled={isCharging}
                    onClick={handleDirectRecurringCharge}
                    type="button"
                  >
                    {isCharging
                      ? "정기결제 실행 중..."
                      : "등록된 카드로 지금 정기결제 실행"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-surface-container-low rounded-xl p-space-xl shadow-sm">
            <div>
              <h3 className="text-headline-sm text-on-surface mb-space-md flex items-center justify-between">
                <span>주문 요약 (Order Summary)</span>
                <span className="px-2 py-0.5 bg-surface-container rounded text-label-sm text-on-surface-variant font-normal">
                  {isAnnual ? "연간 정기결제" : "월간 정기결제"}
                </span>
              </h3>

              <div className="space-y-space-sm py-space-md border-y border-surface-container mb-space-lg">
                <div className="flex justify-between items-center text-body-sm">
                  <span className="text-on-surface-variant">선택 플랜</span>
                  <span className="font-semibold text-on-surface">
                    CloudNote {selectedPlan?.name ?? "Pro"} 플랜
                  </span>
                </div>
                <div className="flex justify-between items-center text-body-sm">
                  <span className="text-on-surface-variant">결제 주기</span>
                  <span className="font-medium text-on-surface">
                    {isAnnual
                      ? "연간 정기결제 (매년 동일 날짜)"
                      : "월간 정기결제 (매월 동일 날짜)"}
                  </span>
                </div>
                <div className="flex justify-between items-center text-body-sm pt-2">
                  <span className="text-on-surface-variant">공급가액</span>
                  <span className="font-mono text-code-md text-on-surface">
                    {formatKrwWon(totals.subtotalKrw)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-body-sm">
                  <span className="text-on-surface-variant">
                    부가세 (VAT 10%)
                  </span>
                  <span className="font-mono text-code-md text-on-surface">
                    {formatKrwWon(totals.vatKrw)}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-baseline mb-space-lg">
                <span className="text-label-md text-on-surface font-semibold">
                  최종 정기 결제 금액
                </span>
                <div className="text-right">
                  <span className="text-headline-lg text-primary font-bold">
                    {formatKrwWon(totals.totalKrw)}
                  </span>
                  <span className="block text-label-sm text-on-surface-variant mt-0.5">
                    {isAnnual ? "매년 동일 날짜 자동 갱신" : "매월 동일 날짜 자동 갱신"}
                  </span>
                </div>
              </div>

              <div className="bg-surface-container-lowest p-space-md rounded-lg mb-space-lg">
                <label className="flex items-start gap-space-sm cursor-pointer select-none">
                  <input
                    checked={agreeTerms}
                    className="mt-0.5 w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    type="checkbox"
                  />
                  <span className="text-body-sm text-on-surface">
                    <span className="font-semibold text-primary">[필수]</span>{" "}
                    정기 결제(빌링키 발급 및 자동결제) 및 이용약관에 동의합니다.
                  </span>
                </label>
              </div>
            </div>

            <div>
              {notice && (
                <AlertBanner className="mb-3" variant={notice.variant}>
                  {notice.message}
                </AlertBanner>
              )}

              <button
                className="w-full py-3.5 px-space-lg rounded-lg bg-primary-container text-on-primary text-headline-sm font-semibold shadow-md hover:bg-primary transition-all duration-150 flex items-center justify-center gap-space-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                disabled={isRequesting}
                onClick={handleBillingAuthClick}
                type="button"
              >
                <MaterialIcon className="text-[20px]" name="lock" />
                <span>
                  {isRequesting
                    ? "카드 등록창 여는 중..."
                    : `${formatKrwWon(totals.totalKrw)} 카드 등록 및 정기결제`}
                </span>
              </button>

              <div className="mt-space-md space-y-1 text-center">
                <p className="text-label-sm text-on-surface-variant flex items-center justify-center gap-1">
                  <MaterialIcon
                    className="text-primary text-[14px]"
                    name="verified_user"
                  />
                  테스트 빌링 환경에서는 실제 금액이 청구되지 않습니다.
                </p>
                <p className="text-label-sm text-on-surface-variant">
                  마이페이지에서 언제든 위약금 없이 즉시 해지 가능합니다.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Payment Status History */}
      {recentStatuses.length > 0 && (
        <section className="mt-space-xl w-full bg-surface-container-lowest rounded-xl shadow-sm p-space-xl">
          <div className="flex items-center justify-between mb-space-md">
            <h3 className="text-headline-sm text-on-surface">
              최근 결제 진행 상태
            </h3>
            <span className="text-label-sm text-on-surface-variant">
              최신 {recentStatuses.length}건
            </span>
          </div>
          <div className="divide-y divide-surface-container">
            {recentStatuses.slice(0, 5).map((item) => (
              <div
                key={item.orderNumber}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill variant={getStatusPillVariant(item.status)}>
                      {formatPaymentStatusLabel(item.status)}
                    </StatusPill>
                    <span className="font-mono text-code-md text-on-surface">
                      {item.orderNumber}
                    </span>
                  </div>
                  {item.reasonMessage && (
                    <span className="text-label-sm text-on-surface-variant">
                      {item.reasonCode ? `[${item.reasonCode}] ` : ""}
                      {item.reasonMessage}
                    </span>
                  )}
                </div>
                <div className="text-right text-body-sm font-medium text-on-surface">
                  {formatKrwWon(item.totalAmountKrw)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
