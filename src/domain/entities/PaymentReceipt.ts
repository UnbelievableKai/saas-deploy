export interface PaymentReceipt {
  orderNumber: string;
  planName: string;
  billingCycleLabel: string;
  totalAmountKrw: number;
  paymentMethodDetail: string;
  approvedAtLabel: string;
  nextBillingDateLabel: string;
  userEmail: string;
  receiptUrl?: string | null;
}
