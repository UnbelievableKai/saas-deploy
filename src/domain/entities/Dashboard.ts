import type { BillingCycle, PlanId } from "./Plan";

export interface DashboardUser {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
}

export interface DashboardSubscription {
  planId: PlanId;
  planName: string;
  billingCycle: BillingCycle;
  status: "active" | "trialing" | "past_due" | "canceled" | "expired";
  monthlyPriceKrw: number;
  annualPriceKrw: number;
  nextBillingAt: string | null;
  paymentMethodLabel: string | null;
  paymentMethodLast4: string | null;
  cancelAtPeriodEnd?: boolean;
  canceledAt?: string | null;
}

export interface DashboardUsage {
  noteCount: number;
  maxNotes: number | null;
  monthlyNewNotes: number;
  storageUsedBytes: number;
  storageLimitBytes: number | null;
  aiSummaryUsed: number;
  aiSummaryLimit: number | null;
  aiSummaryResetDateLabel: string;
}

export interface ActivityLogItem {
  id: string;
  eventType:
    | "ai_summary"
    | "share"
    | "tag"
    | "billing"
    | "security"
    | "note"
    | "team";
  badgeLabel: string | null;
  title: string;
  description: string | null;
  relativeTime: string;
}

export interface WorkspaceMemberItem {
  id: string;
  fullName: string;
  title: string;
  roleLabel: string;
  avatarUrl: string | null;
  isOwner: boolean;
}

export interface DashboardData {
  isAuthenticated: boolean;
  user: DashboardUser;
  workspaceRegion: string;
  subscription: DashboardSubscription;
  usage: DashboardUsage;
  activities: ActivityLogItem[];
  members: WorkspaceMemberItem[];
}

const BYTES_PER_GB = 1024 * 1024 * 1024;

export function formatBytesToGb(bytes: number): string {
  if (bytes <= 0) return "0.0";
  return (bytes / BYTES_PER_GB).toFixed(1);
}

export function calculatePercentage(used: number, limit: number | null): number {
  if (!limit || limit <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((used / limit) * 100)));
}

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toKstDayStartMs(date: Date): number {
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  return Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate());
}

export function calculateDaysRemaining(
  isoDate: string | null,
  now: Date = new Date()
): number | null {
  if (!isoDate) return null;
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime())) return null;
  const diffDays = Math.round(
    (toKstDayStartMs(target) - toKstDayStartMs(now)) / MS_PER_DAY
  );
  return Math.max(0, diffDays);
}

export function formatKoreanDate(isoDate: string | null): string {
  if (!isoDate) return "-";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "-";
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  return `${kst.getUTCFullYear()}년 ${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일`;
}

export function formatRelativeTimeKo(isoDate: string): string {
  const date = new Date(isoDate);
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "방금 전";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}분 전`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}시간 전`;
  return `${Math.floor(diffSec / 86400)}일 전`;
}
