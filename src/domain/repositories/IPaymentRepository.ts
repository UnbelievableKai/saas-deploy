import type {
  BillingKeyRecord,
  ConfirmedPaymentRecord,
  DueBillingKeyRecord,
  PaymentStatusRecord,
} from "../entities/Payment";
import type { PaymentReceipt } from "../entities/PaymentReceipt";
import type { PlanId } from "../entities/Plan";

export interface CancelSubscriptionRecord {
  planId: PlanId;
  nextBillingAtIso: string | null;
  canceledAtIso: string;
}

export interface IPaymentRepository {
  getLatestReceipt(): Promise<PaymentReceipt>;
  recordConfirmedPayment?(record: ConfirmedPaymentRecord): Promise<void>;
  upsertPaymentStatus?(
    record: PaymentStatusRecord
  ): Promise<PaymentStatusRecord>;
  getPaymentStatusByOrderNumber?(
    orderNumber: string
  ): Promise<PaymentStatusRecord | null>;
  listRecentPaymentStatuses?(
    userId: string | null,
    limit?: number
  ): Promise<PaymentStatusRecord[]>;
  saveBillingKey?(record: BillingKeyRecord): Promise<BillingKeyRecord>;
  getBillingKeyByUserId?(userId: string): Promise<BillingKeyRecord | null>;
  listDueBillingKeysForDate?(
    referenceDate?: Date
  ): Promise<DueBillingKeyRecord[]>;
  cancelSubscriptionAndDeleteBillingKey?(
    userId: string,
    canceledAtIso: string
  ): Promise<CancelSubscriptionRecord | null>;
}
