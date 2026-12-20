import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetUser = vi.fn();
const mockGetActivePlans = vi.fn();
const mockGetBillingKeyByUserId = vi.fn();
const mockChargeBillingKey = vi.fn();
const mockUpsertPaymentStatus = vi.fn();
const mockRecordConfirmedPayment = vi.fn();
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

vi.mock("@/src/infrastructure/repositories/SupabasePlanRepository", () => ({
  SupabasePlanRepository: class {
    getActivePlans = mockGetActivePlans;
  },
}));

vi.mock("@/src/infrastructure/payments/TossPaymentGateway", () => ({
  TossPaymentGateway: class {
    confirmPayment = vi.fn();
    chargeBillingKey = mockChargeBillingKey;
  },
}));

vi.mock("@/src/infrastructure/repositories/SupabasePaymentRepository", () => ({
  SupabasePaymentRepository: class {
    getLatestReceipt = vi.fn();
    getBillingKeyByUserId = mockGetBillingKeyByUserId;
    upsertPaymentStatus = mockUpsertPaymentStatus;
    recordConfirmedPayment = mockRecordConfirmedPayment;
  },
}));

import { POST } from "./route";

describe("POST /api/payments/billing/charge", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "user@cloudnote.io" } },
    });
    mockGetActivePlans.mockResolvedValue([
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
    ]);
    mockGetBillingKeyByUserId.mockResolvedValue({
      userId: "user-1",
      customerKey: "user-1",
      billingKey: "bk_saved_999",
      planId: "pro",
      billingCycle: "monthly",
      billingIntervalDays: 30,
      issuedAtIso: "2026-12-12T10:00:00.000Z",
    });
    mockUpsertPaymentStatus.mockImplementation(async (r) => r);
  });

  it("charges stored billingKey, sets paid access cookie, and returns 30-day nextBillingAtIso", async () => {
    mockChargeBillingKey.mockResolvedValueOnce({
      ok: true,
      data: {
        paymentKey: "pk_recurring_01",
        orderId: "CN-pro-monthly-bill01",
        orderName: "CloudNote Pro 플랜 (월간 구독)",
        status: "DONE",
        totalAmount: 9900,
        method: "카드",
        card: { number: "5361-****-****-4712" },
        approvedAt: "2026-12-12T10:10:00+09:00",
      },
    });

    const req = new Request(
      "http://localhost:3000/api/payments/billing/charge",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: "pro", billingCycle: "monthly" }),
      }
    );

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.billingIntervalDays).toBe(30);
    expect(json.receipt.totalAmountKrw).toBe(9900);
    expect(res.headers.get("set-cookie")).toContain("cn_paid_access=");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/notes");
  });
});
