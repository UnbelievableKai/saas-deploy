import "server-only";
import {
  formatRelativeTimeKo,
  type ActivityLogItem,
  type DashboardData,
  type WorkspaceMemberItem,
} from "@/src/domain/entities/Dashboard";
import type { BillingCycle, PlanId } from "@/src/domain/entities/Plan";
import type { IDashboardRepository } from "@/src/domain/repositories/IDashboardRepository";
import { createClient } from "@/src/infrastructure/supabase/server";

const PREVIEW_DASHBOARD_DATA: DashboardData = {
  isAuthenticated: false,
  user: {
    id: "preview-user",
    fullName: "홍길동",
    email: "hong@cloudnote.io",
    avatarUrl: null,
  },
  workspaceRegion: "KR-SEOUL-01",
  subscription: {
    planId: "pro",
    planName: "Pro 플랜",
    billingCycle: "annual",
    status: "active",
    monthlyPriceKrw: 9900,
    annualPriceKrw: 99000,
    nextBillingAt: new Date(
      Date.now() + 23 * 24 * 60 * 60 * 1000
    ).toISOString(),
    paymentMethodLabel: "현대카드",
    paymentMethodLast4: "4029",
  },
  usage: {
    noteCount: 248,
    maxNotes: null,
    monthlyNewNotes: 32,
    storageUsedBytes: 36721967104,
    storageLimitBytes: 107374182400,
    aiSummaryUsed: 84,
    aiSummaryLimit: 150,
    aiSummaryResetDateLabel: "매월 1일",
  },
  activities: [
    {
      id: "preview-1",
      eventType: "ai_summary",
      badgeLabel: "AI Auto",
      title: '"2025년 Q4 신제품 기획안" 노트 AI 요약 완료',
      description: "핵심 추진 목표 4가지 및 단계별 로드맵 3페이지 추출 완료",
      relativeTime: "10분 전",
    },
    {
      id: "preview-2",
      eventType: "share",
      badgeLabel: "팀 공유",
      title: '"주간 스프린트 회의록" 공유 링크 생성',
      description: "권한: '댓글 및 열람 가능'으로 외부 파트너 열람 활성화",
      relativeTime: "2시간 전",
    },
    {
      id: "preview-3",
      eventType: "tag",
      badgeLabel: null,
      title: '"디자인 시스템 레퍼런스" 태그 \'#UI/UX\' 추가',
      description: "지식 그래프 분류 카테고리 자동 재정렬 반영",
      relativeTime: "어제 16:30",
    },
    {
      id: "preview-4",
      eventType: "billing",
      badgeLabel: "Billing",
      title: '"Pro 플랜 정기 결제 완료"',
      description:
        "현대카드(•••• 4029) 승인 완료 - 영수증이 이메일로 전송되었습니다.",
      relativeTime: "3일 전",
    },
    {
      id: "preview-5",
      eventType: "security",
      badgeLabel: "보안",
      title: '"개인 회고록" 노트 암호 잠금 설정',
      description: "종단간 암호화(E2EE) 적용 및 생체 인증 잠금 활성화",
      relativeTime: "5일 전",
    },
  ],
  members: [
    {
      id: "m1",
      fullName: "홍길동 (나)",
      title: "소유자 (Owner)",
      roleLabel: "관리자",
      avatarUrl: null,
      isOwner: true,
    },
    {
      id: "m2",
      fullName: "김민수",
      title: "디자인 리드",
      roleLabel: "편집자",
      avatarUrl:
        "https://lh3.googleusercontent.com/aida/ALJJyrC8aUCijqXUW0gAvrLZMMBM1XBmXQhP8178rBJhIvJqVknO6afFF2DLsn3euOlbyXiccNrpEg3bX5X45Gw6AzzgUrULqSLvihoovmbV-wot482snrIei1DzUNGmWgcCfoh2xyXbb5OcGxAcRWhGiTtwWozInXps3zOTOVD_2VWNKYQi6CDsv1-xCJrp-RER3sTKDh6U0CgX6pnrroSnVvuQ-iqlOHBmnd8Moh1YuxKtFZiAAg",
      isOwner: false,
    },
    {
      id: "m3",
      fullName: "이서연",
      title: "프로덕트 매니저",
      roleLabel: "편집자",
      avatarUrl:
        "https://lh3.googleusercontent.com/aida/ALJJyrCMNLyAAkWMPxqo0xhie-hUtISqvTj-Znom_vYGlXh2sUwaSXJH1JpzWziaFIe8-fgnn_5CZ77FtJi4s9qhVVjBq6Vp22XR-h4taTjFW8na4zCi2eEXFpebPoms9AGJ0UhpLn13IXSVHf8zHgJwAsjd9_6abVT3GQdACWkzPC5xkiWTfk3IUr6sFJW2qQIzcsSTLeyyPtJnJurfsT7iFXxeo0UTlllYd4QETWpdqlzvV1FhjA",
      isOwner: false,
    },
  ],
};

function mapRoleLabel(role: string): string {
  if (role === "owner" || role === "admin") return "관리자";
  if (role === "editor") return "편집자";
  return "열람자";
}

