import type { PlanId } from "@/src/domain/entities/Plan";
import type { IPaymentGateway } from "@/src/domain/repositories/IPaymentGateway";
import type { IPaymentRepository } from "@/src/domain/repositories/IPaymentRepository";

export interface CancelSubscriptionInput {
  userId: string;
}

export type CancelSubscriptionResult =
  | {
      ok: true;
      planId: PlanId;
      nextBillingAtIso: string | null;
      canceledAtIso: string;
      billingKeyDeleted: boolean;
    }
  | { ok: false; code: string; message: string; status: number };

export class CancelSubscriptionUseCase {
  constructor(
    private readonly paymentGateway: IPaymentGateway,
    private readonly paymentRepository: IPaymentRepository
  ) {}

  async execute(
    input: CancelSubscriptionInput
  ): Promise<CancelSubscriptionResult> {
    const existingBilling = this.paymentRepository.getBillingKeyByUserId
      ? await this.paymentRepository.getBillingKeyByUserId(input.userId)
      : null;

    let billingKeyDeleted = false;

    // 1. 토스페이먼츠에 등록된 빌링키가 있으면 PG 서버에서도 즉시 삭제
    if (existingBilling?.billingKey && this.paymentGateway.deleteBillingKey) {
      const deleteResult = await this.paymentGateway.deleteBillingKey(
        existingBilling.billingKey
      );
      if (!deleteResult.ok) {
        return deleteResult;
      }
      billingKeyDeleted = true;
    }

    // 2. DB에서 빌링키·결제수단 삭제 + cancel_at_period_end = true (다음 결제일 전까지 권한 유지)
    const canceledAtIso = new Date().toISOString();
    const updated = this.paymentRepository.cancelSubscriptionAndDeleteBillingKey
      ? await this.paymentRepository.cancelSubscriptionAndDeleteBillingKey(
          input.userId,
          canceledAtIso
        )
      : null;

    return {
      ok: true,
      planId: updated?.planId ?? existingBilling?.planId ?? "pro",
      nextBillingAtIso: updated?.nextBillingAtIso ?? null,
      canceledAtIso: updated?.canceledAtIso ?? canceledAtIso,
      billingKeyDeleted,
    };
  }
}
