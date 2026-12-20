import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { SubscriptionStatus } from "@/src/domain/entities/AccessControl";
import type { PlanId } from "@/src/domain/entities/Plan";
import { getTossSecretKey } from "./tossServerEnv";

export const PAID_ACCESS_COOKIE_NAME = "cn_paid_access";

export interface PaidAccessPayload {
  userId: string;
  planId: Exclude<PlanId, "free">;
  status: Extract<SubscriptionStatus, "active" | "trialing">;
  orderId: string;
  issuedAt?: number;
  cancelAtPeriodEnd?: boolean;
  nextBillingAtIso?: string | null;
}

function sign(encodedPayload: string): string {
  return createHmac("sha256", getTossSecretKey())
    .update(encodedPayload)
    .digest("base64url");
}

export function createPaidAccessToken(payload: PaidAccessPayload): string {
  const fullPayload: PaidAccessPayload = {
    ...payload,
    issuedAt: payload.issuedAt ?? Date.now(),
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString(
    "base64url"
  );
  const signature = sign(encoded);
  return `${encoded}.${signature}`;
}

export function verifyPaidAccessToken(
  token: string,
  expectedUserId: string
): PaidAccessPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = sign(encoded);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<PaidAccessPayload>;

    if (
      parsed.userId !== expectedUserId ||
      (parsed.planId !== "pro" && parsed.planId !== "enterprise") ||
      (parsed.status !== "active" && parsed.status !== "trialing") ||
      typeof parsed.orderId !== "string"
    ) {
      return null;
    }

    return {
      userId: parsed.userId,
      planId: parsed.planId,
      status: parsed.status,
      orderId: parsed.orderId,
      issuedAt: parsed.issuedAt,
      cancelAtPeriodEnd: parsed.cancelAtPeriodEnd === true,
      nextBillingAtIso:
        typeof parsed.nextBillingAtIso === "string"
          ? parsed.nextBillingAtIso
          : null,
    };
  } catch {
    return null;
  }
}

export function setPaidAccessCookie(
  response: NextResponse,
  payload: PaidAccessPayload
): void {
  const token = createPaidAccessToken(payload);
  response.cookies.set(PAID_ACCESS_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function readPaidAccessFromCookies(
  expectedUserId: string
): Promise<PaidAccessPayload | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(PAID_ACCESS_COOKIE_NAME)?.value;
    if (!raw) return null;
    return verifyPaidAccessToken(raw, expectedUserId);
  } catch {
    return null;
  }
}

export async function clearPaidAccessCookie(): Promise<void> {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(PAID_ACCESS_COOKIE_NAME);
  } catch {
    // Ignore when cookies() cannot be mutated in a read-only context
  }
}
