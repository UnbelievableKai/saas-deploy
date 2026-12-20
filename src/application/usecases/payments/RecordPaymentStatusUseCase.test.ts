import { describe, expect, it, vi } from "vitest";
import type { PaymentStatusRecord } from "@/src/domain/entities/Payment";
import type { Plan } from "@/src/domain/entities/Plan";
import type { IPaymentRepository } from "@/src/domain/repositories/IPaymentRepository";
import type { IPlanRepository } from "@/src/domain/repositories/IPlanRepository";
import { RecordPaymentStatusUseCase } from "./RecordPaymentStatusUseCase";

const PLANS: Plan[] = [
  {
    id: "pro",
    name: "Pro",
    tagline: "",
    badge: null,
    monthlyPriceKrw: 9900,
    annualPriceKrw: 99000,
    maxNotes: null,
    storageLimitBytes: null,
    monthlyAiSummaryLimit: 150,
    maxCollaborators: 5,
    versionRetentionDays: 30,
    features: [],
    sortOrder: 2,
  },
];

function createDeps(existing: PaymentStatusRecord | null = null) {
  const planRepository: IPlanRepository = {
    getActivePlans: vi.fn().mockResolvedValue(PLANS),
  };
  const paymentRepository: IPaymentRepository = {
    getLatestReceipt: vi.fn(),
    getPaymentStatusByOrderNumber: vi.fn().mockResolvedValue(existing),
    upsertPaymentStatus: vi.fn(async (record) => record),
  };
  return { planRepository, paymentRepository };
}

describe("RecordPaymentStatusUseCase", () => {
  it("records pending -> canceled transition when user intentionally cancels", async () => {
    const existingPending: PaymentStatusRecord = {
      orderNumber: "CN-pro-monthly-123456",
      userId: "user-1",
      planId: "pro",
      billingCycle: "monthly",
      status: "pending",
      totalAmountKrw: 9900,
      updatedAtIso: "2026-12-12T08:00:00.000Z",
    };
    const { planRepository, paymentRepository } = createDeps(existingPending);
    const useCase = new RecordPaymentStatusUseCase(
      planRepository,
      paymentRepository
    );

    const result = await useCase.execute({
      orderId: "CN-pro-monthly-123456",
      planId: "pro",
      billingCycle: "monthly",
      status: "canceled",
      reasonCode: "USER_CANCEL",
      reasonMessage: "사용자가 결제를 취소했습니다.",
      userId: "user-1",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.record.status).toBe("canceled");
      expect(result.record.totalAmountKrw).toBe(9900);
      expect(result.record.reasonCode).toBe("USER_CANCEL");
    }
    expect(paymentRepository.upsertPaymentStatus).toHaveBeenCalledWith(
      expect.objectContaining({
        orderNumber: "CN-pro-monthly-123456",
        status: "canceled",
        reasonCode: "USER_CANCEL",
      })
    );
  });

  it("records pending -> failed transition when payment attempt fails", async () => {
    const { planRepository, paymentRepository } = createDeps();
    const useCase = new RecordPaymentStatusUseCase(
      planRepository,
      paymentRepository
    );

    const result = await useCase.execute({
      orderId: "CN-pro-monthly-654321",
      planId: "pro",
      billingCycle: "monthly",
      status: "failed",
      reasonCode: "REJECT_CARD_COMPANY",
      reasonMessage: "카드사 승인이 거절되었습니다.",
      userId: "user-1",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.record.status).toBe("failed");
      expect(result.record.totalAmountKrw).toBe(9900);
      expect(result.record.reasonCode).toBe("REJECT_CARD_COMPANY");
    }
  });

  it("prevents overwriting an already paid order back to canceled or failed", async () => {
    const existingPaid: PaymentStatusRecord = {
      orderNumber: "CN-pro-monthly-999999",
      userId: "user-1",
      planId: "pro",
      billingCycle: "monthly",
      status: "paid",
      totalAmountKrw: 9900,
      updatedAtIso: "2026-12-12T08:00:00.000Z",
    };
    const { planRepository, paymentRepository } = createDeps(existingPaid);
    const useCase = new RecordPaymentStatusUseCase(
      planRepository,
      paymentRepository
    );

    const result = await useCase.execute({
      orderId: "CN-pro-monthly-999999",
      planId: "pro",
      billingCycle: "monthly",
      status: "canceled",
      userId: "user-1",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(409);
      expect(result.code).toBe("INVALID_STATUS_TRANSITION");
    }
    expect(paymentRepository.upsertPaymentStatus).not.toHaveBeenCalled();
  });

  it("rejects invalid orderId or unsupported status", async () => {
    const { planRepository, paymentRepository } = createDeps();
    const useCase = new RecordPaymentStatusUseCase(
      planRepository,
      paymentRepository
    );

    const result = await useCase.execute({
      orderId: "bad",
      planId: "pro",
      billingCycle: "monthly",
      status: "unknown",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(400);
    }
  });
});
