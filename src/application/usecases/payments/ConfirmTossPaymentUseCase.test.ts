import { describe, expect, it, vi } from "vitest";
import type { Plan } from "@/src/domain/entities/Plan";
import type { IPaymentGateway } from "@/src/domain/repositories/IPaymentGateway";
import type { IPaymentRepository } from "@/src/domain/repositories/IPaymentRepository";
import type { IPlanRepository } from "@/src/domain/repositories/IPlanRepository";
import { ConfirmTossPaymentUseCase } from "./ConfirmTossPaymentUseCase";

const PLANS: Plan[] = [
  {
    id: "pro",
    name: "Pro",
    tagline: "AI와 심층 지식 그래프",
    badge: "인기",
    monthlyPriceKrw: 9900,
    annualPriceKrw: 99000,
    maxNotes: null,
    storageLimitBytes: 107374182400,
    monthlyAiSummaryLimit: 150,
    maxCollaborators: 5,
    versionRetentionDays: 30,
    features: [],
    sortOrder: 2,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    tagline: "엔터프라이즈 보안",
    badge: "Scale",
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

function createDeps() {
  const planRepository: IPlanRepository = {
    getActivePlans: vi.fn().mockResolvedValue(PLANS),
  };
  const paymentGateway: IPaymentGateway = {
    confirmPayment: vi.fn().mockResolvedValue({
      ok: true,
      data: {
        paymentKey: "tgen_test_key",
        orderId: "CN-pro-monthly-123456",
        orderName: "CloudNote Pro 플랜 (월간 구독)",
        status: "DONE",
        totalAmount: 9900,
        method: "카드",
        card: { number: "4330-****-****-1234" },
        approvedAt: "2026-12-06T15:30:00+09:00",
        receipt: { url: "https://dashboard.tosspayments.com/receipt/1" },
      },
    }),
  };
  const paymentRepository: IPaymentRepository = {
    getLatestReceipt: vi.fn(),
    recordConfirmedPayment: vi.fn().mockResolvedValue(undefined),
    upsertPaymentStatus: vi.fn(async (record) => record),
  };
  return { planRepository, paymentGateway, paymentRepository };
}

describe("ConfirmTossPaymentUseCase", () => {
  it("rejects invalid confirm parameters without calling gateway", async () => {
    const { planRepository, paymentGateway, paymentRepository } = createDeps();
    const useCase = new ConfirmTossPaymentUseCase(
      planRepository,
      paymentGateway,
      paymentRepository
    );

    const result = await useCase.execute({
      paymentKey: "",
      orderId: "CN-pro-monthly-123456",
      amount: 9900,
      planId: "pro",
      billingCycle: "monthly",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(400);
      expect(result.code).toBe("INVALID_REQUEST");
    }
    expect(paymentGateway.confirmPayment).not.toHaveBeenCalled();
  });

  it("rejects tampered amount that does not match the selected plan price", async () => {
    const { planRepository, paymentGateway, paymentRepository } = createDeps();
    const useCase = new ConfirmTossPaymentUseCase(
      planRepository,
      paymentGateway,
      paymentRepository
    );

    const result = await useCase.execute({
      paymentKey: "tgen_test_key",
      orderId: "CN-pro-monthly-123456",
      amount: 1000,
      planId: "pro",
      billingCycle: "monthly",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(400);
      expect(result.code).toBe("AMOUNT_MISMATCH");
    }
    expect(paymentGateway.confirmPayment).not.toHaveBeenCalled();
  });

  it("confirms payment with TossPayments gateway, records it, and returns receipt", async () => {
    const { planRepository, paymentGateway, paymentRepository } = createDeps();
    const useCase = new ConfirmTossPaymentUseCase(
      planRepository,
      paymentGateway,
      paymentRepository
    );

    const result = await useCase.execute({
      paymentKey: "tgen_test_key",
      orderId: "CN-pro-monthly-123456",
      amount: 9900,
      planId: "pro",
      billingCycle: "monthly",
      userId: "user-123",
      userEmail: "buyer@cloudnote.io",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.receipt.orderNumber).toBe("CN-pro-monthly-123456");
      expect(result.receipt.totalAmountKrw).toBe(9900);
      expect(result.receipt.planName).toBe("CloudNote Pro");
      expect(result.receipt.userEmail).toBe("buyer@cloudnote.io");
    }
    expect(paymentGateway.confirmPayment).toHaveBeenCalledWith({
      paymentKey: "tgen_test_key",
      orderId: "CN-pro-monthly-123456",
      amount: 9900,
    });
    expect(paymentRepository.recordConfirmedPayment).toHaveBeenCalledTimes(1);
  });

  it("propagates TossPayments gateway error responses", async () => {
    const { planRepository, paymentGateway, paymentRepository } = createDeps();
    vi.mocked(paymentGateway.confirmPayment).mockResolvedValueOnce({
      ok: false,
      code: "REJECT_CARD_COMPANY",
      message: "카드사 승인이 거절되었습니다.",
      status: 403,
    });

    const useCase = new ConfirmTossPaymentUseCase(
      planRepository,
      paymentGateway,
      paymentRepository
    );

    const result = await useCase.execute({
      paymentKey: "tgen_test_key",
      orderId: "CN-pro-monthly-123456",
      amount: 9900,
      planId: "pro",
      billingCycle: "monthly",
    });

    expect(result).toEqual({
      ok: false,
      code: "REJECT_CARD_COMPANY",
      message: "카드사 승인이 거절되었습니다.",
      status: 403,
    });
    expect(paymentRepository.recordConfirmedPayment).not.toHaveBeenCalled();
    expect(paymentRepository.upsertPaymentStatus).toHaveBeenCalledWith(
      expect.objectContaining({
        orderNumber: "CN-pro-monthly-123456",
        status: "failed",
        reasonCode: "REJECT_CARD_COMPANY",
      })
    );
  });
});
