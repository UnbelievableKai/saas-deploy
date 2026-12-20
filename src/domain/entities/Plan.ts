export type PlanId = "free" | "pro" | "enterprise";
export type BillingCycle = "monthly" | "annual";

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  badge: string | null;
  monthlyPriceKrw: number;
  annualPriceKrw: number;
  maxNotes: number | null;
  storageLimitBytes: number | null;
  monthlyAiSummaryLimit: number | null;
  maxCollaborators: number | null;
  versionRetentionDays: number;
  features: string[];
  sortOrder: number;
}

export interface OrderTotals {
  subtotalKrw: number;
  vatKrw: number;
  totalKrw: number;
}

export function formatKrwCurrency(amount: number): string {
  return `₩${amount.toLocaleString("ko-KR")}`;
}

export function formatKrwWon(amount: number): string {
  return `${amount.toLocaleString("ko-KR")}원`;
}

export function calculateOrderTotals(totalKrw: number): OrderTotals {
  if (totalKrw <= 0) {
    return { subtotalKrw: 0, vatKrw: 0, totalKrw: 0 };
  }
  const subtotalKrw = Math.round(totalKrw / 1.1);
  const vatKrw = totalKrw - subtotalKrw;
  return { subtotalKrw, vatKrw, totalKrw };
}
