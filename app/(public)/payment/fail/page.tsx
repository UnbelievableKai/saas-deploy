import type { Metadata } from "next";
import { Suspense } from "react";
import type { BillingCycle, PlanId } from "@/src/domain/entities/Plan";
import { PaymentFailClient } from "@/src/presentation/features/payment/PaymentFailClient";

export const metadata: Metadata = {
  title: "결제 실패 — CloudNote",
  description: "결제 진행 중 발생한 오류 내용을 확인하고 다시 시도하세요.",
};

interface PaymentFailPageProps {
  searchParams: Promise<{
    code?: string;
    message?: string;
    orderId?: string;
    plan?: string;
    cycle?: string;
  }>;
}

async function PaymentFailContainer({ searchParams }: PaymentFailPageProps) {
  const params = await searchParams;
  const planId: PlanId = params.plan === "enterprise" ? "enterprise" : "pro";
  const billingCycle: BillingCycle =
    params.cycle === "annual" ? "annual" : "monthly";

  return (
    <PaymentFailClient
      billingCycle={billingCycle}
      code={params.code}
      message={params.message}
      orderId={params.orderId}
      planId={planId}
    />
  );
}

export default function PaymentFailPage({
  searchParams,
}: PaymentFailPageProps) {
  return (
    <main className="w-full min-h-[calc(100vh-4rem)] bg-surface flex-1 flex flex-col items-center justify-center">
      <Suspense
        fallback={
          <div className="w-full max-w-xl h-96 rounded-2xl bg-surface-container-lowest shadow-xl animate-pulse" />
        }
      >
        <PaymentFailContainer searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
