import { describe, expect, it, vi } from "vitest";
import type { IPaymentGateway } from "@/src/domain/repositories/IPaymentGateway";
import type { IPaymentRepository } from "@/src/domain/repositories/IPaymentRepository";
import { CancelSubscriptionUseCase } from "./CancelSubscriptionUseCase";

function createDeps() {
  const paymentGateway: IPaymentGateway = {
    confirmPayment: vi.fn(),
    deleteBillingKey: vi.fn().mockResolvedValue({ ok: true }),
  };
  const paymentRepository: IPaymentRepository = {
    getLatestReceipt: vi.fn(),
    getBillingKeyByUserId: vi.fn().mockResolvedValue({
      userId: "user-1",
      customerKey: "user-1",
      billingKey: "bk_to_delete_123",
      planId: "pro",
      billingCycle: "monthly",
      billingIntervalDays: 30,
      issuedAtIso: "2026-11-20T00:00:00+09:00",
    }),
    cancelSubscriptionAndDeleteBillingKey: vi.fn().mockResolvedValue({
      planId: "pro",
      nextBillingAtIso: "2027-01-20T00:00:00+09:00",
      canceledAtIso: "2026-12-20T12:10:00.000Z",
    }),
  };
  return { paymentGateway, paymentRepository };
}

describe("CancelSubscriptionUseCase", () => {
  it("deletes TossPayments billingKey and DB billingKey while keeping access until nextBillingAt", async () => {
    const { paymentGateway, paymentRepository } = createDeps();
    const useCase = new CancelSubscriptionUseCase(
      paymentGateway,
      paymentRepository
    );

    const res = await useCase.execute({ userId: "user-1" });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.billingKeyDeleted).toBe(true);
      expect(res.planId).toBe("pro");
      expect(res.nextBillingAtIso).toBe("2027-01-20T00:00:00+09:00");
    }
    expect(paymentGateway.deleteBillingKey).toHaveBeenCalledWith(
      "bk_to_delete_123"
    );
    expect(
      paymentRepository.cancelSubscriptionAndDeleteBillingKey
    ).toHaveBeenCalledWith("user-1", expect.any(String));
  });

  it("still marks subscription canceled in DB when no billingKey exists", async () => {
    const { paymentGateway, paymentRepository } = createDeps();
    vi.mocked(paymentRepository.getBillingKeyByUserId!).mockResolvedValueOnce(
      null
    );

    const useCase = new CancelSubscriptionUseCase(
      paymentGateway,
      paymentRepository
    );
    const res = await useCase.execute({ userId: "user-1" });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.billingKeyDeleted).toBe(false);
    }
    expect(paymentGateway.deleteBillingKey).not.toHaveBeenCalled();
    expect(
      paymentRepository.cancelSubscriptionAndDeleteBillingKey
    ).toHaveBeenCalledTimes(1);
  });

  it("aborts DB update and returns error if TossPayments billingKey deletion fails", async () => {
    const { paymentGateway, paymentRepository } = createDeps();
    vi.mocked(paymentGateway.deleteBillingKey!).mockResolvedValueOnce({
      ok: false,
      code: "TOSS_DELETE_FAILED",
      message: "빌링키 삭제에 실패했습니다.",
      status: 502,
    });

    const useCase = new CancelSubscriptionUseCase(
      paymentGateway,
      paymentRepository
    );
    const res = await useCase.execute({ userId: "user-1" });

    expect(res).toEqual({
      ok: false,
      code: "TOSS_DELETE_FAILED",
      message: "빌링키 삭제에 실패했습니다.",
      status: 502,
    });
    expect(
      paymentRepository.cancelSubscriptionAndDeleteBillingKey
    ).not.toHaveBeenCalled();
  });
});
