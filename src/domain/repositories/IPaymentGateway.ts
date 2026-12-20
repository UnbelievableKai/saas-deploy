import type {
  PaymentConfirmRequest,
  TossBillingChargeRequest,
  TossBillingIssueRequest,
  TossBillingIssueResponse,
  TossPaymentConfirmResponse,
} from "../entities/Payment";

export type TossGatewayConfirmResult =
  | { ok: true; data: TossPaymentConfirmResponse }
  | { ok: false; code: string; message: string; status: number };

export type TossGatewayBillingIssueResult =
  | { ok: true; data: TossBillingIssueResponse }
  | { ok: false; code: string; message: string; status: number };

export type TossGatewayDeleteBillingResult =
  | { ok: true }
  | { ok: false; code: string; message: string; status: number };

export interface IPaymentGateway {
  confirmPayment(
    request: PaymentConfirmRequest
  ): Promise<TossGatewayConfirmResult>;
  issueBillingKey?(
    request: TossBillingIssueRequest
  ): Promise<TossGatewayBillingIssueResult>;
  chargeBillingKey?(
    request: TossBillingChargeRequest
  ): Promise<TossGatewayConfirmResult>;
  deleteBillingKey?(
    billingKey: string
  ): Promise<TossGatewayDeleteBillingResult>;
}
