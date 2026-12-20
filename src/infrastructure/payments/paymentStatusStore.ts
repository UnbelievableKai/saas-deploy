import "server-only";
import type { PaymentStatusRecord } from "@/src/domain/entities/Payment";

const globalForPaymentStatus = globalThis as unknown as {
  __cnPaymentStatusStore?: Map<string, PaymentStatusRecord>;
};

function getStore(): Map<string, PaymentStatusRecord> {
  if (!globalForPaymentStatus.__cnPaymentStatusStore) {
    globalForPaymentStatus.__cnPaymentStatusStore = new Map();
  }
  return globalForPaymentStatus.__cnPaymentStatusStore;
}

export function savePaymentStatusFallback(
  record: PaymentStatusRecord
): PaymentStatusRecord {
  const store = getStore();
  store.set(record.orderNumber, record);
  return record;
}

export function getPaymentStatusFallback(
  orderNumber: string
): PaymentStatusRecord | null {
  return getStore().get(orderNumber) ?? null;
}

export function listPaymentStatusesFallback(
  userId: string | null,
  limit = 10
): PaymentStatusRecord[] {
  const all = Array.from(getStore().values());
  const filtered = userId
    ? all.filter((item) => item.userId === userId || item.userId === null)
    : all.filter((item) => item.userId === null);

  return filtered
    .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso))
    .slice(0, limit);
}
