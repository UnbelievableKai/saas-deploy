import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetUser = vi.fn();
const mockGetActivePlans = vi.fn();
const mockIssueBillingKey = vi.fn();
const mockChargeBillingKey = vi.fn();
const mockSaveBillingKey = vi.fn();
const mockGetBillingKeyByUserId = vi.fn();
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
    issueBillingKey = mockIssueBillingKey;
    chargeBillingKey = mockChargeBillingKey;
  },
}));

vi.mock("@/src/infrastructure/repositories/SupabasePaymentRepository", () => ({
  SupabasePaymentRepository: class {
    getLatestReceipt = vi.fn();
    saveBillingKey = mockSaveBillingKey;
    getBillingKeyByUserId = mockGetBillingKeyByUserId;
    upsertPaymentStatus = mockUpsertPaymentStatus;
    recordConfirmedPayment = mockRecordConfirmedPayment;
  },
}));

import { POST } from "./route";

describe("POST /api/payments/billing/issue", () => {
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
    mockSaveBillingKey.mockImplementation(async (record) => record);
    mockUpsertPaymentStatus.mockImplementation(async (record) => record);
  });

  it("issues billingKey without charging when chargeImmediately is false", async () => {
    mockIssueBillingKey.mockResolvedValueOnce({
      ok: true,
      data: {
        billingKey: "bk_secret_do_not_leak",
        customerKey: "user-1",
        authenticatedAt: "2026-12-12T10:00:00+09:00",
        cardCompany: "신한",
        cardNumber: "5361-****-****-4712",
      },
    });

    const req = new Request("http://localhost:3000/api/payments/billing/issue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        authKey: "auth_123",
        customerKey: "user-1",
        planId: "pro",
        billingCycle: "monthly",
        chargeImmediately: false,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.billing).toEqual(
      expect.objectContaining({
        customerKey: "user-1",
        planId: "pro",
        billingIntervalDays: 30,
        cardCompany: "신한",
      })
    );
    expect(json.billing.billingKey).toBeUndefined();
    expect(mockSaveBillingKey).toHaveBeenCalledTimes(1);
    expect(mockChargeBillingKey).not.toHaveBeenCalled();
  });

  it("issues billingKey and immediately executes the first 30-day billing charge by default", async () => {
    mockIssueBillingKey.mockResolvedValueOnce({
      ok: true,
      data: {
        billingKey: "bk_first_charge_123",
        customerKey: "user-1",
        authenticatedAt: "2026-12-13T10:00:00+09:00",
        cardCompany: "현대",
        cardNumber: "4330-****-****-1234",
      },
    });
    mockGetBillingKeyByUserId.mockResolvedValueOnce({
      userId: "user-1",
      customerKey: "user-1",
      billingKey: "bk_first_charge_123",
      planId: "pro",
      billingCycle: "monthly",
      billingIntervalDays: 30,
      cardCompany: "현대",
      cardNumber: "4330-****-****-1234",
      issuedAtIso: "2026-12-13T10:00:00+09:00",
    });
    mockChargeBillingKey.mockResolvedValueOnce({
      ok: true,
      data: {
        paymentKey: "pk_first_001",
        orderId: "CN-pro-monthly-first01",
        orderName: "CloudNote Pro 플랜 (월간 구독)",
        status: "DONE",
        totalAmount: 9900,
        method: "카드",
        card: { number: "4330-****-****-1234" },
        approvedAt: "2026-12-13T10:00:05+09:00",
      },
    });

    const req = new Request("http://localhost:3000/api/payments/billing/issue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        authKey: "auth_first_123",
        customerKey: "user-1",
        planId: "pro",
        billingCycle: "monthly",
        orderId: "CN-pro-monthly-first01",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.billing.billingKey).toBeUndefined();
    expect(json.receipt.orderNumber).toBe("CN-pro-monthly-first01");
    expect(json.receipt.totalAmountKrw).toBe(9900);
    expect(json.billingIntervalDays).toBe(30);
    expect(mockChargeBillingKey).toHaveBeenCalledWith(
      expect.objectContaining({
        billingKey: "bk_first_charge_123",
        customerKey: "user-1",
        amount: 9900,
        orderId: "CN-pro-monthly-first01",
      })
    );
    expect(res.headers.get("set-cookie")).toContain("cn_paid_access=");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/notes");
  });
});
