import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DashboardData } from "@/src/domain/entities/Dashboard";
import { DashboardView } from "./DashboardView";

const mockRefresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
}));

const SAMPLE_DATA: DashboardData = {
  isAuthenticated: true,
  user: {
    id: "u1",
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
    nextBillingAt: "2027-11-24T00:00:00Z",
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
    aiSummaryResetDateLabel: "11월 1일",
  },
  activities: [
    {
      id: "a1",
      eventType: "ai_summary",
      badgeLabel: "AI Auto",
      title: '"2025년 Q4 신제품 기획안" 노트 AI 요약 완료',
      description: "핵심 추진 목표 4가지 추출 완료",
      relativeTime: "10분 전",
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
  ],
};

describe("DashboardView", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    mockRefresh.mockReset();
  });

  it("renders user greeting, subscription card, usage metrics, timeline, and team list", () => {
    render(<DashboardView data={SAMPLE_DATA} />);

    expect(screen.getByText(/안녕하세요, 홍길동님!/)).toBeInTheDocument();
    expect(screen.getByText("Pro 플랜")).toBeInTheDocument();
    expect(screen.getByText("248")).toBeInTheDocument();
    expect(screen.getByText("84")).toBeInTheDocument();
    expect(
      screen.getByText('"2025년 Q4 신제품 기획안" 노트 AI 요약 완료')
    ).toBeInTheDocument();
    expect(screen.getByText("홍길동 (나)")).toBeInTheDocument();
  });

  it("renders unauthenticated preview banner, empty activities, and all badge types", () => {
    render(
      <DashboardView
        data={{
          ...SAMPLE_DATA,
          isAuthenticated: false,
          subscription: {
            ...SAMPLE_DATA.subscription,
            billingCycle: "monthly",
            nextBillingAt: null,
            paymentMethodLabel: null,
            paymentMethodLast4: null,
          },
          usage: {
            ...SAMPLE_DATA.usage,
            maxNotes: 50,
            storageLimitBytes: null,
            aiSummaryLimit: null,
          },
          activities: [
            {
              id: "a2",
              eventType: "share",
              badgeLabel: "팀 공유",
              title: "공유 이벤트",
              description: null,
              relativeTime: "1시간 전",
            },
            {
              id: "a3",
              eventType: "billing",
              badgeLabel: "Billing",
              title: "결제 이벤트",
              description: null,
              relativeTime: "2일 전",
            },
            {
              id: "a4",
              eventType: "security",
              badgeLabel: "보안",
              title: "보안 이벤트",
              description: null,
              relativeTime: "3일 전",
            },
            {
              id: "a5",
              eventType: "tag",
              badgeLabel: "태그",
              title: "태그 이벤트",
              description: null,
              relativeTime: "4일 전",
            },
          ],
          members: [
            {
              id: "m2",
              fullName: "김민수",
              title: "디자인 리드",
              roleLabel: "편집자",
              avatarUrl: "https://example.com/avatar.png",
              isOwner: false,
            },
          ],
        }}
      />
    );

    expect(screen.getByText(/비로그인 미리보기 데이터/)).toBeInTheDocument();
    expect(screen.getByText("공유 이벤트")).toBeInTheDocument();
    expect(screen.getByText("결제 이벤트")).toBeInTheDocument();
    expect(screen.getByText("보안 이벤트")).toBeInTheDocument();
    expect(screen.getByText("태그 이벤트")).toBeInTheDocument();
  });

  it("opens confirmation dialog on '구독 취소' click, cancels subscription & deletes billing key, and shows access retained until next billing date", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          billingKeyDeleted: true,
          nextBillingAtIso: "2027-11-24T00:00:00+09:00",
          canceledAtIso: "2026-12-20T12:15:00.000Z",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<DashboardView data={SAMPLE_DATA} />);

    // Click '구독 취소' button -> opens confirmation dialog
    await user.click(screen.getByRole("button", { name: "구독 취소" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(
      within(dialog).getByText(/정말로 구독을 취소하시겠습니까/)
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/빌링키가 즉시 삭제/)
    ).toBeInTheDocument();

    // Confirm cancellation
    await user.click(screen.getByRole("button", { name: "구독 취소 확정" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/payments/billing/cancel",
        expect.objectContaining({ method: "POST" })
      );
      expect(screen.getByText("해지 예정")).toBeInTheDocument();
      expect(screen.getByText("미등록")).toBeInTheDocument();
    });
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });
});