export class SupabaseDashboardRepository implements IDashboardRepository {
  async getDashboardData(): Promise<DashboardData> {
    const supabase = await createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      return PREVIEW_DASHBOARD_DATA;
    }

    const [profileRes, subRes, workspaceRes, notesCountRes, activitiesRes] =
      await Promise.all([
        supabase.from("users").select("*").eq("id", authUser.id).maybeSingle(),
        supabase
          .from("subscriptions")
          .select("*, plans(*)")
          .eq("user_id", authUser.id)
          .maybeSingle(),
        supabase
          .from("workspaces")
          .select("id, region")
          .eq("owner_id", authUser.id)
          .limit(1)
          .maybeSingle(),
        supabase
          .from("notes")
          .select("id", { count: "exact", head: true })
          .eq("author_id", authUser.id)
          .is("deleted_at", null),
        supabase
          .from("activity_logs")
          .select("*")
          .eq("user_id", authUser.id)
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

    const profile = profileRes.data;
    const subscription = subRes.data;
    const plan = subscription?.plans as {
      id: string;
      name: string;
      monthly_price_krw: number;
      annual_price_krw: number;
      max_notes: number | null;
      storage_limit_bytes: number | null;
      monthly_ai_summary_limit: number | null;
    } | null;

    let members: WorkspaceMemberItem[] = [
      {
        id: authUser.id,
        fullName: `${profile?.full_name ?? authUser.email?.split("@")[0] ?? "사용자"} (나)`,
        title: profile?.job_title ?? "소유자 (Owner)",
        roleLabel: "관리자",
        avatarUrl: profile?.avatar_url ?? null,
        isOwner: true,
      },
    ];

    if (workspaceRes.data?.id) {
      const { data: memberRows } = await supabase
        .from("workspace_members")
        .select("id, role, title, user_id, users!workspace_members_user_id_fkey(full_name, avatar_url, job_title)")
        .eq("workspace_id", workspaceRes.data.id)
        .limit(5);

      if (memberRows && memberRows.length > 0) {
        members = memberRows.map((row) => {
          const u = row.users as {
            full_name: string | null;
            avatar_url: string | null;
            job_title: string | null;
          } | null;
          const isMe = row.user_id === authUser.id;
          return {
            id: row.id,
            fullName: `${u?.full_name ?? "팀원"}${isMe ? " (나)" : ""}`,
            title: row.title ?? u?.job_title ?? "워크스페이스 멤버",
            roleLabel: mapRoleLabel(row.role),
            avatarUrl: u?.avatar_url ?? null,
            isOwner: row.role === "owner",
          };
        });
      }
    }

    const activities: ActivityLogItem[] = (activitiesRes.data ?? []).map(
      (row) => ({
        id: row.id,
        eventType: row.event_type as ActivityLogItem["eventType"],
        badgeLabel: row.badge_label,
        title: row.title,
        description: row.description,
        relativeTime: formatRelativeTimeKo(row.created_at),
      })
    );

    const resetDate = subscription?.ai_summary_reset_at
      ? new Date(subscription.ai_summary_reset_at)
      : null;
    const resetLabel = resetDate
      ? `${resetDate.getMonth() + 1}월 ${resetDate.getDate()}일`
      : "매월 1일";

    return {
      isAuthenticated: true,
      user: {
        id: authUser.id,
        fullName:
          profile?.full_name ??
          authUser.email?.split("@")[0] ??
          "CloudNote 사용자",
        email: profile?.email ?? authUser.email ?? "",
        avatarUrl: profile?.avatar_url ?? null,
      },
      workspaceRegion: workspaceRes.data?.region ?? "KR-SEOUL-01",
      subscription: {
        planId: (subscription?.plan_id as PlanId) ?? "free",
        planName: `${plan?.name ?? "Free"} 플랜`,
        billingCycle:
          (subscription?.billing_cycle as BillingCycle) ?? "monthly",
        status:
          (subscription?.status as DashboardData["subscription"]["status"]) ??
          "active",
        monthlyPriceKrw: plan?.monthly_price_krw ?? 0,
        annualPriceKrw: plan?.annual_price_krw ?? 0,
        nextBillingAt: subscription?.next_billing_at ?? null,
        paymentMethodLabel: subscription?.payment_method_label ?? null,
        paymentMethodLast4: subscription?.payment_method_last4 ?? null,
        cancelAtPeriodEnd: subscription?.cancel_at_period_end ?? false,
        canceledAt: subscription?.canceled_at ?? null,
      },
      usage: {
        noteCount: notesCountRes.count ?? 0,
        maxNotes: plan?.max_notes ?? 50,
        monthlyNewNotes: notesCountRes.count ?? 0,
        storageUsedBytes: profile?.storage_used_bytes ?? 0,
        storageLimitBytes: plan?.storage_limit_bytes ?? 1073741824,
        aiSummaryUsed: subscription?.ai_summary_used_count ?? 0,
        aiSummaryLimit: plan?.monthly_ai_summary_limit ?? 0,
        aiSummaryResetDateLabel: resetLabel,
      },
      activities,
      members,
    };
  }
}
