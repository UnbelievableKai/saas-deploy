import {
  canTransitionPaymentStatus,
  validatePaymentStatusInput,
  type PaymentStatusRecord,
} from "@/src/domain/entities/Payment";
import type { BillingCycle, PlanId } from "@/src/domain/entities/Plan";
import type { IPaymentRepository } from "@/src/domain/repositories/IPaymentRepository";
import type { IPlanRepository } from "@/src/domain/repositories/IPlanRepository";

export interface RecordPaymentStatusInput {
  orderId?: unknown;
  status?: unknown;
  planId: PlanId;
  billingCycle: BillingCycle;
  amount?: unknown;
  reasonCode?: string | null;
  reasonMessage?: string | null;
  userId?: string | null;
}

export type RecordPaymentStatusResult =
  | { ok: true; record: PaymentStatusRecord }
  | { ok: false; code: string; message: string; status: number };

export class RecordPaymentStatusUseCase {
  constructor(
    private readonly planRepository: IPlanRepository,
    private readonly paymentRepository: IPaymentRepository
  ) {}

  async execute(
    input: RecordPaymentStatusInput
  ): Promise<RecordPaymentStatusResult> {
    const validated = validatePaymentStatusInput(input);
    if (!validated.valid) {
      return {
        ok: false,
        code: "INVALID_REQUEST",
        message: validated.error,
        status: 400,
      };
    }

    const existing = this.paymentRepository.getPaymentStatusByOrderNumber
      ? await this.paymentRepository.getPaymentStatusByOrderNumber(
          validated.data.orderId
        )
      : null;

    if (
      !canTransitionPaymentStatus(
        existing?.status ?? null,
        validated.data.status
      )
    ) {
      return {
        ok: false,
        code: "INVALID_STATUS_TRANSITION",
        message: `이미 '${existing?.status}' 상태인 주문은 '${validated.data.status}' 상태로 변경할 수 없습니다.`,
        status: 409,
      };
    }

    let resolvedAmount =
      validated.data.amount ?? existing?.totalAmountKrw ?? 0;

    if (resolvedAmount <= 0) {
      const plans = await this.planRepository.getActivePlans();
      const targetPlan = plans.find((p) => p.id === input.planId);
      if (targetPlan) {
        resolvedAmount =
          input.billingCycle === "annual"
            ? targetPlan.annualPriceKrw
            : targetPlan.monthlyPriceKrw;
      }
    }

    const detail =
      input.reasonCode || input.reasonMessage
        ? [
            input.reasonCode ? `[${input.reasonCode}]` : null,
            input.reasonMessage ?? null,
          ]
            .filter(Boolean)
            .join(" ")
        : existing?.paymentMethodDetail ?? null;

    const nextRecord: PaymentStatusRecord = {
      orderNumber: validated.data.orderId,
      userId: input.userId ?? existing?.userId ?? null,
      planId: input.planId,
      billingCycle: input.billingCycle,
      status: validated.data.status,
      totalAmountKrw: resolvedAmount,
      paymentMethod: existing?.paymentMethod ?? "card",
      paymentMethodDetail: detail,
      reasonCode: input.reasonCode ?? null,
      reasonMessage: input.reasonMessage ?? null,
      updatedAtIso: new Date().toISOString(),
    };

    const saved = this.paymentRepository.upsertPaymentStatus
      ? await this.paymentRepository.upsertPaymentStatus(nextRecord)
      : nextRecord;

    return { ok: true, record: saved };
  }
}
