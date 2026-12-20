"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  classifyTossErrorStatus,
  formatPaymentStatusLabel,
} from "@/src/domain/entities/Payment";
import type { BillingCycle, PlanId } from "@/src/domain/entities/Plan";
import { MaterialIcon } from "@/src/presentation/components/MaterialIcon";
import { StatusPill } from "@/src/presentation/components/StatusPill";

interface PaymentFailClientProps {
  code?: string;
  message?: string;
  orderId?: string;
  planId?: PlanId;
  billingCycle?: BillingCycle;
}

export function PaymentFailClient({
  code = "PAYMENT_FAILED",
  message = "결제가 정상적으로 완료되지 않았습니다. 다시 시도해주세요.",
  orderId,
  planId = "pro",
  billingCycle = "monthly",
}: PaymentFailClientProps) {
  const status = classifyTossErrorStatus(code);
  const isCanceled = status === "canceled";
  const recordedRef = useRef(false);

  useEffect(() => {
    if (!orderId || recordedRef.current) return;
    recordedRef.current = true;

    void fetch("/api/payments/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        planId,
        billingCycle,
        status,
        reasonCode: code,
        reasonMessage: message,
      }),
    }).catch(() => {
      // Best-effort status persistence
    });
  }, [orderId, planId, billingCycle, status, code, message]);

  return (
    <div className="w-full max-w-xl mx-auto px-4 py-8">
      <div className="bg-surface-container-lowest rounded-2xl shadow-xl p-8 sm:p-10 flex flex-col items-center text-center">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
            isCanceled
              ? "bg-surface-container text-secondary"
              : "bg-error-container text-on-error-container"
          }`}
        >
          <MaterialIcon
            className="text-3xl"
            name={isCanceled ? "cancel" : "error"}
          />
        </div>
        <StatusPill
          className="mb-3"
          variant={isCanceled ? "surface" : "error"}
        >
          {formatPaymentStatusLabel(status)}
        </StatusPill>
        <h1 className="text-headline-md text-on-surface mb-2">
          {isCanceled
            ? "결제가 취소되었습니다"
            : "결제가 완료되지 않았습니다"}
        </h1>
        <p className="text-body-md text-on-surface-variant max-w-md">
          {message}
        </p>

        <div className="mt-6 w-full bg-surface-container-low rounded-xl p-5 flex flex-col gap-3 text-left">
          <div className="flex items-center justify-between text-body-sm">
            <span className="text-on-surface-variant">오류 코드</span>
            <span className="font-mono text-code-md text-on-surface">
              {code}
            </span>
          </div>
          {orderId && (
            <div className="flex items-center justify-between text-body-sm">
              <span className="text-on-surface-variant">주문 번호</span>
              <span className="font-mono text-code-md text-on-surface">
                {orderId}
              </span>
            </div>
          )}
        </div>

        <div className="mt-8 w-full flex flex-col-reverse sm:flex-row items-center gap-3">
          <Link
            className="w-full sm:w-1/2 h-11 px-4 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-all flex items-center justify-center gap-2 text-label-md"
            href="/"
          >
            <span>홈으로 돌아가기</span>
          </Link>
          <Link
            className="w-full sm:w-1/2 h-11 px-4 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all flex items-center justify-center gap-2 shadow-sm text-label-md font-medium"
            href={`/payment?plan=${planId}`}
          >
            <span>다시 결제 시도하기</span>
            <MaterialIcon className="text-lg" name="arrow_forward" />
          </Link>
        </div>
      </div>
    </div>
  );
}
