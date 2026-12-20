import { describe, expect, it } from "vitest";
import { evaluatePrivateAccess } from "./AccessControl";

describe("evaluatePrivateAccess", () => {
  it("denies unauthenticated users and redirects to /auth", () => {
    expect(evaluatePrivateAccess(null, null)).toEqual({
      allowed: false,
      reason: "unauthenticated",
      planId: null,
      redirectTo: "/auth",
    });
  });

  it("denies authenticated users on free or inactive plans and redirects to /payment", () => {
    expect(
      evaluatePrivateAccess("u1", { planId: "free", status: "active" })
    ).toEqual({
      allowed: false,
      reason: "unpaid",
      planId: "free",
      redirectTo: "/payment?required=1",
    });

    expect(
      evaluatePrivateAccess("u1", { planId: "pro", status: "canceled" })
    ).toEqual({
      allowed: false,
      reason: "unpaid",
      planId: "pro",
      redirectTo: "/payment?required=1",
    });

    expect(evaluatePrivateAccess("u1", null)).toEqual({
      allowed: false,
      reason: "unpaid",
      planId: null,
      redirectTo: "/payment?required=1",
    });
  });

  it("allows authenticated users with active or trialing paid plans (pro, enterprise)", () => {
    expect(
      evaluatePrivateAccess("u1", { planId: "pro", status: "active" })
    ).toEqual({
      allowed: true,
      reason: "paid",
      planId: "pro",
      redirectTo: null,
    });

    expect(
      evaluatePrivateAccess("u1", { planId: "enterprise", status: "trialing" })
    ).toEqual({
      allowed: true,
      reason: "paid",
      planId: "enterprise",
      redirectTo: null,
    });
  });

  it("keeps paid access allowed until before nextBillingAt when canceled at period end, and blocks once nextBillingAt arrives", () => {
    const nextBillingAt = "2027-01-20T00:00:00+09:00";

    // Before nextBillingAt (2027-01-19 23:59:59 KST) -> still allowed!
    expect(
      evaluatePrivateAccess(
        "u1",
        {
          planId: "pro",
          status: "active",
          cancelAtPeriodEnd: true,
          nextBillingAt,
        },
        new Date("2027-01-19T23:59:59+09:00")
      )
    ).toEqual({
      allowed: true,
      reason: "paid",
      planId: "pro",
      redirectTo: null,
    });

    // On/after nextBillingAt (2027-01-20 00:00:00 KST) -> access expires!
    expect(
      evaluatePrivateAccess(
        "u1",
        {
          planId: "pro",
          status: "active",
          cancelAtPeriodEnd: true,
          nextBillingAt,
        },
        new Date("2027-01-20T00:00:00+09:00")
      )
    ).toEqual({
      allowed: false,
      reason: "unpaid",
      planId: "pro",
      redirectTo: "/payment?required=1",
    });
  });
});
