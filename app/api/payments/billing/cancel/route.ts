import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { CancelSubscriptionUseCase } from "@/src/application/usecases/payments/CancelSubscriptionUseCase";
import { setPaidAccessCookie } from "@/src/infrastructure/payments/paidAccessCookie";
import { TossPaymentGateway } from "@/src/infrastructure/payments/TossPaymentGateway";
import { SupabasePaymentRepository } from "@/src/infrastructure/repositories/SupabasePaymentRepository";
import { createClient } from "@/src/infrastructure/supabase/server";

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      {
        ok: false,
        code: "UNAUTHORIZED",
        message: "구독을 취소하려면 로그인이 필요합니다.",
      },
      { status: 401 }
    );
  }

  const useCase = new CancelSubscriptionUseCase(
    new TossPaymentGateway(),
    new SupabasePaymentRepository()
  );

  const result = await useCase.execute({ userId: user.id });

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        code: result.code,
        message: result.message,
      },
      { status: result.status }
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/notes");
  revalidatePath("/payment");

  const response = NextResponse.json(
    {
      ok: true,
      planId: result.planId,
      billingKeyDeleted: result.billingKeyDeleted,
      nextBillingAtIso: result.nextBillingAtIso,
      canceledAtIso: result.canceledAtIso,
    },
    { status: 200 }
  );

  // 다음 결제일 전까지 사용 권한을 유지하도록 서명 쿠키에도 해지 예정 + 만료 시점 반영
  if (result.planId === "pro" || result.planId === "enterprise") {
    setPaidAccessCookie(response, {
      userId: user.id,
      planId: result.planId,
      status: "active",
      orderId: `cancel-${user.id}`,
      cancelAtPeriodEnd: true,
      nextBillingAtIso: result.nextBillingAtIso,
    });
  }

  return response;
}
