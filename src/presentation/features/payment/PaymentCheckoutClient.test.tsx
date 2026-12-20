import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Plan } from "@/src/domain/entities/Plan";
import { PaymentCheckoutClient } from "./PaymentCheckoutClient";

const mockRequestBillingAuth = vi.fn().mockResolvedValue(undefined);
const mockPayment = vi.fn(() => ({
  requestBillingAuth: mockRequestBillingAuth,
  destroy: vi.fn(),
}));
const mockLoadTossPayments = vi.fn().mockResolvedValue({
  payment: mockPayment,
});

vi.mock("@tosspayments/tosspayments-sdk", () => ({
  loadTossPayments: (...args: unknown[]) => mockLoadTossPayments(...args),
}));

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    tagline: "개인용",
    badge: "Starter",
    monthlyPriceKrw: 0,
    annualPriceKrw: 0,
    maxNotes: 50,
    storageLimitBytes: 1073741824,
    monthlyAiSummaryLimit: 0,
    maxCollaborators: 1,
    versionRetentionDays: 7,
    features: ["기본 메모 최대 50개 생성"],
    sortOrder: 1,
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "AI와 심층 지식 그래프",
    badge: "인기",
    monthlyPriceKrw: 9900,
    annualPriceKrw: 99000,
    maxNotes: null,
    storageLimitBytes: 107374182400,
    monthlyAiSummaryLimit: 150,
    maxCollaborators: 5,
    versionRetentionDays: 30,
    features: ["무제한 메모 및 프로젝트 생성"],
    sortOrder: 2,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    tagline: "엔터프라이즈 보안",
    badge: "Scale",
    monthlyPriceKrw: 29900,
    annualPriceKrw: 299000,
    maxNotes: null,
    storageLimitBytes: null,
    monthlyAiSummaryLimit: null,
    maxCollaborators: null,
    versionRetentionDays: 365,
    features: ["SSO/SAML 통합"],
    sortOrder: 3,
  },
];

describe("PaymentCheckoutClient (Billing Auth Flow)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
      const parsed = init?.body ? JSON.parse(String(init.body)) : {};
      if (String(url).includes("/api/payments/billing/charge")) {
        return new Response(
          JSON.stringify({
            receipt: {
              orderNumber: "CN-pro-monthly-charged",
              planName: "CloudNote Pro",
              billingCycleLabel: "월간 갱신",
              totalAmountKrw: 9900,
              paymentMethodDetail: "신용/체크카드 (4330-****-****-1234)",
              approvedAtLabel: "2026년 12월 12일 10:00:00",
              nextBillingDateLabel: "2027년 1월 11일",
              userEmail: "user@cloudnote.io",
            },
            billingIntervalDays: 30,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          record: {
            orderNumber: parsed.orderId ?? "CN-pro-monthly-test",
            userId: "user-uuid-123",
            planId: parsed.planId ?? "pro",
            billingCycle: parsed.billingCycle ?? "monthly",
            status: parsed.status ?? "pending",
            totalAmountKrw: parsed.amount ?? 9900,
            reasonCode: parsed.reasonCode ?? null,
            reasonMessage: parsed.reasonMessage ?? null,
            updatedAtIso: "2026-12-12T08:00:00.000Z",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("initializes TossPayments payment SDK, records pending status, and calls requestBillingAuth", async () => {
    const user = userEvent.setup();
    render(
      <PaymentCheckoutClient
        customerEmail="user@cloudnote.io"
        customerKey="user-uuid-123"
        customerName="홍길동"
        initialPlanId="pro"
        plans={PLANS}
      />
    );

    expect(screen.getByText("9,000원")).toBeInTheDocument();
    expect(screen.getByText("900원")).toBeInTheDocument();

    await waitFor(() => {
      expect(mockLoadTossPayments).toHaveBeenCalledTimes(1);
      expect(mockPayment).toHaveBeenCalledWith({
        customerKey: "user-uuid-123",
      });
    });

    // Switch to annual
    await user.click(screen.getByRole("tab", { name: /연간 결제/ }));
    expect(screen.getByText("90,000원")).toBeInTheDocument();

    // Click billing registration button -> records pending and calls requestBillingAuth
    await user.click(
      screen.getByRole("button", { name: /99,000원 카드 등록 및 정기결제/ })
    );
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "/api/payments/status",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"status":"pending"'),
        })
      );
      expect(mockRequestBillingAuth).toHaveBeenCalledWith(
        expect.objectContaining({
          method: "CARD",
          successUrl: expect.stringContaining(
            "/payment/done?plan=pro&cycle=annual"
          ),
          failUrl: expect.stringContaining(
            "/payment/fail?plan=pro&cycle=annual"
          ),
          customerEmail: "user@cloudnote.io",
          customerName: "홍길동",
        })
      );
    });
  });

  it("blocks billing auth when terms unchecked and records canceled/failed statuses on errors", async () => {
    const user = userEvent.setup();
    mockRequestBillingAuth
      .mockRejectedValueOnce(
        Object.assign(new Error("사용자가 카드 등록을 취소했습니다."), {
          code: "USER_CANCEL",
        })
      )
      .mockRejectedValueOnce(
        Object.assign(new Error("카드 등록에 실패했습니다."), {
          code: "INVALID_CARD_NUMBER",
        })
      );

    render(
      <PaymentCheckoutClient
        customerKey="user-uuid-123"
        initialPlanId="pro"
        plans={PLANS}
      />
    );

    await waitFor(() => {
      expect(mockPayment).toHaveBeenCalled();
    });

    // Select Enterprise & uncheck terms
    await user.click(screen.getByRole("button", { name: "선택하기" }));
    await user.click(screen.getByRole("checkbox"));
    await user.click(
      screen.getByRole("button", { name: /29,900원 카드 등록 및 정기결제/ })
    );
    expect(
      screen.getByText("정기 결제 및 이용약관에 동의해주세요.")
    ).toBeInTheDocument();
    expect(mockRequestBillingAuth).not.toHaveBeenCalled();

    // Re-check terms -> USER_CANCEL records status: "canceled"
    await user.click(screen.getByRole("checkbox"));
    await user.click(
      screen.getByRole("button", { name: /29,900원 카드 등록 및 정기결제/ })
    );
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "/api/payments/status",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"status":"canceled"'),
        })
      );
      expect(screen.getByText("사용자 취소")).toBeInTheDocument();
    });

    // Non-cancel error -> records status: "failed"
    await user.click(
      screen.getByRole("button", { name: /29,900원 카드 등록 및 정기결제/ })
    );
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "/api/payments/status",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"status":"failed"'),
        })
      );
      expect(screen.getByText("결제 실패")).toBeInTheDocument();
    });
  });

  it("allows immediate recurring charge via /api/payments/billing/charge when billing key is already registered", async () => {
    const user = userEvent.setup();
    render(
      <PaymentCheckoutClient
        customerKey="user-uuid-123"
        hasBillingKey
        initialPlanId="pro"
        plans={PLANS}
        registeredCardLabel="현대 (4330-****-****-1234)"
      />
    );

    await user.click(
      screen.getByRole("button", { name: /등록된 카드로 지금 정기결제 실행/ })
    );

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "/api/payments/billing/charge",
        expect.objectContaining({ method: "POST" })
      );
      expect(
        screen.getByText(/정기 결제가 완료되었습니다/)
      ).toBeInTheDocument();
    });
  });
});
