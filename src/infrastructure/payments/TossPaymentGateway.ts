import "server-only";
import type {
  PaymentConfirmRequest,
  TossBillingChargeRequest,
  TossBillingIssueRequest,
  TossBillingIssueResponse,
  TossPaymentConfirmResponse,
} from "@/src/domain/entities/Payment";
import type {
  IPaymentGateway,
  TossGatewayBillingIssueResult,
  TossGatewayConfirmResult,
  TossGatewayDeleteBillingResult,
} from "@/src/domain/repositories/IPaymentGateway";
import { getTossBillingSecretKey, getTossSecretKey } from "./tossServerEnv";

const TOSS_CONFIRM_URL = "https://api.tosspayments.com/v1/payments/confirm";
const TOSS_BILLING_ISSUE_URL =
  "https://api.tosspayments.com/v1/billing/authorizations/issue";
const TOSS_BILLING_CHARGE_BASE_URL = "https://api.tosspayments.com/v1/billing";

function buildBasicAuthHeader(secretKey: string): string {
  return `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;
}

export class TossPaymentGateway implements IPaymentGateway {
  async confirmPayment(
    request: PaymentConfirmRequest
  ): Promise<TossGatewayConfirmResult> {
    const authHeader = buildBasicAuthHeader(getTossSecretKey());

    try {
      const response = await fetch(TOSS_CONFIRM_URL, {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          paymentKey: request.paymentKey,
          orderId: request.orderId,
          amount: request.amount,
        }),
        cache: "no-store",
      });

      const payload = (await response.json()) as
        | TossPaymentConfirmResponse
        | { code?: string; message?: string };

      if (!response.ok) {
        const errorPayload = payload as { code?: string; message?: string };
        return {
          ok: false,
          code: errorPayload.code ?? "TOSS_CONFIRM_FAILED",
          message:
            errorPayload.message ??
            "토스페이먼츠 결제 승인 요청이 거절되었습니다.",
          status: response.status,
        };
      }

      return {
        ok: true,
        data: payload as TossPaymentConfirmResponse,
      };
    } catch {
      return {
        ok: false,
        code: "TOSS_NETWORK_ERROR",
        message: "토스페이먼츠 승인 서버와 통신하는 중 오류가 발생했습니다.",
        status: 502,
      };
    }
  }

  async issueBillingKey(
    request: TossBillingIssueRequest
  ): Promise<TossGatewayBillingIssueResult> {
    const authHeader = buildBasicAuthHeader(getTossBillingSecretKey());

    try {
      const response = await fetch(TOSS_BILLING_ISSUE_URL, {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          authKey: request.authKey,
          customerKey: request.customerKey,
        }),
        cache: "no-store",
      });

      const payload = (await response.json()) as
        | TossBillingIssueResponse
        | { code?: string; message?: string };

      if (!response.ok) {
        const errorPayload = payload as { code?: string; message?: string };
        return {
          ok: false,
          code: errorPayload.code ?? "TOSS_BILLING_ISSUE_FAILED",
          message:
            errorPayload.message ??
            "토스페이먼츠 빌링키 발급 요청이 거절되었습니다.",
          status: response.status,
        };
      }

      return {
        ok: true,
        data: payload as TossBillingIssueResponse,
      };
    } catch {
      return {
        ok: false,
        code: "TOSS_NETWORK_ERROR",
        message: "토스페이먼츠 빌링키 발급 서버와 통신 중 오류가 발생했습니다.",
        status: 502,
      };
    }
  }

  async chargeBillingKey(
    request: TossBillingChargeRequest
  ): Promise<TossGatewayConfirmResult> {
    const authHeader = buildBasicAuthHeader(getTossBillingSecretKey());
    const url = `${TOSS_BILLING_CHARGE_BASE_URL}/${encodeURIComponent(request.billingKey)}`;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerKey: request.customerKey,
          amount: request.amount,
          orderId: request.orderId,
          orderName: request.orderName,
          customerEmail: request.customerEmail,
          customerName: request.customerName,
        }),
        cache: "no-store",
      });

      const payload = (await response.json()) as
        | TossPaymentConfirmResponse
        | { code?: string; message?: string };

      if (!response.ok) {
        const errorPayload = payload as { code?: string; message?: string };
        return {
          ok: false,
          code: errorPayload.code ?? "TOSS_BILLING_CHARGE_FAILED",
          message:
            errorPayload.message ??
            "토스페이먼츠 정기결제 승인 요청이 거절되었습니다.",
          status: response.status,
        };
      }

      return {
        ok: true,
        data: payload as TossPaymentConfirmResponse,
      };
    } catch {
      return {
        ok: false,
        code: "TOSS_NETWORK_ERROR",
        message: "토스페이먼츠 정기결제 서버와 통신 중 오류가 발생했습니다.",
        status: 502,
      };
    }
  }

  async deleteBillingKey(
    billingKey: string
  ): Promise<TossGatewayDeleteBillingResult> {
    const authHeader = buildBasicAuthHeader(getTossBillingSecretKey());
    const url = `${TOSS_BILLING_CHARGE_BASE_URL}/${encodeURIComponent(billingKey)}`;

    try {
      const response = await fetch(url, {
        method: "DELETE",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });

      if (response.ok || response.status === 404) {
        return { ok: true };
      }

      let errorPayload: { code?: string; message?: string } = {};
      try {
        errorPayload = (await response.json()) as {
          code?: string;
          message?: string;
        };
      } catch {
        // Empty error body
      }

      if (errorPayload.code === "NOT_FOUND_BILLING_KEY") {
        return { ok: true };
      }

      return {
        ok: false,
        code: errorPayload.code ?? "TOSS_BILLING_DELETE_FAILED",
        message:
          errorPayload.message ??
          "토스페이먼츠 빌링키 삭제 요청이 거절되었습니다.",
        status: response.status,
      };
    } catch {
      return {
        ok: false,
        code: "TOSS_NETWORK_ERROR",
        message: "토스페이먼츠 빌링키 삭제 서버와 통신 중 오류가 발생했습니다.",
        status: 502,
      };
    }
  }
}
