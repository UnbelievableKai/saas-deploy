import {
  getKstDateBounds,
  type DueBillingKeyRecord,
} from "@/src/domain/entities/Payment";
import type { BillingCycle, PlanId } from "@/src/domain/entities/Plan";
import type { IPaymentRepository } from "@/src/domain/repositories/IPaymentRepository";
import type { ChargeBillingPaymentUseCase } from "./ChargeBillingPaymentUseCase";

export interface DailyBillingChargeItemResult {
  userId: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  ok: boolean;
  orderNumber?: string;
  totalAmountKrw?: number;
  nextBillingAtIso?: string;
  errorCode?: string;
  errorMessage?: string;
}

export interface DailyBillingChargeSummary {
  targetDate: string;
  totalDue: number;
  succeeded: number;
  failed: number;
  results: DailyBillingChargeItemResult[];
}

export class ChargeDueBillingKeysUseCase {
  constructor(
    private readonly paymentRepository: IPaymentRepository,
    private readonly chargeBillingPaymentUseCase: ChargeBillingPaymentUseCase
  ) {}

  async getDueBillingKeysForToday(
    referenceDate: Date = new Date()
  ): Promise<DueBillingKeyRecord[]> {
    if (!this.paymentRepository.listDueBillingKeysForDate) {
      return [];
    }
    return this.paymentRepository.listDueBillingKeysForDate(referenceDate);
  }

  async execute(
    referenceDate: Date = new Date()
  ): Promise<DailyBillingChargeSummary> {
    const { dateKey } = getKstDateBounds(referenceDate);
    const dueKeys = await this.getDueBillingKeysForToday(referenceDate);

    const results: DailyBillingChargeItemResult[] = [];
    let succeeded = 0;
    let failed = 0;

    for (const item of dueKeys) {
      const chargeResult = await this.chargeBillingPaymentUseCase.execute({
        userId: item.userId,
        userEmail: item.userEmail ?? null,
        customerName: item.customerName ?? null,
        planId: item.planId,
        billingCycle: item.billingCycle,
      });

      if (chargeResult.ok) {
        succeeded += 1;
        results.push({
          userId: item.userId,
          planId: item.planId,
          billingCycle: item.billingCycle,
          ok: true,
          orderNumber: chargeResult.receipt.orderNumber,
          totalAmountKrw: chargeResult.receipt.totalAmountKrw,
          nextBillingAtIso: chargeResult.nextBillingAtIso,
        });
      } else {
        failed += 1;
        results.push({
          userId: item.userId,
          planId: item.planId,
          billingCycle: item.billingCycle,
          ok: false,
          errorCode: chargeResult.code,
          errorMessage: chargeResult.message,
        });
      }
    }

    return {
      targetDate: dateKey,
      totalDue: dueKeys.length,
      succeeded,
      failed,
      results,
    };
  }
}
