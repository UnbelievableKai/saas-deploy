import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { ChargeBillingPaymentUseCase } from "@/src/application/usecases/payments/ChargeBillingPaymentUseCase";
import { IssueBillingKeyUseCase } from "@/src/application/usecases/payments/IssueBillingKeyUseCase";
import type { BillingCycle, PlanId } from "@/src/domain/entities/Plan";
import { setPaidAccessCookie } from "@/src/infrastructure/payments/paidAccessCookie";
import { TossPaymentGateway } from "@/src/infrastructure/payments/TossPaymentGateway";
import { SupabasePaymentRepository } from "@/src/infrastructure/repositories/SupabasePaymentRepository";
import { SupabasePlanRepository } from "@/src/infrastructure/repositories/SupabasePlanRepository";
import { createClient } from "@/src/infrastructure/supabase/server";

interface IssueBillingRequestBody {
  authKey?: unknown;
  customerKey?: unknown;
  planId?: unknown;
  billingCycle?: unknown;
  billingIntervalDays?: unknown;
  orderId?: unknown;
  chargeImmediately?: unknown;
}

export async function POST(request: Request) {
  let body: IssueBillingRequestBody;
  try {
    body = (await request.json()) as IssueBillingRequestBody;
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

  const planId: Exclude<PlanId, "free"> =
    body.planId === "enterprise" ? "enterprise" : "pro";
  const billingCycle: BillingCycle =
    body.billingCycle === "annual" ? "annual" : "monthly";
  const billingIntervalDays =
    typeof body.billingIntervalDays === "number" &&
    body.billingIntervalDays > 0
      ? body.billingIntervalDays
      : undefined;
  const chargeImmediately = body.chargeImmediately !== false;

  const fallbackUserId =
    typeof body.customerKey === "string" && body.customerKey.trim()
      ? body.customerKey.trim()
      : "guest-billing-user";
  const targetUserId = user?.id ?? fallbackUserId;

  const paymentGateway = new TossPaymentGateway();
  const paymentRepository = new SupabasePaymentRepository();

  // 1. 빌링키 발급 및 DB 저장
  const issueUseCase = new IssueBillingKeyUseCase(
    paymentGateway,
    paymentRepository
  );
  const issueResult = await issueUseCase.execute({
    authKey: body.authKey,
    customerKey: body.customerKey,
    userId: targetUserId,
    planId,
    billingCycle,
    billingIntervalDays,
  });

  if (!issueResult.ok) {
    return NextResponse.json(
      {
        code: issueResult.code,
        message: issueResult.message,
      },
      { status: issueResult.status }
    );
  }

  const { billingRecord } = issueResult;
  const safeBillingMeta = {
    customerKey: billingRecord.customerKey,
    planId: billingRecord.planId,
    billingCycle: billingRecord.billingCycle,
    billingIntervalDays: billingRecord.billingIntervalDays,
    cardCompany: billingRecord.cardCompany ?? null,
    cardNumber: billingRecord.cardNumber ?? null,
    issuedAtIso: billingRecord.issuedAtIso,
  };

  if (!chargeImmediately) {
    return NextResponse.json({ billing: safeBillingMeta }, { status: 200 });
  }

  // 2. 빌링키 발급 직후 최초 정기 결제 즉시 실행 (POST /v1/billing/{billingKey})
  const customerName =
    (typeof user?.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name) ||
    (typeof user?.user_metadata?.name === "string" &&
      user.user_metadata.name) ||
    null;

  const chargeUseCase = new ChargeBillingPaymentUseCase(
    new SupabasePlanRepository(),
    paymentGateway,
    paymentRepository
  );
  const chargeResult = await chargeUseCase.execute({
    userId: targetUserId,
    userEmail: user?.email ?? null,
    customerName,
    planId,
    billingCycle,
    orderId: typeof body.orderId === "string" ? body.orderId : null,
  });

  if (!chargeResult.ok) {
    return NextResponse.json(
      {
        billing: safeBillingMeta,
        code: chargeResult.code,
        message: chargeResult.message,
      },
      { status: chargeResult.status }
    );
  }

  revalidatePath("/notes");
  revalidatePath("/dashboard");
  revalidatePath("/payment/done");

  const response = NextResponse.json(
    {
      billing: safeBillingMeta,
      receipt: chargeResult.receipt,
      nextBillingAtIso: chargeResult.nextBillingAtIso,
      billingIntervalDays: chargeResult.billingIntervalDays,
    },
    { status: 200 }
  );

  if (user?.id) {
    setPaidAccessCookie(response, {
      userId: user.id,
      planId: chargeResult.planId === "enterprise" ? "enterprise" : "pro",
      status: "active",
      orderId: chargeResult.receipt.orderNumber,
      cancelAtPeriodEnd: false,
      nextBillingAtIso: chargeResult.nextBillingAtIso,
    });
  }

  return response;
}
