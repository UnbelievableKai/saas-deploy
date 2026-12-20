import { describe, expect, it, vi } from "vitest";
import type { DashboardData } from "@/src/domain/entities/Dashboard";
import type { IDashboardRepository } from "@/src/domain/repositories/IDashboardRepository";
import { GetDashboardDataUseCase } from "./GetDashboardDataUseCase";

const MOCK_DASHBOARD: DashboardData = {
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
    nextBillingAt: "2025-11-24T00:00:00Z",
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
  activities: [],
  members: [],
};

describe("GetDashboardDataUseCase", () => {
  it("delegates to repository and returns dashboard data", async () => {
    const repo: IDashboardRepository = {
      getDashboardData: vi.fn().mockResolvedValue(MOCK_DASHBOARD),
    };

    const useCase = new GetDashboardDataUseCase(repo);
    const data = await useCase.execute();

    expect(repo.getDashboardData).toHaveBeenCalledTimes(1);
    expect(data.user.fullName).toBe("홍길동");
    expect(data.subscription.planId).toBe("pro");
  });
});
