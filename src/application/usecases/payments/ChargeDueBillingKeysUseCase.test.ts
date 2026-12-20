import { describe, expect, it, vi } from "vitest";
import type { DueBillingKeyRecord } from "@/src/domain/entities/Payment";
import type { Plan } from "@/src/domain/entities/Plan";
import type { IPaymentGateway } from "@/src/domain/repositories/IPaymentGateway";
import type { IPaymentRepository } from "@/src/domain/repositories/IPaymentRepository";
import type { IPlanRepository } from "@/src/domain/repositories/IPlanRepository";
import { ChargeBillingPaymentUseCase } from "./ChargeBillingPaymentUseCase";
import { ChargeDueBillingKeysUseCase } from "./ChargeDueBillingKeysUseCase";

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
  {
    id: "enterprise",
    name: "Enterprise",
    tagline: "",
    badge: null,
    monthlyPriceKrw: 29900,
    annualPriceKrw: 299000,
    maxNotes: null,
    storageLimitBytes: null,
    monthlyAiSummaryLimit: null,
    maxCollaborators: null,
    versionRetentionDays: 365,
    features: [],
    sortOrder: 3,
  },
];

const DUE_KEYS: DueBillingKeyRecord[] = [
  {
    userId: "user-1",
    customerKey: "user-1",
    billingKey: "bk_user_1",
    planId: "pro",
    billingCycle: "monthly",
    billingIntervalDays: 30,
    cardCompany: "현대",
    cardNumber: "4330-****-****-1111",
    issuedAtIso: "2026-11-20T09:00:00+09:00",
    nextBillingAtIso: "2026-12-20T00:05:00+09:00",
    userEmail: "user1@cloudnote.io",
    customerName: "김철수",
  },
  {
    userId: "user-2",
    customerKey: "user-2",
    billingKey: "bk_user_2",
    planId: "enterprise",
    billingCycle: "monthly",
    billingIntervalDays: 30,
    cardCompany: "신한",
    cardNumber: "5361-****-****-2222",
    issuedAtIso: "2026-11-20T18:00:00+09:00",
    nextBillingAtIso: "2026-12-20T23:55:00+09:00",
    userEmail: "user2@cloudnote.io",
    customerName: "이영희",
  },
];

function createDeps(dueKeys: DueBillingKeyRecord[] = DUE_KEYS) {
  const planRepository: IPlanRepository = {
    getActivePlans: vi.fn().mockResolvedValue(PLANS),
  };
  const paymentGateway: IPaymentGateway = {
    confirmPayment: vi.fn(),
    chargeBillingKey: vi.fn(async (req) => ({
      ok: true as const,
      data: {
        paymentKey: `pk_${req.customerKey}`,
        orderId: req.orderId,
        orderName: req.orderName,
        status: "DONE",
        totalAmount: req.amount,
        method: "카드",
        card: { number: "4330-****-****-1111" },
        approvedAt: "2026-12-20T02:45:00+09:00",
      },
    })),
  };
  const paymentRepository: IPaymentRepository = {
    getLatestReceipt: vi.fn(),
    listDueBillingKeysForDate: vi.fn().mockResolvedValue(dueKeys),
    getBillingKeyByUserId: vi.fn(
      async (userId) => dueKeys.find((item) => item.userId === userId) ?? null
    ),
    upsertPaymentStatus: vi.fn(async (record) => record),
    recordConfirmedPayment: vi.fn().mockResolvedValue(undefined),
  };

  const chargeBillingPaymentUseCase = new ChargeBillingPaymentUseCase(
    planRepository,
    paymentGateway,
    paymentRepository
  );

  return {
    planRepository,
    paymentGateway,
    paymentRepository,
    chargeBillingPaymentUseCase,
  };
}

describe("ChargeDueBillingKeysUseCase", () => {
  it("fetches all billing keys due today regardless of time and charges every key using ChargeBillingPaymentUseCase", async () => {
    const {
      paymentGateway,
      paymentRepository,
      chargeBillingPaymentUseCase,
    } = createDeps();

    const useCase = new ChargeDueBillingKeysUseCase(
      paymentRepository,
      chargeBillingPaymentUseCase
    );

    const referenceDate = new Date("2026-12-20T02:44:00+09:00");
    const summary = await useCase.execute(referenceDate);

    expect(paymentRepository.listDueBillingKeysForDate).toHaveBeenCalledWith(
      referenceDate
    );
    expect(summary.targetDate).toBe("2026-12-20");
    expect(summary.totalDue).toBe(2);
    expect(summary.succeeded).toBe(2);
    expect(summary.failed).toBe(0);
    expect(summary.results).toHaveLength(2);
    expect(summary.results[0]).toEqual(
      expect.objectContaining({
        userId: "user-1",
        planId: "pro",
        ok: true,
        totalAmountKrw: 9900,
      })
    );
    expect(summary.results[1]).toEqual(
      expect.objectContaining({
        userId: "user-2",
        planId: "enterprise",
        ok: true,
        totalAmountKrw: 29900,
      })
    );
    expect(paymentGateway.chargeBillingKey).toHaveBeenCalledTimes(2);
    expect(paymentRepository.recordConfirmedPayment).toHaveBeenCalledTimes(2);
  });

  it("continues charging remaining billing keys even when one billing charge fails", async () => {
    const {
      paymentGateway,
      paymentRepository,
      chargeBillingPaymentUseCase,
    } = createDeps();

    vi.mocked(paymentGateway.chargeBillingKey!)
      .mockResolvedValueOnce({
        ok: false,
        code: "REJECT_CARD_COMPANY",
        message: "한도 초과로 결제가 거절되었습니다.",
        status: 403,
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          paymentKey: "pk_user_2",
          orderId: "CN-enterprise-monthly-ok",
          orderName: "CloudNote Enterprise 플랜 (월간 구독)",
          status: "DONE",
          totalAmount: 29900,
          method: "카드",
          approvedAt: "2026-12-20T02:45:00+09:00",
        },
      });

    const useCase = new ChargeDueBillingKeysUseCase(
      paymentRepository,
      chargeBillingPaymentUseCase
    );
    const summary = await useCase.execute(new Date("2026-12-20T02:44:00+09:00"));

    expect(summary.totalDue).toBe(2);
    expect(summary.succeeded).toBe(1);
    expect(summary.failed).toBe(1);
    expect(summary.results[0]).toEqual(
      expect.objectContaining({
        userId: "user-1",
        ok: false,
        errorCode: "REJECT_CARD_COMPANY",
      })
    );
    expect(summary.results[1]).toEqual(
      expect.objectContaining({
        userId: "user-2",
        ok: true,
        totalAmountKrw: 29900,
      })
    );
  });

  it("returns an empty summary when no billing keys are due today", async () => {
    const {
      paymentGateway,
      paymentRepository,
      chargeBillingPaymentUseCase,
    } = createDeps([]);

    const useCase = new ChargeDueBillingKeysUseCase(
      paymentRepository,
      chargeBillingPaymentUseCase
    );
    const summary = await useCase.execute(new Date("2026-12-20T12:00:00+09:00"));

    expect(summary).toEqual({
      targetDate: "2026-12-20",
      totalDue: 0,
      succeeded: 0,
      failed: 0,
      results: [],
    });
    expect(paymentGateway.chargeBillingKey).not.toHaveBeenCalled();
  });
});
