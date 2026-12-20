import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetUser = vi.fn();
const mockGetBillingKeyByUserId = vi.fn();
const mockDeleteBillingKey = vi.fn();
const mockCancelSubscriptionAndDeleteBillingKey = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/src/infrastructure/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}));

vi.mock("@/src/infrastructure/payments/TossPaymentGateway", () => ({
  TossPaymentGateway: class {
    confirmPayment = vi.fn();
    deleteBillingKey = mockDeleteBillingKey;
  },
}));

vi.mock("@/src/infrastructure/repositories/SupabasePaymentRepository", () => ({
  SupabasePaymentRepository: class {
    getLatestReceipt = vi.fn();
    getBillingKeyByUserId = mockGetBillingKeyByUserId;
    cancelSubscriptionAndDeleteBillingKey =
      mockCancelSubscriptionAndDeleteBillingKey;
  },
}));

import { POST } from "./route";

describe("POST /api/payments/billing/cancel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when user is not authenticated", async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null } });

    const res = await POST();
    expect(res.status).toBe(401);
    expect(mockDeleteBillingKey).not.toHaveBeenCalled();
  });

  it("deletes billing key, preserves paid access cookie until nextBillingAt, and revalidates dashboard", async () => {
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: "user-1", email: "user@cloudnote.io" } },
    });
    mockGetBillingKeyByUserId.mockResolvedValueOnce({
      userId: "user-1",
      customerKey: "user-1",
      billingKey: "bk_active_123",
      planId: "pro",
      billingCycle: "monthly",
      billingIntervalDays: 30,
      issuedAtIso: "2026-11-20T00:00:00+09:00",
    });
    mockDeleteBillingKey.mockResolvedValueOnce({ ok: true });
    mockCancelSubscriptionAndDeleteBillingKey.mockResolvedValueOnce({
      planId: "pro",
      nextBillingAtIso: "2027-01-20T00:00:00+09:00",
      canceledAtIso: "2026-12-20T12:15:00.000Z",
    });

    const res = await POST();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.billingKeyDeleted).toBe(true);
    expect(json.nextBillingAtIso).toBe("2027-01-20T00:00:00+09:00");
    expect(res.headers.get("set-cookie")).toContain("cn_paid_access=");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/dashboard");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/notes");
  });
});
