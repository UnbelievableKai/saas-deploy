import "server-only";
import type {
  SubscriptionStatus,
  ViewerSubscription,
} from "@/src/domain/entities/AccessControl";
import type { PlanId } from "@/src/domain/entities/Plan";
import type { IAccessRepository } from "@/src/domain/repositories/IAccessRepository";
import { readPaidAccessFromCookies } from "@/src/infrastructure/payments/paidAccessCookie";
import { createClient } from "@/src/infrastructure/supabase/server";

export class SupabaseAccessRepository implements IAccessRepository {
  async getViewerSubscription(): Promise<ViewerSubscription> {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return { userId: null, subscription: null };
    }

    const { data: sub } = await supabase
      .from("subscriptions")
      .select(
        "plan_id, status, cancel_at_period_end, current_period_end, next_billing_at"
      )
      .eq("user_id", user.id)
      .maybeSingle();

    const dbPlanId = sub?.plan_id as PlanId | undefined;
    const dbStatus = sub?.status as SubscriptionStatus | undefined;

    if (
      dbPlanId &&
      dbStatus &&
      (dbPlanId === "pro" || dbPlanId === "enterprise")
    ) {
      return {
        userId: user.id,
        subscription: {
          planId: dbPlanId,
          status: dbStatus,
          cancelAtPeriodEnd: sub?.cancel_at_period_end ?? false,
          currentPeriodEnd: sub?.current_period_end ?? null,
          nextBillingAt: sub?.next_billing_at ?? null,
        },
      };
    }

    // Fallback for local/test TossPayments confirmation when SUPABASE_SERVICE_ROLE_KEY is unset
    const signedPaidAccess = await readPaidAccessFromCookies(user.id);
    if (signedPaidAccess) {
      return {
        userId: user.id,
        subscription: {
          planId: signedPaidAccess.planId,
          status: signedPaidAccess.status,
          cancelAtPeriodEnd: signedPaidAccess.cancelAtPeriodEnd ?? false,
          nextBillingAt: signedPaidAccess.nextBillingAtIso ?? null,
        },
      };
    }

    if (!sub) {
      return { userId: user.id, subscription: null };
    }

    return {
      userId: user.id,
      subscription: {
        planId: sub.plan_id as PlanId,
        status: sub.status as SubscriptionStatus,
        cancelAtPeriodEnd: sub.cancel_at_period_end ?? false,
        currentPeriodEnd: sub.current_period_end ?? null,
        nextBillingAt: sub.next_billing_at ?? null,
      },
    };
  }
}
