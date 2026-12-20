import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  createPaidAccessToken,
  verifyPaidAccessToken,
} from "./paidAccessCookie";

describe("paidAccessCookie token signing and verification", () => {
  it("creates and verifies an HMAC-signed paid access token for the matching user", () => {
    const token = createPaidAccessToken({
      userId: "user-abc-123",
      planId: "pro",
      status: "active",
      orderId: "CN-pro-monthly-999999",
    });

    const verified = verifyPaidAccessToken(token, "user-abc-123");
    expect(verified).toEqual(
      expect.objectContaining({
        userId: "user-abc-123",
        planId: "pro",
        status: "active",
        orderId: "CN-pro-monthly-999999",
      })
    );
  });

  it("rejects tokens belonging to another user or tampered tokens", () => {
    const token = createPaidAccessToken({
      userId: "user-abc-123",
      planId: "enterprise",
      status: "active",
      orderId: "CN-enterprise-annual-123456",
    });

    expect(verifyPaidAccessToken(token, "other-user")).toBeNull();
    expect(verifyPaidAccessToken(`${token}tampered`, "user-abc-123")).toBeNull();
    expect(verifyPaidAccessToken("invalid-format", "user-abc-123")).toBeNull();
  });
});
