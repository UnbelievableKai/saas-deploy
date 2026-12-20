import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { ChargeBillingPaymentUseCase } from "@/src/application/usecases/payments/ChargeBillingPaymentUseCase";
import type { BillingCycle, PlanId } from "@/src/domain/entities/Plan";
import { setPaidAccessCookie } from "@/src/infrastructure/payments/paidAccessCookie";
import { TossPaymentGateway } from "@/src/infrastructure/payments/TossPaymentGateway";
import { SupabasePaymentRepository } from "@/src/infrastructure/repositories/SupabasePaymentRepository";
import { SupabasePlanRepository } from "@/src/infrastructure/repositories/SupabasePlanRepository";
import { createClient } from "@/src/infrastructure/supabase/server";

interface ChargeBillingRequestBody {
  planId?: unknown;
  billingCycle?: unknown;
  orderId?: unknown;
  customerKey?: unknown;
}

export async function POST(request: Request) {
  let body: ChargeBillingRequestBody = {};
  try {
    const text = await request.text();
    if (text.trim()) {
      body = JSON.parse(text) as ChargeBillingRequestBody;
    }
  } catch {
    return NextResponse.json(
      {
        code: "INVALID_JSON",
        message: "유효하지 않은 요청 본문입니다.",
      },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const targetUserId =
    user?.id ??
    (typeof body.customerKey === "string" && body.customerKey.trim()
      ? body.customerKey.trim()
      : null);

  if (!targetUserId) {
    return NextResponse.json(
      {
        code: "UNAUTHORIZED",
        message: "정기 결제를 실행하려면 로그인이 필요합니다.",
      },
      { status: 401 }
    );
  }

  const planId: Exclude<PlanId, "free"> | undefined =
    body.planId === "enterprise"
      ? "enterprise"
      : body.planId === "pro"
        ? "pro"
        : undefined;
  const billingCycle: BillingCycle | undefined =
    body.billingCycle === "annual"
      ? "annual"
      : body.billingCycle === "monthly"
        ? "monthly"
        : undefined;

  const customerName =
    (typeof user?.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name) ||
    (typeof user?.user_metadata?.name === "string" &&
      user.user_metadata.name) ||
    null;

  const useCase = new ChargeBillingPaymentUseCase(
    new SupabasePlanRepository(),
    new TossPaymentGateway(),
    new SupabasePaymentRepository()
  );

  const result = await useCase.execute({
    userId: targetUserId,
    userEmail: user?.email ?? null,
    customerName,
    planId,
    billingCycle,
    orderId: typeof body.orderId === "string" ? body.orderId : null,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        code: result.code,
        message: result.message,
      },
      { status: result.status }
    );
  }

  revalidatePath("/notes");
  revalidatePath("/dashboard");
  revalidatePath("/payment/done");

  const response = NextResponse.json(
    {
      receipt: result.receipt,
      nextBillingAtIso: result.nextBillingAtIso,
      billingIntervalDays: result.billingIntervalDays,
    },
    { status: 200 }
  );

  if (user?.id) {
    setPaidAccessCookie(response, {
      userId: user.id,
      planId: result.planId === "enterprise" ? "enterprise" : "pro",
      status: "active",
      orderId: result.receipt.orderNumber,
      cancelAtPeriodEnd: false,
      nextBillingAtIso: result.nextBillingAtIso,
    });
  }

  return response;
}
