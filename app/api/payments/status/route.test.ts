import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetUser = vi.fn();
const mockGetActivePlans = vi.fn();
const mockGetPaymentStatusByOrderNumber = vi.fn();
const mockUpsertPaymentStatus = vi.fn();
const mockListRecentPaymentStatuses = vi.fn();

vi.mock("server-only", () => ({}));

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

vi.mock("@/src/infrastructure/repositories/SupabasePaymentRepository", () => ({
  SupabasePaymentRepository: class {
    getLatestReceipt = vi.fn();
    getPaymentStatusByOrderNumber = mockGetPaymentStatusByOrderNumber;
    upsertPaymentStatus = mockUpsertPaymentStatus;
    listRecentPaymentStatuses = mockListRecentPaymentStatuses;
  },
}));

import { GET, POST } from "./route";

describe("/api/payments/status route", () => {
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
    mockGetPaymentStatusByOrderNumber.mockResolvedValue(null);
    mockUpsertPaymentStatus.mockImplementation(async (record) => record);
  });

  it("POST records payment status (pending / canceled / failed) and returns 200", async () => {
    const req = new Request("http://localhost:3000/api/payments/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: "CN-pro-monthly-abcdef",
        planId: "pro",
        billingCycle: "monthly",
        amount: 9900,
        status: "canceled",
        reasonCode: "USER_CANCEL",
        reasonMessage: "사용자가 결제를 취소했습니다.",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.record).toEqual(
      expect.objectContaining({
        orderNumber: "CN-pro-monthly-abcdef",
        status: "canceled",
        reasonCode: "USER_CANCEL",
      })
    );
  });

  it("GET returns recent payment statuses for the current user", async () => {
    mockListRecentPaymentStatuses.mockResolvedValueOnce([
      {
        orderNumber: "CN-pro-monthly-abcdef",
        userId: "user-1",
        planId: "pro",
        billingCycle: "monthly",
        status: "canceled",
        totalAmountKrw: 9900,
        updatedAtIso: "2026-12-12T08:00:00.000Z",
      },
    ]);

    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.records).toHaveLength(1);
    expect(json.records[0].status).toBe("canceled");
  });
});
