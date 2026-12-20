import type { PlanId } from "./Plan";

export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "canceled"
  | "expired";

export interface SubscriptionAccessInfo {
  planId: PlanId;
  status: SubscriptionStatus;
  cancelAtPeriodEnd?: boolean;
  nextBillingAt?: string | null;
  currentPeriodEnd?: string | null;
}

export interface ViewerSubscription {
  userId: string | null;
  subscription: SubscriptionAccessInfo | null;
}

export interface AccessDecision {
  allowed: boolean;
  reason: "paid" | "unauthenticated" | "unpaid";
  planId: PlanId | null;
  redirectTo: string | null;
}

const PAID_PLANS: ReadonlySet<PlanId> = new Set(["pro", "enterprise"]);
const ACTIVE_STATUSES: ReadonlySet<SubscriptionStatus> = new Set([
  "active",
  "trialing",
]);

function hasRemainingGracePeriod(
  subscription: SubscriptionAccessInfo,
  now: Date
): boolean {
  const accessUntilIso =
    subscription.currentPeriodEnd ?? subscription.nextBillingAt ?? null;
  if (!accessUntilIso) return false;
  const accessUntilMs = new Date(accessUntilIso).getTime();
  if (Number.isNaN(accessUntilMs)) return false;
  return now.getTime() < accessUntilMs;
}

export function evaluatePrivateAccess(
  userId: string | null,
  subscription: SubscriptionAccessInfo | null,
  now: Date = new Date()
): AccessDecision {
  if (!userId) {
    return {
      allowed: false,
      reason: "unauthenticated",
      planId: null,
      redirectTo: "/auth",
    };
  }

  if (subscription && PAID_PLANS.has(subscription.planId)) {
    const isCancelScheduled =
      subscription.cancelAtPeriodEnd === true ||
      subscription.status === "canceled";

    if (isCancelScheduled) {
      if (hasRemainingGracePeriod(subscription, now)) {
        return {
          allowed: true,
          reason: "paid",
          planId: subscription.planId,
          redirectTo: null,
        };
      }
      return {
        allowed: false,
        reason: "unpaid",
        planId: subscription.planId,
        redirectTo: "/payment?required=1",
      };
    }

    if (ACTIVE_STATUSES.has(subscription.status)) {
      return {
        allowed: true,
        reason: "paid",
        planId: subscription.planId,
        redirectTo: null,
      };
    }
  }

  return {
    allowed: false,
    reason: "unpaid",
    planId: subscription?.planId ?? null,
    redirectTo: "/payment?required=1",
  };
}
