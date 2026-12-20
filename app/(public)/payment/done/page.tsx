import type { Metadata } from "next";
import { Suspense } from "react";
import type { BillingCycle, PlanId } from "@/src/domain/entities/Plan";
import { SupabasePaymentRepository } from "@/src/infrastructure/repositories/SupabasePaymentRepository";
import {
  PaymentDoneClient,
  type PaymentBillingParams,
  type PaymentConfirmParams,
} from "@/src/presentation/features/payment/PaymentDoneClient";

export const metadata: Metadata = {
  title: "결제 완료 — CloudNote",
  description: "CloudNote 구독 결제 영수증 및 활성화 내역을 확인하세요.",
};

interface PaymentDonePageProps {
  searchParams: Promise<{
    authKey?: string;
    customerKey?: string;
    paymentKey?: string;
    orderId?: string;
    amount?: string;
    plan?: string;
    cycle?: string;
  }>;
}

async function PaymentDoneContainer({ searchParams }: PaymentDonePageProps) {
  const [receipt, params] = await Promise.all([
    new SupabasePaymentRepository().getLatestReceipt(),
    searchParams,
  ]);

  const planId: PlanId =
    params.plan === "enterprise" ? "enterprise" : "pro";
  const billingCycle: BillingCycle =
    params.cycle === "annual" ? "annual" : "monthly";

  let billingParams: PaymentBillingParams | null = null;
  if (params.authKey && params.customerKey) {
    billingParams = {
      authKey: params.authKey,
      customerKey: params.customerKey,
      planId,
      billingCycle,
      orderId: params.orderId,
    };
  }

  let confirmParams: PaymentConfirmParams | null = null;
  if (!billingParams && params.paymentKey && params.orderId && params.amount) {
    const parsedAmount = Number(params.amount);
    if (Number.isInteger(parsedAmount) && parsedAmount > 0) {
      confirmParams = {
        paymentKey: params.paymentKey,
        orderId: params.orderId,
        amount: parsedAmount,
        planId,
        billingCycle,
      };
    }
  }

  return (
    <PaymentDoneClient
      billingParams={billingParams}
      confirmParams={confirmParams}
      receipt={receipt}
    />
  );
}

export default function PaymentDonePage({
  searchParams,
}: PaymentDonePageProps) {
  return (
    <main className="w-full min-h-[calc(100vh-4rem)] bg-surface flex-1 flex flex-col items-center justify-center">
      <Suspense
        fallback={
          <div className="w-full max-w-xl h-96 rounded-2xl bg-surface-container-lowest shadow-xl animate-pulse" />
        }
      >
        <PaymentDoneContainer searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
