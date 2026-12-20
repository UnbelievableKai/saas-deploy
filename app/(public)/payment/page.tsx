import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GetPlansUseCase } from "@/src/application/usecases/plans/GetPlansUseCase";
import type { PlanId } from "@/src/domain/entities/Plan";
import { SupabasePaymentRepository } from "@/src/infrastructure/repositories/SupabasePaymentRepository";
import { SupabasePlanRepository } from "@/src/infrastructure/repositories/SupabasePlanRepository";
import { createClient } from "@/src/infrastructure/supabase/server";
import { AlertBanner } from "@/src/presentation/components/AlertBanner";
import { PaymentCheckoutClient } from "@/src/presentation/features/payment/PaymentCheckoutClient";

export const metadata: Metadata = {
  title: "구독 플랜 선택 및 결제 — CloudNote",
  description:
    "CloudNote의 Free, Pro, Enterprise 요금제를 비교하고 토스페이먼츠로 구독을 결제하세요.",
};

interface PaymentPageProps {
  searchParams: Promise<{ plan?: string; required?: string }>;
}

async function PaymentContainer({ searchParams }: PaymentPageProps) {
  const supabase = await createClient();
  const [plans, params, authResult] = await Promise.all([
    new GetPlansUseCase(new SupabasePlanRepository()).execute(),
    searchParams,
    supabase.auth.getUser(),
  ]);

  const user = authResult.data.user;
  const paymentRepo = new SupabasePaymentRepository();
  const [initialStatuses, existingBilling] = await Promise.all([
    paymentRepo.listRecentPaymentStatuses(user?.id ?? null, 5),
    user?.id ? paymentRepo.getBillingKeyByUserId(user.id) : Promise.resolve(null),
  ]);
  const registeredCardLabel = existingBilling
    ? [existingBilling.cardCompany, existingBilling.cardNumber]
        .filter(Boolean)
        .join(" ") || null
    : null;
  const initialPlanId: PlanId =
    params.plan === "enterprise" ? "enterprise" : "pro";

  const customerName =
    (typeof user?.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name) ||
    (typeof user?.user_metadata?.name === "string" &&
      user.user_metadata.name) ||
    undefined;

  return (
    <>
      {!user && (
        <div className="max-w-7xl mx-auto px-margin md:px-margin-desktop pt-space-lg">
          <AlertBanner
            action={
              <Link
                className="px-3 py-1 rounded-lg bg-primary text-on-primary text-label-sm font-semibold hover:bg-primary-container"
                href="/auth"
              >
                로그인하기
              </Link>
            }
            variant="info"
          >
            로그인한 계정으로 결제를 완료하면 즉시 노트 생성·수정·삭제·조회
            권한이 활성화됩니다.
          </AlertBanner>
        </div>
      )}
      {params.required === "1" && (
        <div className="max-w-7xl mx-auto px-margin md:px-margin-desktop pt-space-lg">
          <AlertBanner variant="info">
            대시보드와 노트 관리 워크스페이스는 유료 구독(Pro 또는 Enterprise)
            결제 후 이용하실 수 있습니다.
          </AlertBanner>
        </div>
      )}
      <PaymentCheckoutClient
        customerEmail={user?.email ?? undefined}
        customerKey={user?.id ?? undefined}
        customerName={customerName}
        hasBillingKey={Boolean(existingBilling)}
        initialPlanId={initialPlanId}
        initialStatuses={initialStatuses}
        plans={plans}
        registeredCardLabel={registeredCardLabel}
      />
    </>
  );
}

export default function PaymentPage({ searchParams }: PaymentPageProps) {
  return (
    <main className="w-full bg-surface flex-1">
      <Suspense
        fallback={
          <div className="max-w-7xl mx-auto px-margin-desktop py-space-xl h-96 animate-pulse" />
        }
      >
        <PaymentContainer searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
