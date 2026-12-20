import "server-only";
import { formatKoreanDate } from "@/src/domain/entities/Dashboard";
import {
  DEFAULT_BILLING_INTERVAL_DAYS,
  extractCardLast4,
  formatKoreanDateTimeKst,
  getKstDateBounds,
  isDueOnSameDayKst,
  type BillingKeyRecord,
  type ConfirmedPaymentRecord,
  type DueBillingKeyRecord,
  type PaymentMethodType,
  type PaymentStatus,
  type PaymentStatusRecord,
} from "@/src/domain/entities/Payment";
import type { PaymentReceipt } from "@/src/domain/entities/PaymentReceipt";
import {
  calculateOrderTotals,
  type BillingCycle,
  type PlanId,
} from "@/src/domain/entities/Plan";
import type {
  CancelSubscriptionRecord,
  IPaymentRepository,
} from "@/src/domain/repositories/IPaymentRepository";
import {
  deleteBillingKeyFallback,
  getBillingKeyFallback,
  listDueBillingKeysFallback,
  saveBillingKeyFallback,
  updateBillingScheduleFallback,
} from "@/src/infrastructure/payments/billingKeyStore";
import {
  getPaymentStatusFallback,
  listPaymentStatusesFallback,
  savePaymentStatusFallback,
} from "@/src/infrastructure/payments/paymentStatusStore";
import { createAdminClient } from "@/src/infrastructure/supabase/admin";
import { createClient } from "@/src/infrastructure/supabase/server";

const PREVIEW_RECEIPT: PaymentReceipt = {
  orderNumber: "CN-20251031-89412",
  planName: "CloudNote Pro",
  billingCycleLabel: "월간 갱신",
  totalAmountKrw: 9900,
  paymentMethodDetail: "카카오페이 (머니)",
  approvedAtLabel: "2025년 10월 31일 15:42:19",
  nextBillingDateLabel: "2025년 11월 30일",
  userEmail: "user@domain.com",
};

function parseReasonDetail(detail: string | null): {
  reasonCode: string | null;
  reasonMessage: string | null;
} {
  if (!detail) return { reasonCode: null, reasonMessage: null };
  const match = detail.match(/^\[([A-Za-z0-9_-]+)\]\s*(.*)$/);
  if (!match) return { reasonCode: null, reasonMessage: detail };
  return {
    reasonCode: match[1] ?? null,
    reasonMessage: match[2]?.trim() || null,
  };
}

export class SupabasePaymentRepository implements IPaymentRepository {
  async getLatestReceipt(): Promise<PaymentReceipt> {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return PREVIEW_RECEIPT;
    }

