import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PaymentReceipt } from "@/src/domain/entities/PaymentReceipt";
import { PaymentDoneClient } from "./PaymentDoneClient";

const RECEIPT: PaymentReceipt = {
  orderNumber: "CN-20251031-89412",
  planName: "CloudNote Pro",
  billingCycleLabel: "월간 갱신",
  totalAmountKrw: 9900,
  paymentMethodDetail: "카카오페이 (머니)",
  approvedAtLabel: "2025년 10월 31일 15:42:19",
  nextBillingDateLabel: "2025년 11월 30일",
  userEmail: "user@domain.com",
};

describe("PaymentDoneClient", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders receipt details and supports copying order number and downloading receipt", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");

    render(<PaymentDoneClient receipt={RECEIPT} />);

    expect(screen.getByText("결제가 완료되었습니다!")).toBeInTheDocument();
    expect(screen.getByText("CN-20251031-89412")).toBeInTheDocument();
    expect(screen.getByText("카카오페이 (머니)")).toBeInTheDocument();

    await user.click(screen.getByTitle("주문번호 복사"));
    expect(writeText).toHaveBeenCalledWith("CN-20251031-89412");

    await user.click(
      screen.getByRole("button", { name: /영수증 다운로드 \(PDF\)/ })
    );
    expect(screen.getByText("생성 중...")).toBeInTheDocument();
  });

  it("confirms TossPayments callback params via /api/payments/confirm and displays confirmed receipt", async () => {
    const confirmedReceipt: PaymentReceipt = {
      ...RECEIPT,
      orderNumber: "CN-pro-monthly-999999",
      paymentMethodDetail: "토스페이",
    };

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ receipt: confirmedReceipt }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(
      <PaymentDoneClient
        confirmParams={{
          paymentKey: "tgen_test_key",
          orderId: "CN-pro-monthly-999999",
          amount: 9900,
          planId: "pro",
          billingCycle: "monthly",
        }}
        receipt={RECEIPT}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("CN-pro-monthly-999999")).toBeInTheDocument();
      expect(screen.getByText("토스페이")).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/payments/confirm",
      expect.objectContaining({
        method: "POST",
      })
    );
  });

  it("displays an error view when payment confirmation fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          code: "REJECT_CARD_COMPANY",
          message: "카드사 승인이 거절되었습니다.",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )
    );

    render(
      <PaymentDoneClient
        confirmParams={{
          paymentKey: "tgen_test_key",
          orderId: "CN-pro-monthly-999999",
          amount: 9900,
          planId: "pro",
          billingCycle: "monthly",
        }}
        receipt={RECEIPT}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("결제 승인에 실패했습니다")).toBeInTheDocument();
      expect(
        screen.getByText("카드사 승인이 거절되었습니다.")
      ).toBeInTheDocument();
    });
  });

  it("issues billingKey and executes initial 30-day recurring charge atomically via /api/payments/billing/issue", async () => {
    const chargedReceipt: PaymentReceipt = {
      ...RECEIPT,
      orderNumber: "CN-pro-monthly-bill01",
      paymentMethodDetail: "신용/체크카드 (4330-****-****-1234)",
      nextBillingDateLabel: "2027년 1월 11일",
    };

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          billing: {
            customerKey: "user-1",
            planId: "pro",
            billingCycle: "monthly",
            billingIntervalDays: 30,
          },
          receipt: chargedReceipt,
          billingIntervalDays: 30,
          nextBillingAtIso: "2027-01-11T00:00:00.000Z",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    render(
      <PaymentDoneClient
        billingParams={{
          authKey: "auth_key_xyz",
          customerKey: "user-1",
          planId: "pro",
          billingCycle: "monthly",
          orderId: "CN-pro-monthly-bill01",
        }}
        receipt={RECEIPT}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("CN-pro-monthly-bill01")).toBeInTheDocument();
      expect(screen.getByText("2027년 1월 11일")).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/payments/billing/issue",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"chargeImmediately":true'),
      })
    );
  });
});
