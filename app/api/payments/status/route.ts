import { NextResponse } from "next/server";
import { RecordPaymentStatusUseCase } from "@/src/application/usecases/payments/RecordPaymentStatusUseCase";
import type { BillingCycle, PlanId } from "@/src/domain/entities/Plan";
import { SupabasePaymentRepository } from "@/src/infrastructure/repositories/SupabasePaymentRepository";
import { SupabasePlanRepository } from "@/src/infrastructure/repositories/SupabasePlanRepository";
import { createClient } from "@/src/infrastructure/supabase/server";

interface StatusRequestBody {
  orderId?: unknown;
  status?: unknown;
  planId?: unknown;
  billingCycle?: unknown;
  amount?: unknown;
  reasonCode?: unknown;
  reasonMessage?: unknown;
}

export async function POST(request: Request) {
  let body: StatusRequestBody;
  try {
    body = (await request.json()) as StatusRequestBody;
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

  const useCase = new RecordPaymentStatusUseCase(
    new SupabasePlanRepository(),
    new SupabasePaymentRepository()
  );

  const result = await useCase.execute({
    orderId: body.orderId,
    status: body.status,
    planId,
    billingCycle,
    amount: body.amount,
    reasonCode: typeof body.reasonCode === "string" ? body.reasonCode : null,
    reasonMessage:
      typeof body.reasonMessage === "string" ? body.reasonMessage : null,
    userId: user?.id ?? null,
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

  return NextResponse.json({ record: result.record }, { status: 200 });
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const repository = new SupabasePaymentRepository();
  const records = await repository.listRecentPaymentStatuses(
    user?.id ?? null,
    10
  );

  return NextResponse.json({ records }, { status: 200 });
}
