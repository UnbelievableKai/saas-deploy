import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockChargeAllTodayDueBillingKeys = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/src/infrastructure/payments/runDailyBillingCharges", () => ({
  chargeAllTodayDueBillingKeys: (...args: unknown[]) =>
    mockChargeAllTodayDueBillingKeys(...args),
}));

import { GET, POST } from "./route";

describe("/api/payments/billing/charge-due route", () => {
  const originalCronSecret = process.env.CRON_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = "test-cron-secret-123";
  });

  afterEach(() => {
    if (originalCronSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = originalCronSecret;
    }
  });

  it("returns 401 when Authorization header is missing or does not match CRON_SECRET", async () => {
    const reqWithoutHeader = new Request(
      "http://localhost:3000/api/payments/billing/charge-due",
      { method: "GET" }
    );
    const res1 = await GET(reqWithoutHeader);
    expect(res1.status).toBe(401);

    const reqWrongToken = new Request(
      "http://localhost:3000/api/payments/billing/charge-due",
      {
        method: "GET",
        headers: { Authorization: "Bearer wrong-secret" },
      }
    );
    const res2 = await GET(reqWrongToken);
    expect(res2.status).toBe(401);
    expect(mockChargeAllTodayDueBillingKeys).not.toHaveBeenCalled();
  });

  it("executes chargeAllTodayDueBillingKeys on authorized GET (Vercel Cron) and returns summary", async () => {
    mockChargeAllTodayDueBillingKeys.mockResolvedValueOnce({
      targetDate: "2026-12-20",
      totalDue: 2,
      succeeded: 2,
      failed: 0,
      results: [
        {
          userId: "user-1",
          planId: "pro",
          billingCycle: "monthly",
          ok: true,
          orderNumber: "CN-pro-monthly-1",
          totalAmountKrw: 9900,
        },
      ],
    });

    const req = new Request(
      "http://localhost:3000/api/payments/billing/charge-due",
      {
        method: "GET",
        headers: { Authorization: "Bearer test-cron-secret-123" },
      }
    );

    const res = await GET(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.summary).toEqual(
      expect.objectContaining({
        targetDate: "2026-12-20",
        totalDue: 2,
        succeeded: 2,
        failed: 0,
      })
    );
    expect(mockChargeAllTodayDueBillingKeys).toHaveBeenCalledTimes(1);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/dashboard");
  });

  it("also supports authorized POST requests and handles unexpected errors cleanly", async () => {
    mockChargeAllTodayDueBillingKeys.mockRejectedValueOnce(
      new Error("DB connection timeout")
    );

    const req = new Request(
      "http://localhost:3000/api/payments/billing/charge-due",
      {
        method: "POST",
        headers: { Authorization: "Bearer test-cron-secret-123" },
      }
    );

    const res = await POST(req);
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(json.code).toBe("BILLING_CRON_ERROR");
  });
});
