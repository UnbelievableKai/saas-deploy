import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PaymentFailClient } from "./PaymentFailClient";

describe("PaymentFailClient", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("records canceled status when redirected with PAY_PROCESS_CANCELED", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ record: { status: "canceled" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(
      <PaymentFailClient
        billingCycle="monthly"
        code="PAY_PROCESS_CANCELED"
        message="사용자가 결제를 취소했습니다."
        orderId="CN-pro-monthly-123456"
        planId="pro"
      />
    );

    expect(screen.getByText("결제가 취소되었습니다")).toBeInTheDocument();
    expect(screen.getByText("사용자 취소")).toBeInTheDocument();
    expect(screen.getByText("PAY_PROCESS_CANCELED")).toBeInTheDocument();
    expect(
      screen.getByText("사용자가 결제를 취소했습니다.")
    ).toBeInTheDocument();
    expect(screen.getByText("CN-pro-monthly-123456")).toBeInTheDocument();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/payments/status",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"status":"canceled"'),
        })
      );
    });

    const retryLink = screen.getByRole("link", { name: /다시 결제 시도하기/ });
    expect(retryLink).toHaveAttribute("href", "/payment?plan=pro");
  });

  it("records failed status when redirected with a PG failure code", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ record: { status: "failed" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(
      <PaymentFailClient
        billingCycle="annual"
        code="REJECT_CARD_COMPANY"
        message="카드사 승인이 거절되었습니다."
        orderId="CN-pro-annual-654321"
        planId="pro"
      />
    );

    expect(screen.getByText("결제가 완료되지 않았습니다")).toBeInTheDocument();
    expect(screen.getByText("결제 실패")).toBeInTheDocument();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/payments/status",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"status":"failed"'),
        })
      );
    });
  });
});
