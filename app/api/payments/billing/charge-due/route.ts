import { timingSafeEqual } from "crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { chargeAllTodayDueBillingKeys } from "@/src/infrastructure/payments/runDailyBillingCharges";

function isAuthorizedCronRequest(request: Request):
  | { ok: true }
  | { ok: false; status: number; code: string; message: string } {
  const cronSecret = process.env.CRON_SECRET?.trim();

  if (!cronSecret) {
    if (process.env.NODE_ENV === "production") {
      return {
        ok: false,
        status: 500,
        code: "CRON_SECRET_NOT_CONFIGURED",
        message: "CRON_SECRET 환경 변수가 설정되지 않았습니다.",
      };
    }
    return { ok: true };
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const expectedHeader = `Bearer ${cronSecret}`;
  const providedBuf = Buffer.from(authHeader, "utf8");
  const expectedBuf = Buffer.from(expectedHeader, "utf8");

  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      message: "유효하지 않은 Cron 인증 토큰입니다.",
    };
  }

  return { ok: true };
}

async function handleChargeDue(request: Request) {
  const auth = isAuthorizedCronRequest(request);
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, code: auth.code, message: auth.message },
      { status: auth.status }
    );
  }

  try {
    const summary = await chargeAllTodayDueBillingKeys();

    if (summary.succeeded > 0) {
      revalidatePath("/dashboard");
      revalidatePath("/notes");
    }

    return NextResponse.json({ ok: true, summary }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "오늘 정기결제 일괄 실행 중 오류가 발생했습니다.";
    return NextResponse.json(
      { ok: false, code: "BILLING_CRON_ERROR", message },
      { status: 500 }
    );
  }
}

/**
 * Vercel Cron Job 기본 호출 메서드 (GET + Authorization: Bearer $CRON_SECRET)
 */
export async function GET(request: Request) {
  return handleChargeDue(request);
}

/**
 * 수동 트리거 또는 외부 스케줄러 호출용 메서드 (POST + Authorization: Bearer $CRON_SECRET)
 */
export async function POST(request: Request) {
  return handleChargeDue(request);
}
