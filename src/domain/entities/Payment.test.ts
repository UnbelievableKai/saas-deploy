import { describe, expect, it } from "vitest";
import {
  buildTossOrderId,
  buildTossOrderName,
  calculateNextBillingDate,
  calculateNextBillingDateByDays,
  canTransitionPaymentStatus,
  classifyTossErrorStatus,
  DEFAULT_BILLING_INTERVAL_DAYS,
  formatKoreanDateTimeKst,
  formatNextBillingDateKstIso,
  formatPaymentStatusLabel,
  getKstDateBounds,
  getKstDateKey,
  isDueOnSameDayKst,
  mapTossConfirmResponseToReceipt,
  mapTossMethodToPaymentMethod,
  validateBillingIssueInput,
  validatePaymentConfirmInput,
  verifyPaymentAmount,
} from "./Payment";

describe("Payment domain entity helpers", () => {
  it("builds a TossPayments-compliant orderId (6-64 chars, allowed chars)", () => {
    const orderId = buildTossOrderId("pro", "monthly", "abc12345");
    expect(orderId).toBe("CN-pro-monthly-abc12345");
    expect(orderId).toMatch(/^[A-Za-z0-9_-]{6,64}$/);

    const generated = buildTossOrderId("enterprise", "annual");
    expect(generated).toMatch(/^CN-enterprise-annual-[A-Za-z0-9_-]+$/);
    expect(generated.length).toBeGreaterThanOrEqual(6);
    expect(generated.length).toBeLessThanOrEqual(64);
  });

  it("builds descriptive order names for monthly and annual plans", () => {
    expect(buildTossOrderName("Pro", "monthly")).toBe(
      "CloudNote Pro 플랜 (월간 구독)"
    );
    expect(buildTossOrderName("Enterprise", "annual")).toBe(
      "CloudNote Enterprise 플랜 (연간 구독)"
    );
  });

  it("validates payment confirm input", () => {
    const valid = validatePaymentConfirmInput({
      paymentKey: "tgen_20261206_abc123",
      orderId: "CN-pro-monthly-123456",
      amount: "9900",
    });
    expect(valid).toEqual({
      valid: true,
      data: {
        paymentKey: "tgen_20261206_abc123",
        orderId: "CN-pro-monthly-123456",
        amount: 9900,
      },
    });

    expect(
      validatePaymentConfirmInput({
        paymentKey: "",
        orderId: "CN-pro-monthly-123456",
        amount: 9900,
      }).valid
    ).toBe(false);

    expect(
      validatePaymentConfirmInput({
        paymentKey: "pk_123",
        orderId: "bad",
        amount: 9900,
      }).valid
    ).toBe(false);

    expect(
      validatePaymentConfirmInput({
        paymentKey: "pk_123",
        orderId: "CN-pro-monthly-123456",
        amount: 0,
      }).valid
    ).toBe(false);

    expect(
      validatePaymentConfirmInput({
        paymentKey: "pk_123",
        orderId: "CN-pro-monthly-123456",
        amount: 99.5,
      }).valid
    ).toBe(false);
  });

  it("verifies expected plan amount against requested amount", () => {
    expect(verifyPaymentAmount(9900, 9900)).toBe(true);
    expect(verifyPaymentAmount(9900, 1000)).toBe(false);
    expect(verifyPaymentAmount(0, 0)).toBe(false);
  });

  it("maps TossPayments methods to domain payment method and detail", () => {
    expect(mapTossMethodToPaymentMethod("간편결제", "카카오페이")).toEqual({
      paymentMethod: "kakao",
      detail: "카카오페이",
    });
    expect(mapTossMethodToPaymentMethod("간편결제", "네이버페이")).toEqual({
      paymentMethod: "naver",
      detail: "네이버페이",
    });
    expect(mapTossMethodToPaymentMethod("간편결제", "토스페이")).toEqual({
      paymentMethod: "toss",
      detail: "토스페이",
    });
    expect(
      mapTossMethodToPaymentMethod("카드", null, "4330-****-****-1234")
    ).toEqual({
      paymentMethod: "card",
      detail: "신용/체크카드 (4330-****-****-1234)",
    });
    expect(mapTossMethodToPaymentMethod("가상계좌", null)).toEqual({
      paymentMethod: "card",
      detail: "가상계좌",
    });
  });

  it("calculates next billing date and maps confirm response to PaymentReceipt", () => {
    const nextMonthly = calculateNextBillingDate(
      "2026-12-06T12:00:00+09:00",
      "monthly"
    );
    expect(nextMonthly.getUTCFullYear()).toBe(2027);
    expect(nextMonthly.getUTCMonth()).toBe(0);

    const nextAnnual = calculateNextBillingDate(
      "2026-12-06T12:00:00+09:00",
      "annual"
    );
    expect(nextAnnual.getUTCFullYear()).toBe(2027);
    expect(nextAnnual.getUTCMonth()).toBe(11);

    const receipt = mapTossConfirmResponseToReceipt(
      {
        paymentKey: "pk_test_1",
        orderId: "CN-pro-monthly-abc123",
        orderName: "CloudNote Pro 플랜 (월간 구독)",
        status: "DONE",
        totalAmount: 9900,
        method: "간편결제",
        easyPay: { provider: "토스페이" },
        approvedAt: "2026-12-06T15:30:00+09:00",
        receipt: { url: "https://dashboard.tosspayments.com/receipt/test" },
      },
      {
        planName: "Pro",
        billingCycle: "monthly",
        userEmail: "tester@cloudnote.io",
      }
    );

    expect(receipt.orderNumber).toBe("CN-pro-monthly-abc123");
    expect(receipt.planName).toBe("CloudNote Pro");
    expect(receipt.billingCycleLabel).toBe("월간 갱신");
    expect(receipt.totalAmountKrw).toBe(9900);
    expect(receipt.paymentMethodDetail).toBe("토스페이");
    expect(receipt.userEmail).toBe("tester@cloudnote.io");
    expect(receipt.receiptUrl).toBe(
      "https://dashboard.tosspayments.com/receipt/test"
    );
  });

  it("classifies TossPayments cancel vs failure codes and validates status transitions", () => {
    expect(classifyTossErrorStatus("USER_CANCEL")).toBe("canceled");
    expect(classifyTossErrorStatus("PAY_PROCESS_CANCELED")).toBe("canceled");
    expect(classifyTossErrorStatus("PAY_PROCESS_ABORTED")).toBe("canceled");
    expect(classifyTossErrorStatus("REJECT_CARD_COMPANY")).toBe("failed");
    expect(classifyTossErrorStatus(undefined)).toBe("failed");

    expect(canTransitionPaymentStatus(null, "pending")).toBe(true);
    expect(canTransitionPaymentStatus("pending", "canceled")).toBe(true);
    expect(canTransitionPaymentStatus("pending", "failed")).toBe(true);
    expect(canTransitionPaymentStatus("pending", "paid")).toBe(true);
    expect(canTransitionPaymentStatus("paid", "canceled")).toBe(false);
    expect(canTransitionPaymentStatus("paid", "failed")).toBe(false);
    expect(canTransitionPaymentStatus("paid", "refunded")).toBe(true);

    expect(formatPaymentStatusLabel("pending")).toBe("결제 진행 중");
    expect(formatPaymentStatusLabel("canceled")).toBe("사용자 취소");
    expect(formatPaymentStatusLabel("failed")).toBe("결제 실패");
    expect(formatPaymentStatusLabel("paid")).toBe("결제 완료");
  });

  it("validates billing issue input and computes 30-day recurring billing schedule", () => {
    expect(DEFAULT_BILLING_INTERVAL_DAYS).toBe(30);
    expect(
      validateBillingIssueInput({
        authKey: "auth_key_123",
        customerKey: "user-uuid-123",
      }).valid
    ).toBe(true);
    expect(
      validateBillingIssueInput({
        authKey: "",
        customerKey: "user-uuid-123",
      }).valid
    ).toBe(false);

    const nextDate = calculateNextBillingDateByDays(
      "2026-12-12T00:00:00.000Z",
      30
    );
    expect(nextDate.toISOString().startsWith("2027-01-11")).toBe(true);
  });

  it("computes full-day KST bounds and matches billing dates regardless of time of day", () => {
    const ref = new Date("2026-12-20T02:44:14+09:00");
    const bounds = getKstDateBounds(ref);

    expect(bounds.dateKey).toBe("2026-12-20");
    expect(bounds.startIso).toBe("2026-12-19T15:00:00.000Z");
    expect(bounds.endIso).toBe("2026-12-20T14:59:59.999Z");

    // Any time on 2026-12-20 KST matches
    expect(isDueOnSameDayKst("2026-12-20T00:00:00+09:00", ref)).toBe(true);
    expect(isDueOnSameDayKst("2026-12-20T23:59:59+09:00", ref)).toBe(true);
    // Yesterday or tomorrow does not match
    expect(isDueOnSameDayKst("2026-12-19T23:59:59+09:00", ref)).toBe(false);
    expect(isDueOnSameDayKst("2026-12-21T00:00:00+09:00", ref)).toBe(false);
    expect(isDueOnSameDayKst(null, ref)).toBe(false);
  });

  it("calculates next billing date exactly 1 month later (date-only KST, ignoring time, with month-end clamping)", () => {
    // Different times on 2026-12-20 KST produce the exact same date-only 2027-01-20 midnight KST
    expect(
      formatNextBillingDateKstIso("2026-12-20T00:05:00+09:00", "monthly")
    ).toBe("2027-01-20T00:00:00+09:00");
    expect(
      formatNextBillingDateKstIso("2026-12-20T23:59:59+09:00", "monthly")
    ).toBe("2027-01-20T00:00:00+09:00");

    // Month-end clamping
    expect(
      formatNextBillingDateKstIso("2026-01-31T14:30:00+09:00", "monthly")
    ).toBe("2026-02-28T00:00:00+09:00");
    expect(
      formatNextBillingDateKstIso("2028-01-31T14:30:00+09:00", "monthly")
    ).toBe("2028-02-29T00:00:00+09:00");
    expect(
      formatNextBillingDateKstIso("2026-03-31T09:00:00+09:00", "monthly")
    ).toBe("2026-04-30T00:00:00+09:00");

    // Annual exact 1 year later (date-only)
    expect(
      formatNextBillingDateKstIso("2026-12-20T15:00:00+09:00", "annual")
    ).toBe("2027-12-20T00:00:00+09:00");
    expect(
      formatNextBillingDateKstIso("2028-02-29T10:00:00+09:00", "annual")
    ).toBe("2029-02-28T00:00:00+09:00");

    // Matches isDueOnSameDayKst on that exact date regardless of cron execution time
    const nextIso = formatNextBillingDateKstIso(
      "2026-12-20T22:45:00+09:00",
      "monthly"
    );
    expect(
      isDueOnSameDayKst(nextIso, new Date("2027-01-20T09:00:00+09:00"))
    ).toBe(true);
    expect(
      isDueOnSameDayKst(nextIso, new Date("2027-01-19T23:59:59+09:00"))
    ).toBe(false);
  });

  it("handles UTC PostgreSQL timestamps (+00:00 / Z) accurately in KST when determining billing dates and labels", () => {
    // 2026-12-19T15:00:00+00:00 UTC === 2026-12-20 00:00:00 KST
    expect(getKstDateKey("2026-12-19T15:00:00+00:00")).toBe("2026-12-20");
    // 2026-12-19T14:59:59+00:00 UTC === 2026-12-19 23:59:59 KST
    expect(getKstDateKey("2026-12-19T14:59:59+00:00")).toBe("2026-12-19");

    // Paying at 2026-12-19T16:30:00+00:00 (UTC DB) = 2026-12-20 01:30:00 KST -> next billing is 2027-01-20 KST
    expect(
      formatNextBillingDateKstIso("2026-12-19T16:30:00+00:00", "monthly")
    ).toBe("2027-01-20T00:00:00+09:00");

    // Stored in UTC PostgreSQL as 2027-01-19T15:00:00+00:00 -> due on 2027-01-20 KST, NOT 2027-01-19 KST
    expect(
      isDueOnSameDayKst(
        "2027-01-19T15:00:00+00:00",
        new Date("2027-01-20T00:01:00+09:00")
      )
    ).toBe(true);
    expect(
      isDueOnSameDayKst(
        "2027-01-19T15:00:00+00:00",
        new Date("2027-01-19T23:59:59+09:00")
      )
    ).toBe(false);

    // KST datetime label formatting from UTC DB timestamp
    expect(formatKoreanDateTimeKst("2026-12-19T17:30:05+00:00")).toBe(
      "2026년 12월 20일 02:30:05"
    );
  });
});
