import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Plan } from "@/src/domain/entities/Plan";
import { DemoModalButton } from "./DemoModalButton";
import { LandingFeatures } from "./LandingFeatures";
import { LandingHero } from "./LandingHero";
import { LandingPricing } from "./LandingPricing";

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    tagline: "스마트한 일상 메모",
    badge: "개인용 기본",
    monthlyPriceKrw: 0,
    annualPriceKrw: 0,
    maxNotes: 50,
    storageLimitBytes: 1073741824,
    monthlyAiSummaryLimit: 0,
    maxCollaborators: 1,
    versionRetentionDays: 7,
    features: ["개인 기본 메모 기능", "최대 50개 노트 생성"],
    sortOrder: 1,
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "AI 정제 기능과 무제한 메모",
    badge: "전문가 추천",
    monthlyPriceKrw: 9900,
    annualPriceKrw: 99000,
    maxNotes: null,
    storageLimitBytes: 107374182400,
    monthlyAiSummaryLimit: 150,
    maxCollaborators: 5,
    versionRetentionDays: 30,
    features: ["무제한 메모 및 프로젝트 생성", "100GB 클라우드 드라이브"],
    sortOrder: 2,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    tagline: "기업용 보안",
    badge: "조직 및 기업",
    monthlyPriceKrw: 29900,
    annualPriceKrw: 299000,
    maxNotes: null,
    storageLimitBytes: null,
    monthlyAiSummaryLimit: null,
    maxCollaborators: null,
    versionRetentionDays: 365,
    features: ["SAML SSO 및 감사 로그"],
    sortOrder: 3,
  },
];

describe("Landing page interactive & pricing components", () => {
  it("renders all 3 pricing tiers from Supabase plans data", () => {
    render(<LandingPricing plans={PLANS} />);

    expect(screen.getByText("Free")).toBeInTheDocument();
    expect(screen.getByText("Pro")).toBeInTheDocument();
    expect(screen.getByText("Enterprise")).toBeInTheDocument();
    expect(screen.getByText("₩9,900")).toBeInTheDocument();
    expect(screen.getByText("인기 / BEST")).toBeInTheDocument();
  });

  it("opens and closes the 1-minute demo modal", async () => {
    const user = userEvent.setup();
    render(<DemoModalButton />);

    expect(
      screen.queryByText("CloudNote 빠른 1분 가이드")
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /1분 둘러보기 데모/ }));
    expect(screen.getByText("CloudNote 빠른 1분 가이드")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "닫기" }));
    expect(
      screen.queryByText("CloudNote 빠른 1분 가이드")
    ).not.toBeInTheDocument();
  });

  it("renders LandingHero and LandingFeatures", () => {
    render(
      <>
        <LandingHero />
        <LandingFeatures />
      </>
    );

    expect(screen.getByText(/당신의 아이디어를/)).toBeInTheDocument();
    expect(screen.getByText("실시간 AI 자동 정리")).toBeInTheDocument();
  });
});
