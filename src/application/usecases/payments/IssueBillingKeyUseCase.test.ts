import { describe, expect, it, vi } from "vitest";
import type { IPaymentGateway } from "@/src/domain/repositories/IPaymentGateway";
import type { IPaymentRepository } from "@/src/domain/repositories/IPaymentRepository";
import { IssueBillingKeyUseCase } from "./IssueBillingKeyUseCase";

function createDeps() {
  const paymentGateway: IPaymentGateway = {
    confirmPayment: vi.fn(),
    issueBillingKey: vi.fn().mockResolvedValue({
      ok: true,
      data: {
        billingKey: "bk_test_secret_12345",
        customerKey: "user-uuid-123",
        authenticatedAt: "2026-12-12T10:00:00+09:00",
        cardCompany: "현대",
        cardNumber: "4330-****-****-1234",
      },
    }),
  };
  const paymentRepository: IPaymentRepository = {
    getLatestReceipt: vi.fn(),
    saveBillingKey: vi.fn(async (record) => record),
  };
  return { paymentGateway, paymentRepository };
}

describe("IssueBillingKeyUseCase", () => {
  it("rejects missing authKey or customerKey without calling gateway", async () => {
    const { paymentGateway, paymentRepository } = createDeps();
    const useCase = new IssueBillingKeyUseCase(
      paymentGateway,
      paymentRepository
    );

    const res = await useCase.execute({
      authKey: "",
      customerKey: "user-uuid-123",
      userId: "user-uuid-123",
      planId: "pro",
      billingCycle: "monthly",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(400);
      expect(res.code).toBe("INVALID_REQUEST");
    }
    expect(paymentGateway.issueBillingKey).not.toHaveBeenCalled();
  });

  it("issues billingKey from TossPayments and saves it with default 30-day interval", async () => {
    const { paymentGateway, paymentRepository } = createDeps();
    const useCase = new IssueBillingKeyUseCase(
      paymentGateway,
      paymentRepository
    );

    const res = await useCase.execute({
      authKey: "auth_key_abc",
      customerKey: "user-uuid-123",
      userId: "user-uuid-123",
      planId: "pro",
      billingCycle: "monthly",
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.billingRecord.billingKey).toBe("bk_test_secret_12345");
      expect(res.billingRecord.billingIntervalDays).toBe(30);
      expect(res.billingRecord.cardCompany).toBe("현대");
    }
    expect(paymentGateway.issueBillingKey).toHaveBeenCalledWith({
      authKey: "auth_key_abc",
      customerKey: "user-uuid-123",
    });
    expect(paymentRepository.saveBillingKey).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-uuid-123",
        billingKey: "bk_test_secret_12345",
        billingIntervalDays: 30,
      })
    );
  });

  it("propagates TossPayments billing issue errors", async () => {
    const { paymentGateway, paymentRepository } = createDeps();
    vi.mocked(paymentGateway.issueBillingKey!).mockResolvedValueOnce({
      ok: false,
      code: "INVALID_AUTH_KEY",
      message: "유효하지 않은 authKey입니다.",
      status: 400,
    });

    const useCase = new IssueBillingKeyUseCase(
      paymentGateway,
      paymentRepository
    );
    const res = await useCase.execute({
      authKey: "expired_key",
      customerKey: "user-uuid-123",
      userId: "user-uuid-123",
      planId: "pro",
      billingCycle: "monthly",
    });

    expect(res).toEqual({
      ok: false,
      code: "INVALID_AUTH_KEY",
      message: "유효하지 않은 authKey입니다.",
      status: 400,
    });
    expect(paymentRepository.saveBillingKey).not.toHaveBeenCalled();
  });
});
