import { describe, expect, it, vi } from "vitest";
import type { Plan } from "@/src/domain/entities/Plan";
import type { IPlanRepository } from "@/src/domain/repositories/IPlanRepository";
import { GetPlansUseCase } from "./GetPlansUseCase";

const MOCK_PLANS: Plan[] = [
  {
    id: "enterprise",
    name: "Enterprise",
    tagline: "엔터프라이즈 팀",
    badge: "조직 및 기업",
    monthlyPriceKrw: 29900,
    annualPriceKrw: 299000,
    maxNotes: null,
    storageLimitBytes: null,
    monthlyAiSummaryLimit: null,
    maxCollaborators: null,
    versionRetentionDays: 365,
    features: ["팀 실시간 협업 워크스페이스"],
    sortOrder: 3,
  },
  {
    id: "free",
    name: "Free",
    tagline: "개인 입문자용",
    badge: "개인용 기본",
    monthlyPriceKrw: 0,
    annualPriceKrw: 0,
    maxNotes: 50,
    storageLimitBytes: 1073741824,
    monthlyAiSummaryLimit: 0,
    maxCollaborators: 1,
    versionRetentionDays: 7,
    features: ["개인 기본 메모 기능"],
    sortOrder: 1,
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "전문가 추천",
    badge: "전문가 추천",
    monthlyPriceKrw: 9900,
    annualPriceKrw: 99000,
    maxNotes: null,
    storageLimitBytes: 107374182400,
    monthlyAiSummaryLimit: 150,
    maxCollaborators: 5,
    versionRetentionDays: 30,
    features: ["무제한 메모"],
    sortOrder: 2,
  },
];

describe("GetPlansUseCase", () => {
  it("returns active plans sorted by sortOrder ascending", async () => {
    const mockRepo: IPlanRepository = {
      getActivePlans: vi.fn().mockResolvedValue(MOCK_PLANS),
    };

    const useCase = new GetPlansUseCase(mockRepo);
    const result = await useCase.execute();

    expect(mockRepo.getActivePlans).toHaveBeenCalledTimes(1);
    expect(result.map((p) => p.id)).toEqual(["free", "pro", "enterprise"]);
  });
});
