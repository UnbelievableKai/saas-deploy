import {
  DEFAULT_BILLING_INTERVAL_DAYS,
  validateBillingIssueInput,
  type BillingKeyRecord,
} from "@/src/domain/entities/Payment";
import type { BillingCycle, PlanId } from "@/src/domain/entities/Plan";
import type { IPaymentGateway } from "@/src/domain/repositories/IPaymentGateway";
import type { IPaymentRepository } from "@/src/domain/repositories/IPaymentRepository";

export interface IssueBillingKeyInput {
  authKey?: unknown;
  customerKey?: unknown;
  userId: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  billingIntervalDays?: number;
}

export type IssueBillingKeyResult =
  | { ok: true; billingRecord: BillingKeyRecord }
  | { ok: false; code: string; message: string; status: number };

export class IssueBillingKeyUseCase {
  constructor(
    private readonly paymentGateway: IPaymentGateway,
    private readonly paymentRepository: IPaymentRepository
  ) {}

  async execute(input: IssueBillingKeyInput): Promise<IssueBillingKeyResult> {
    const validated = validateBillingIssueInput(input);
    if (!validated.valid) {
      return {
        ok: false,
        code: "INVALID_REQUEST",
        message: validated.error,
        status: 400,
      };
    }

    if (!this.paymentGateway.issueBillingKey) {
      return {
        ok: false,
        code: "BILLING_NOT_SUPPORTED",
        message: "빌링키 발급 기능이 구성되지 않았습니다.",
        status: 500,
      };
    }

    const issueResult = await this.paymentGateway.issueBillingKey(
      validated.data
    );
    if (!issueResult.ok) {
      return issueResult;
    }

    const data = issueResult.data;
    const intervalDays =
      input.billingIntervalDays && input.billingIntervalDays > 0
        ? input.billingIntervalDays
        : input.billingCycle === "annual"
          ? 365
          : DEFAULT_BILLING_INTERVAL_DAYS;

    const record: BillingKeyRecord = {
      userId: input.userId,
      customerKey: data.customerKey || validated.data.customerKey,
      billingKey: data.billingKey,
      planId: input.planId,
      billingCycle: input.billingCycle,
      billingIntervalDays: intervalDays,
      cardCompany: data.cardCompany ?? null,
      cardNumber: data.cardNumber ?? data.card?.number ?? null,
      issuedAtIso: data.authenticatedAt ?? new Date().toISOString(),
    };

    const saved = this.paymentRepository.saveBillingKey
      ? await this.paymentRepository.saveBillingKey(record)
      : record;

    return { ok: true, billingRecord: saved };
  }
}
