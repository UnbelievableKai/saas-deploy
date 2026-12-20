import {
  buildTossOrderId,
  buildTossOrderName,
  classifyTossErrorStatus,
  DEFAULT_BILLING_INTERVAL_DAYS,
  formatNextBillingDateKstIso,
  mapTossConfirmResponseToReceipt,
  mapTossMethodToPaymentMethod,
} from "@/src/domain/entities/Payment";
import type { PaymentReceipt } from "@/src/domain/entities/PaymentReceipt";
import {
  calculateOrderTotals,
  type BillingCycle,
  type PlanId,
} from "@/src/domain/entities/Plan";
import type { IPaymentGateway } from "@/src/domain/repositories/IPaymentGateway";
import type { IPaymentRepository } from "@/src/domain/repositories/IPaymentRepository";
import type { IPlanRepository } from "@/src/domain/repositories/IPlanRepository";

export interface ChargeBillingPaymentInput {
  userId: string;
  userEmail?: string | null;
  customerName?: string | null;
  planId?: PlanId;
  billingCycle?: BillingCycle;
  orderId?: string | null;
}

export type ChargeBillingPaymentResult =
  | {
      ok: true;
      receipt: PaymentReceipt;
      nextBillingAtIso: string;
      billingIntervalDays: number;
      planId: PlanId;
    }
  | { ok: false; code: string; message: string; status: number };

export class ChargeBillingPaymentUseCase {
  constructor(
    private readonly planRepository: IPlanRepository,
    private readonly paymentGateway: IPaymentGateway,
    private readonly paymentRepository: IPaymentRepository
  ) {}

  async execute(
    input: ChargeBillingPaymentInput
  ): Promise<ChargeBillingPaymentResult> {
    if (!this.paymentRepository.getBillingKeyByUserId) {
      return {
        ok: false,
        code: "BILLING_NOT_SUPPORTED",
        message: "빌링키 조회 기능이 구성되지 않았습니다.",
        status: 500,
      };
    }

    const billingRecord = await this.paymentRepository.getBillingKeyByUserId(
      input.userId
    );
    if (!billingRecord) {
      return {
        ok: false,
        code: "BILLING_KEY_NOT_FOUND",
        message:
          "등록된 정기결제 카드(빌링키)가 없습니다. 먼저 카드를 등록해주세요.",
        status: 404,
      };
    }

    const planId: PlanId = input.planId ?? billingRecord.planId;
    const billingCycle: BillingCycle =
      input.billingCycle ?? billingRecord.billingCycle;
    const billingIntervalDays =
      billingRecord.billingIntervalDays > 0
        ? billingRecord.billingIntervalDays
        : DEFAULT_BILLING_INTERVAL_DAYS;

    const plans = await this.planRepository.getActivePlans();
    const targetPlan = plans.find((plan) => plan.id === planId);
    if (!targetPlan) {
      return {
        ok: false,
        code: "PLAN_NOT_FOUND",
        message: "선택한 구독 플랜을 찾을 수 없습니다.",
        status: 404,
      };
    }

    const amount =
      billingCycle === "annual"
        ? targetPlan.annualPriceKrw
        : targetPlan.monthlyPriceKrw;

    if (amount <= 0) {
      return {
        ok: false,
        code: "INVALID_PLAN_PRICE",
        message: "유료 구독 플랜만 정기 결제를 실행할 수 있습니다.",
        status: 400,
      };
    }

    if (!this.paymentGateway.chargeBillingKey) {
      return {
        ok: false,
        code: "BILLING_NOT_SUPPORTED",
        message: "빌링 결제 승인 기능이 구성되지 않았습니다.",
        status: 500,
      };
    }

    const orderId = input.orderId?.trim() || buildTossOrderId(planId, billingCycle);
    const orderName = buildTossOrderName(targetPlan.name, billingCycle);

    if (this.paymentRepository.upsertPaymentStatus) {
      await this.paymentRepository.upsertPaymentStatus({
        orderNumber: orderId,
        userId: input.userId,
        planId,
        billingCycle,
        status: "pending",
        totalAmountKrw: amount,
        paymentMethod: "card",
        updatedAtIso: new Date().toISOString(),
      });
    }

    const chargeResult = await this.paymentGateway.chargeBillingKey({
      billingKey: billingRecord.billingKey,
      customerKey: billingRecord.customerKey,
      amount,
      orderId,
      orderName,
      customerEmail: input.userEmail ?? undefined,
      customerName: input.customerName ?? undefined,
    });

    if (!chargeResult.ok) {
      if (this.paymentRepository.upsertPaymentStatus) {
        const errorStatus = classifyTossErrorStatus(chargeResult.code);
        await this.paymentRepository.upsertPaymentStatus({
          orderNumber: orderId,
          userId: input.userId,
          planId,
          billingCycle,
          status: errorStatus,
          totalAmountKrw: amount,
          paymentMethod: "card",
          paymentMethodDetail: `[${chargeResult.code}] ${chargeResult.message}`,
          reasonCode: chargeResult.code,
          reasonMessage: chargeResult.message,
          updatedAtIso: new Date().toISOString(),
        });
      }
      return chargeResult;
    }

    const tossData = chargeResult.data;
    const approvedAtIso = tossData.approvedAt ?? new Date().toISOString();
    const nextBillingAtIso = formatNextBillingDateKstIso(
      approvedAtIso,
      billingCycle
    );

    const receipt = mapTossConfirmResponseToReceipt(tossData, {
      planName: targetPlan.name,
      billingCycle,
      userEmail: input.userEmail,
      nextBillingAtIso,
    });

    if (this.paymentRepository.recordConfirmedPayment) {
      const totals = calculateOrderTotals(tossData.totalAmount);
      const mappedMethod = mapTossMethodToPaymentMethod(
        tossData.method ?? "카드",
        tossData.easyPay?.provider,
        tossData.card?.number ?? billingRecord.cardNumber
      );

      await this.paymentRepository.recordConfirmedPayment({
        userId: input.userId,
        orderNumber: tossData.orderId || orderId,
        planId,
        billingCycle,
        paymentMethod: mappedMethod.paymentMethod,
        paymentMethodDetail: mappedMethod.detail,
        subtotalKrw: totals.subtotalKrw,
        vatKrw: totals.vatKrw,
        totalAmountKrw: totals.totalKrw,
        approvedAtIso,
        nextBillingAtIso,
        receiptUrl: tossData.receipt?.url ?? null,
        pgTransactionId: tossData.paymentKey,
      });
    }

    return {
      ok: true,
      receipt,
      nextBillingAtIso,
      billingIntervalDays,
      planId,
    };
  }
}
