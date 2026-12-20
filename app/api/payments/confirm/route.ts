import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { ConfirmTossPaymentUseCase } from "@/src/application/usecases/payments/ConfirmTossPaymentUseCase";
import type { BillingCycle, PlanId } from "@/src/domain/entities/Plan";
import { setPaidAccessCookie } from "@/src/infrastructure/payments/paidAccessCookie";
import { TossPaymentGateway } from "@/src/infrastructure/payments/TossPaymentGateway";
import { SupabasePaymentRepository } from "@/src/infrastructure/repositories/SupabasePaymentRepository";
import { SupabasePlanRepository } from "@/src/infrastructure/repositories/SupabasePlanRepository";
import { createClient } from "@/src/infrastructure/supabase/server";

interface ConfirmRequestBody {
  paymentKey?: unknown;
  orderId?: unknown;
  amount?: unknown;
  planId?: unknown;
  billingCycle?: unknown;
}

export async function POST(request: Request) {
  let body: ConfirmRequestBody;
  try {
    body = (await request.json()) as ConfirmRequestBody;
  } catch {
    return NextResponse.json(
      {
        code: "INVALID_JSON",
        message: "유효하지 않은 요청 본문입니다.",
      },
      { status: 400 }
    );
  }

  const planId: Exclude<PlanId, "free"> =
    body.planId === "enterprise" ? "enterprise" : "pro";
  const billingCycle: BillingCycle =
    body.billingCycle === "annual" ? "annual" : "monthly";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const useCase = new ConfirmTossPaymentUseCase(
    new SupabasePlanRepository(),
    new TossPaymentGateway(),
    new SupabasePaymentRepository()
  );

  const result = await useCase.execute({
    paymentKey: body.paymentKey,
    orderId: body.orderId,
    amount: body.amount,
    planId,
    billingCycle,
    userId: user?.id ?? null,
    userEmail: user?.email ?? null,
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
    { receipt: result.receipt },
    { status: 200 }
  );

  if (user?.id) {
    setPaidAccessCookie(response, {
      userId: user.id,
      planId,
      status: "active",
      orderId: result.receipt.orderNumber,
    });
  }

  return response;
}