    const { data: row } = await supabase
      .from("payments")
      .select("*, plans(name)")
      .eq("user_id", user.id)
      .eq("status", "paid")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!row) {
      return {
        ...PREVIEW_RECEIPT,
        userEmail: user.email ?? PREVIEW_RECEIPT.userEmail,
      };
    }

    const plan = row.plans as { name: string } | null;
    const approvedAtLabel = row.approved_at
      ? formatKoreanDateTimeKst(row.approved_at)
      : formatKoreanDate(row.created_at);

    return {
      orderNumber: row.order_number,
      planName: `CloudNote ${plan?.name ?? "Pro"}`,
      billingCycleLabel: row.billing_cycle === "annual" ? "연간 갱신" : "월간 갱신",
      totalAmountKrw: row.total_amount_krw,
      paymentMethodDetail: row.payment_method_detail ?? row.payment_method,
      approvedAtLabel,
      nextBillingDateLabel: formatKoreanDate(row.next_billing_at),
      userEmail: user.email ?? PREVIEW_RECEIPT.userEmail,
      receiptUrl: row.receipt_url ?? null,
    };
  }

  async recordConfirmedPayment(record: ConfirmedPaymentRecord): Promise<void> {
    savePaymentStatusFallback({
      orderNumber: record.orderNumber,
      userId: record.userId,
      planId: record.planId,
      billingCycle: record.billingCycle,
      status: "paid",
      totalAmountKrw: record.totalAmountKrw,
      paymentMethod: record.paymentMethod,
      paymentMethodDetail: record.paymentMethodDetail,
      reasonCode: null,
      reasonMessage: null,
      updatedAtIso: record.approvedAtIso,
    });
    updateBillingScheduleFallback(record.userId, record.nextBillingAtIso);

    const admin = createAdminClient();
    if (!admin) {
      return;
    }

    const nextBillingUtcIso = new Date(record.nextBillingAtIso).toISOString();

    const { data: subscription } = await admin
      .from("subscriptions")
      .upsert(
        {
          user_id: record.userId,
          plan_id: record.planId,
          billing_cycle: record.billingCycle,
          status: "active",
          payment_method_type: record.paymentMethod,
          payment_method_label: record.paymentMethodDetail,
          current_period_start: new Date(record.approvedAtIso).toISOString(),
          current_period_end: nextBillingUtcIso,
          next_billing_at: nextBillingUtcIso,
          cancel_at_period_end: false,
          canceled_at: null,
        },
        { onConflict: "user_id" }
      )
      .select("id")
      .maybeSingle();

    await admin.from("payments").upsert(
      {
        order_number: record.orderNumber,
        user_id: record.userId,
        subscription_id: subscription?.id ?? null,
        plan_id: record.planId,
        billing_cycle: record.billingCycle,
        payment_method: record.paymentMethod,
        payment_method_detail: record.paymentMethodDetail,
        subtotal_krw: record.subtotalKrw,
        vat_krw: record.vatKrw,
        total_amount_krw: record.totalAmountKrw,
        status: "paid",
        approved_at: new Date(record.approvedAtIso).toISOString(),
        next_billing_at: nextBillingUtcIso,
        receipt_url: record.receiptUrl,
        pg_transaction_id: record.pgTransactionId,
      },
      { onConflict: "order_number" }
    );
  }

  async upsertPaymentStatus(
    record: PaymentStatusRecord
  ): Promise<PaymentStatusRecord> {
    savePaymentStatusFallback(record);

    const admin = createAdminClient();
    if (!admin || !record.userId) {
      return record;
    }

    const totals = calculateOrderTotals(record.totalAmountKrw);

    await admin.from("payments").upsert(
      {
        order_number: record.orderNumber,
        user_id: record.userId,
        plan_id: record.planId,
        billing_cycle: record.billingCycle,
        payment_method: record.paymentMethod ?? "card",
        payment_method_detail: record.paymentMethodDetail ?? null,
        subtotal_krw: totals.subtotalKrw,
        vat_krw: totals.vatKrw,
        total_amount_krw: totals.totalKrw,
        status: record.status,
      },
      { onConflict: "order_number" }
    );

    return record;
  }

  async getPaymentStatusByOrderNumber(
    orderNumber: string
  ): Promise<PaymentStatusRecord | null> {
    const admin = createAdminClient();
    if (admin) {
      const { data: row } = await admin
        .from("payments")
        .select("*")
        .eq("order_number", orderNumber)
        .maybeSingle();

      if (row) {
        const parsed = parseReasonDetail(row.payment_method_detail);
        return {
          orderNumber: row.order_number,
          userId: row.user_id,
          planId: row.plan_id as PlanId,
          billingCycle: row.billing_cycle as BillingCycle,
          status: row.status as PaymentStatus,
          totalAmountKrw: row.total_amount_krw,
          paymentMethod: row.payment_method as PaymentMethodType,
          paymentMethodDetail: row.payment_method_detail,
          reasonCode:
            row.status === "canceled" || row.status === "failed"
              ? parsed.reasonCode
              : null,
          reasonMessage:
            row.status === "canceled" || row.status === "failed"
              ? parsed.reasonMessage
              : null,
          updatedAtIso: row.approved_at ?? row.created_at,
        };
      }
    }

    return getPaymentStatusFallback(orderNumber);
  }

  async listRecentPaymentStatuses(
    userId: string | null,
    limit = 10
  ): Promise<PaymentStatusRecord[]> {
    const merged = new Map<string, PaymentStatusRecord>();

    if (userId) {
      const supabase = await createClient();
      const { data: rows } = await supabase
        .from("payments")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(limit);

      for (const row of rows ?? []) {
        const parsed = parseReasonDetail(row.payment_method_detail);
        merged.set(row.order_number, {
          orderNumber: row.order_number,
          userId: row.user_id,
          planId: row.plan_id as PlanId,
          billingCycle: row.billing_cycle as BillingCycle,
          status: row.status as PaymentStatus,
          totalAmountKrw: row.total_amount_krw,
          paymentMethod: row.payment_method as PaymentMethodType,
          paymentMethodDetail: row.payment_method_detail,
          reasonCode:
            row.status === "canceled" || row.status === "failed"
              ? parsed.reasonCode
              : null,
          reasonMessage:
            row.status === "canceled" || row.status === "failed"
              ? parsed.reasonMessage
              : null,
          updatedAtIso: row.approved_at ?? row.created_at,
        });
      }
    }

    for (const fallback of listPaymentStatusesFallback(userId, limit)) {
      if (!merged.has(fallback.orderNumber)) {
        merged.set(fallback.orderNumber, fallback);
      }
    }

    return Array.from(merged.values())
      .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso))
      .slice(0, limit);
  }

  async saveBillingKey(record: BillingKeyRecord): Promise<BillingKeyRecord> {
    saveBillingKeyFallback(record);

    const admin = createAdminClient();
    if (!admin) {
      return record;
    }

    const label = [record.cardCompany, record.cardNumber]
      .filter(Boolean)
      .join(" ");

    await admin.from("subscriptions").upsert(
      {
        user_id: record.userId,
        billing_cycle: record.billingCycle,
        billing_key: record.billingKey,
        customer_key: record.customerKey,
        billing_interval_days:
          record.billingIntervalDays || DEFAULT_BILLING_INTERVAL_DAYS,
        billing_key_issued_at: record.issuedAtIso,
        payment_method_type: "card",
        payment_method_label: label || "등록된 카드 (자동결제)",
        payment_method_last4: extractCardLast4(record.cardNumber),
      },
      { onConflict: "user_id" }
    );

    return record;
  }

  async getBillingKeyByUserId(userId: string): Promise<BillingKeyRecord | null> {
    const admin = createAdminClient();
    if (admin) {
      const { data: sub } = await admin
        .from("subscriptions")
        .select(
          "user_id, plan_id, billing_cycle, billing_key, customer_key, billing_interval_days, billing_key_issued_at, payment_method_label, payment_method_last4"
        )
        .eq("user_id", userId)
        .maybeSingle();

      if (sub?.billing_key) {
        return {
          userId: sub.user_id,
          customerKey: sub.customer_key ?? sub.user_id,
          billingKey: sub.billing_key,
          planId: (sub.plan_id as PlanId) ?? "pro",
          billingCycle: (sub.billing_cycle as BillingCycle) ?? "monthly",
          billingIntervalDays:
            sub.billing_interval_days ?? DEFAULT_BILLING_INTERVAL_DAYS,
          cardCompany: sub.payment_method_label,
          cardNumber: sub.payment_method_last4
            ? `****-****-****-${sub.payment_method_last4}`
            : null,
          issuedAtIso: sub.billing_key_issued_at ?? new Date().toISOString(),
        };
      }
    }

    return getBillingKeyFallback(userId);
  }

  async listDueBillingKeysForDate(
    referenceDate: Date = new Date()
  ): Promise<DueBillingKeyRecord[]> {
    const admin = createAdminClient();
    if (!admin) {
      return listDueBillingKeysFallback(referenceDate);
    }

    const bounds = getKstDateBounds(referenceDate);
    const { data: rows, error } = await admin
      .from("subscriptions")
      .select(
        "user_id, plan_id, billing_cycle, billing_key, customer_key, billing_interval_days, billing_key_issued_at, next_billing_at, payment_method_label, payment_method_last4, users(email, full_name)"
      )
      .eq("status", "active")
      .eq("cancel_at_period_end", false)
      .not("billing_key", "is", null)
      .gte("next_billing_at", bounds.startIso)
      .lte("next_billing_at", bounds.endIso)
      .order("next_billing_at", { ascending: true });

    if (error || !rows) {
      return [];
    }

    const results: DueBillingKeyRecord[] = [];
    for (const row of rows) {
      if (
        !row.billing_key ||
        !row.next_billing_at ||
        !isDueOnSameDayKst(row.next_billing_at, referenceDate)
      ) {
        continue;
      }
      const user = row.users as
        | { email: string | null; full_name: string | null }
        | null;
      results.push({
        userId: row.user_id,
        customerKey: row.customer_key ?? row.user_id,
        billingKey: row.billing_key,
        planId: (row.plan_id as PlanId) ?? "pro",
        billingCycle: (row.billing_cycle as BillingCycle) ?? "monthly",
        billingIntervalDays:
          row.billing_interval_days ?? DEFAULT_BILLING_INTERVAL_DAYS,
        cardCompany: row.payment_method_label,
        cardNumber: row.payment_method_last4
          ? `****-****-****-${row.payment_method_last4}`
          : null,
        issuedAtIso: row.billing_key_issued_at ?? new Date().toISOString(),
        nextBillingAtIso: row.next_billing_at,
        userEmail: user?.email ?? null,
        customerName: user?.full_name ?? null,
      });
    }

    return results;
  }

  async cancelSubscriptionAndDeleteBillingKey(
    userId: string,
    canceledAtIso: string
  ): Promise<CancelSubscriptionRecord | null> {
    const fallbackPrev = deleteBillingKeyFallback(userId);
    const admin = createAdminClient();

    if (!admin) {
      return {
        planId: fallbackPrev?.planId ?? "pro",
        nextBillingAtIso: fallbackPrev?.nextBillingAtIso ?? null,
        canceledAtIso,
      };
    }

    const { data: existing } = await admin
      .from("subscriptions")
      .select("plan_id, next_billing_at, current_period_end")
      .eq("user_id", userId)
      .maybeSingle();

    const { error } = await admin
      .from("subscriptions")
      .update({
        billing_key: null,
        billing_key_issued_at: null,
        payment_method_type: null,
        payment_method_label: null,
        payment_method_last4: null,
        cancel_at_period_end: true,
        canceled_at: new Date(canceledAtIso).toISOString(),
      })
      .eq("user_id", userId);

    if (error) {
      return null;
    }

    await admin.from("activity_logs").insert({
      user_id: userId,
      event_type: "billing",
      badge_label: "Billing",
      title: "구독 취소 예약 및 빌링키 삭제 완료",
      description:
        "자동결제 빌링키가 삭제되었으며, 다음 결제 예정일 전까지 현재 플랜 권한이 유지됩니다.",
    });

    return {
      planId: (existing?.plan_id as PlanId) ?? fallbackPrev?.planId ?? "pro",
      nextBillingAtIso:
        existing?.next_billing_at ??
        existing?.current_period_end ??
        fallbackPrev?.nextBillingAtIso ??
        null,
      canceledAtIso,
    };
  }
}
