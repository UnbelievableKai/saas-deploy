import { describe, expect, it, vi } from "vitest";
import type { BillingKeyRecord } from "@/src/domain/entities/Payment";
import type { Plan } from "@/src/domain/entities/Plan";
import type { IPaymentGateway } from "@/src/domain/repositories/IPaymentGateway";
import type { IPaymentRepository } from "@/src/domain/repositories/IPaymentRepository";
import type { IPlanRepository } from "@/src/domain/repositories/IPlanRepository";
import { ChargeBillingPaymentUseCase } from "./ChargeBillingPaymentUseCase";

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

const SAVED_BILLING: BillingKeyRecord = {
  userId: "user-uuid-123",
  customerKey: "user-uuid-123",
  billingKey: "bk_saved_12345",
  planId: "pro",
  billingCycle: "monthly",
  billingIntervalDays: 30,
  cardCompany: "현대",
  cardNumber: "4330-****-****-1234",
  issuedAtIso: "2026-12-12T10:00:00.000Z",
};

function createDeps(billingRecord: BillingKeyRecord | null = SAVED_BILLING) {
  const planRepository: IPlanRepository = {
    getActivePlans: vi.fn().mockResolvedValue(PLANS),
  };
  const paymentGateway: IPaymentGateway = {
    confirmPayment: vi.fn(),
    chargeBillingKey: vi.fn().mockResolvedValue({
      ok: true,
      data: {
        paymentKey: "pk_billing_001",
        orderId: "CN-pro-monthly-charge01",
        orderName: "CloudNote Pro 플랜 (월간 구독)",
        status: "DONE",
        totalAmount: 9900,
        method: "카드",
        card: { number: "4330-****-****-1234" },
        approvedAt: "2026-12-12T10:05:00+09:00",
        receipt: { url: "https://dashboard.tosspayments.com/receipt/b1" },
      },
    }),
  };
  const paymentRepository: IPaymentRepository = {
    getLatestReceipt: vi.fn(),
    getBillingKeyByUserId: vi.fn().mockResolvedValue(billingRecord),
    upsertPaymentStatus: vi.fn(async (r) => r),
    recordConfirmedPayment: vi.fn().mockResolvedValue(undefined),
  };
  return { planRepository, paymentGateway, paymentRepository };
}

describe("ChargeBillingPaymentUseCase", () => {
  it("returns 404 when no billing key is stored for the user", async () => {
    const { planRepository, paymentGateway, paymentRepository } =
      createDeps(null);
    const useCase = new ChargeBillingPaymentUseCase(
      planRepository,
      paymentGateway,
      paymentRepository
    );

    const res = await useCase.execute({
      userId: "user-uuid-123",
      userEmail: "buyer@cloudnote.io",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(404);
      expect(res.code).toBe("BILLING_KEY_NOT_FOUND");
    }
    expect(paymentGateway.chargeBillingKey).not.toHaveBeenCalled();
  });

  it("charges stored billingKey, records paid status, and schedules next billing exactly 1 month later (date-only)", async () => {
    const { planRepository, paymentGateway, paymentRepository } = createDeps();
    const useCase = new ChargeBillingPaymentUseCase(
      planRepository,
      paymentGateway,
      paymentRepository
    );

    const res = await useCase.execute({
      userId: "user-uuid-123",
      userEmail: "buyer@cloudnote.io",
      customerName: "홍길동",
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.billingIntervalDays).toBe(30);
      expect(res.receipt.totalAmountKrw).toBe(9900);
      expect(res.receipt.planName).toBe("CloudNote Pro");
      // 2026-12-12 (any time) -> exact 1 month later date-only KST: 2027-01-12T00:00:00+09:00
      expect(res.nextBillingAtIso).toBe("2027-01-12T00:00:00+09:00");
      expect(res.receipt.nextBillingDateLabel).toBe("2027년 1월 12일");
    }

    expect(paymentGateway.chargeBillingKey).toHaveBeenCalledWith(
      expect.objectContaining({
        billingKey: "bk_saved_12345",
        customerKey: "user-uuid-123",
        amount: 9900,
      })
    );
    expect(paymentRepository.recordConfirmedPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-uuid-123",
        planId: "pro",
        totalAmountKrw: 9900,
      })
    );
  });

  it("records failed status when TossPayments billing charge is rejected", async () => {
    const { planRepository, paymentGateway, paymentRepository } = createDeps();
    vi.mocked(paymentGateway.chargeBillingKey!).mockResolvedValueOnce({
      ok: false,
      code: "REJECT_CARD_COMPANY",
      message: "한도 초과로 결제가 거절되었습니다.",
      status: 403,
    });

    const useCase = new ChargeBillingPaymentUseCase(
      planRepository,
      paymentGateway,
      paymentRepository
    );
    const res = await useCase.execute({
      userId: "user-uuid-123",
    });

    expect(res).toEqual({
      ok: false,
      code: "REJECT_CARD_COMPANY",
      message: "한도 초과로 결제가 거절되었습니다.",
      status: 403,
    });
    expect(paymentRepository.upsertPaymentStatus).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "failed",
        reasonCode: "REJECT_CARD_COMPANY",
      })
    );
    expect(paymentRepository.recordConfirmedPayment).not.toHaveBeenCalled();
  });
});
