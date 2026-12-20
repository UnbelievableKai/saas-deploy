import {
  classifyTossErrorStatus,
  formatNextBillingDateKstIso,
  mapTossConfirmResponseToReceipt,
  mapTossMethodToPaymentMethod,
  validatePaymentConfirmInput,
  verifyPaymentAmount,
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

export interface ConfirmTossPaymentInput {
  paymentKey?: unknown;
  orderId?: unknown;
  amount?: unknown;
  planId: PlanId;
  billingCycle: BillingCycle;
  userId?: string | null;
  userEmail?: string | null;
}

export type ConfirmTossPaymentResult =
  | { ok: true; receipt: PaymentReceipt }
  | { ok: false; code: string; message: string; status: number };

export class ConfirmTossPaymentUseCase {
  constructor(
    private readonly planRepository: IPlanRepository,
    private readonly paymentGateway: IPaymentGateway,
    private readonly paymentRepository: IPaymentRepository
  ) {}

  async execute(
    input: ConfirmTossPaymentInput
  ): Promise<ConfirmTossPaymentResult> {
    const validated = validatePaymentConfirmInput(input);
    if (!validated.valid) {
      return {
        ok: false,
        code: "INVALID_REQUEST",
        message: validated.error,
        status: 400,
      };
    }

    const plans = await this.planRepository.getActivePlans();
    const targetPlan = plans.find((plan) => plan.id === input.planId);
    if (!targetPlan) {
      return {
        ok: false,
        code: "PLAN_NOT_FOUND",
        message: "선택한 구독 플랜을 찾을 수 없습니다.",
        status: 404,
      };
    }

    const expectedAmount =
      input.billingCycle === "annual"
        ? targetPlan.annualPriceKrw
        : targetPlan.monthlyPriceKrw;

    if (!verifyPaymentAmount(expectedAmount, validated.data.amount)) {
      return {
        ok: false,
        code: "AMOUNT_MISMATCH",
        message: "결제 금액이 선택한 플랜 요금과 일치하지 않습니다.",
        status: 400,
      };
    }

    const confirmResult = await this.paymentGateway.confirmPayment(
      validated.data
    );
    if (!confirmResult.ok) {
      if (this.paymentRepository.upsertPaymentStatus) {
        const errorStatus = classifyTossErrorStatus(confirmResult.code);
        await this.paymentRepository.upsertPaymentStatus({
          orderNumber: validated.data.orderId,
          userId: input.userId ?? null,
          planId: targetPlan.id,
          billingCycle: input.billingCycle,
          status: errorStatus,
          totalAmountKrw: validated.data.amount,
          paymentMethod: "card",
          paymentMethodDetail: `[${confirmResult.code}] ${confirmResult.message}`,
          reasonCode: confirmResult.code,
          reasonMessage: confirmResult.message,
          updatedAtIso: new Date().toISOString(),
        });
      }
      return confirmResult;
    }

    const tossData = confirmResult.data;
    const receipt = mapTossConfirmResponseToReceipt(tossData, {
      planName: targetPlan.name,
      billingCycle: input.billingCycle,
      userEmail: input.userEmail,
    });

    if (input.userId && this.paymentRepository.recordConfirmedPayment) {
      const approvedAtIso = tossData.approvedAt ?? new Date().toISOString();
      const nextBillingAtIso = formatNextBillingDateKstIso(
        approvedAtIso,
        input.billingCycle
      );
      const totals = calculateOrderTotals(tossData.totalAmount);
      const mappedMethod = mapTossMethodToPaymentMethod(
        tossData.method,
        tossData.easyPay?.provider,
        tossData.card?.number
      );

      await this.paymentRepository.recordConfirmedPayment({
        userId: input.userId,
        orderNumber: tossData.orderId,
        planId: targetPlan.id,
        billingCycle: input.billingCycle,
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

    return { ok: true, receipt };
  }
}
