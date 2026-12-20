import "server-only";
import { ChargeBillingPaymentUseCase } from "@/src/application/usecases/payments/ChargeBillingPaymentUseCase";
import {
  ChargeDueBillingKeysUseCase,
  type DailyBillingChargeSummary,
} from "@/src/application/usecases/payments/ChargeDueBillingKeysUseCase";
import type { DueBillingKeyRecord } from "@/src/domain/entities/Payment";
import { TossPaymentGateway } from "@/src/infrastructure/payments/TossPaymentGateway";
import { SupabasePaymentRepository } from "@/src/infrastructure/repositories/SupabasePaymentRepository";
import { SupabasePlanRepository } from "@/src/infrastructure/repositories/SupabasePlanRepository";

function createChargeDueBillingKeysUseCase() {
  const paymentRepository = new SupabasePaymentRepository();
  const planRepository = new SupabasePlanRepository();
  const paymentGateway = new TossPaymentGateway();
  const chargeBillingPaymentUseCase = new ChargeBillingPaymentUseCase(
    planRepository,
    paymentGateway,
    paymentRepository
  );

  return new ChargeDueBillingKeysUseCase(
    paymentRepository,
    chargeBillingPaymentUseCase
  );
}

/**
 * 시간과 관계없이 오늘(KST 00:00:00 ~ 23:59:59) 결제 예정인 모든 활성 빌링키를 조회합니다.
 */
export async function getTodayDueBillingKeys(
  referenceDate: Date = new Date()
): Promise<DueBillingKeyRecord[]> {
  const useCase = createChargeDueBillingKeysUseCase();
  return useCase.getDueBillingKeysForToday(referenceDate);
}

/**
 * 오늘 결제 예정인 모든 빌링키를 조회한 뒤, 기존 빌링키 결제 로직으로 일괄 정기결제를 실행합니다.
 * 추후 Vercel Cron Job 핸들러에서 이 함수를 호출하여 사용할 수 있습니다.
 */
export async function chargeAllTodayDueBillingKeys(
  referenceDate: Date = new Date()
): Promise<DailyBillingChargeSummary> {
  const useCase = createChargeDueBillingKeysUseCase();
  return useCase.execute(referenceDate);
}
