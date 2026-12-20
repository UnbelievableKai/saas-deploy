import "server-only";
import {
  isDueOnSameDayKst,
  type BillingKeyRecord,
  type DueBillingKeyRecord,
} from "@/src/domain/entities/Payment";

interface StoredBillingKeyEntry extends BillingKeyRecord {
  nextBillingAtIso?: string | null;
}

const globalForBillingKeys = globalThis as unknown as {
  __cnBillingKeyStore?: Map<string, StoredBillingKeyEntry>;
};

function getStore(): Map<string, StoredBillingKeyEntry> {
  if (!globalForBillingKeys.__cnBillingKeyStore) {
    globalForBillingKeys.__cnBillingKeyStore = new Map();
  }
  return globalForBillingKeys.__cnBillingKeyStore;
}

export function saveBillingKeyFallback(
  record: BillingKeyRecord,
  nextBillingAtIso?: string | null
): BillingKeyRecord {
  const existing = getStore().get(record.userId);
  getStore().set(record.userId, {
    ...record,
    nextBillingAtIso:
      nextBillingAtIso !== undefined
        ? nextBillingAtIso
        : existing?.nextBillingAtIso ?? null,
  });
  return record;
}

export function updateBillingScheduleFallback(
  userId: string,
  nextBillingAtIso: string
): void {
  const existing = getStore().get(userId);
  if (!existing) return;
  getStore().set(userId, {
    ...existing,
    nextBillingAtIso,
  });
}

export function getBillingKeyFallback(userId: string): BillingKeyRecord | null {
  return getStore().get(userId) ?? null;
}

export function deleteBillingKeyFallback(
  userId: string
): StoredBillingKeyEntry | null {
  const existing = getStore().get(userId) ?? null;
  getStore().delete(userId);
  return existing;
}

export function listDueBillingKeysFallback(
  referenceDate: Date = new Date()
): DueBillingKeyRecord[] {
  const due: DueBillingKeyRecord[] = [];
  for (const entry of getStore().values()) {
    if (
      entry.nextBillingAtIso &&
      isDueOnSameDayKst(entry.nextBillingAtIso, referenceDate)
    ) {
      due.push({
        ...entry,
        nextBillingAtIso: entry.nextBillingAtIso,
      });
    }
  }
  return due;
}
