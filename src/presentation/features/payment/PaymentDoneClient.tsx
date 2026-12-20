"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PaymentReceipt } from "@/src/domain/entities/PaymentReceipt";
import {
  formatKrwCurrency,
  type BillingCycle,
  type PlanId,
} from "@/src/domain/entities/Plan";
import { AlertBanner } from "@/src/presentation/components/AlertBanner";
import { StatusPill } from "@/src/presentation/components/StatusPill";

export interface PaymentConfirmParams {
  paymentKey: string;
  orderId: string;
  amount: number;
  planId: PlanId;
  billingCycle: BillingCycle;
}

export interface PaymentBillingParams {
  authKey: string;
  customerKey: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  orderId?: string;
}

interface PaymentDoneClientProps {
  receipt: PaymentReceipt;
  confirmParams?: PaymentConfirmParams | null;
  billingParams?: PaymentBillingParams | null;
}

export function PaymentDoneClient({
  receipt: initialReceipt,
  confirmParams,
  billingParams,
}: PaymentDoneClientProps) {
  const hasPendingWork = Boolean(billingParams || confirmParams);
  const [receipt, setReceipt] = useState<PaymentReceipt>(initialReceipt);
  const [confirmState, setConfirmState] = useState<
    "idle" | "confirming" | "confirmed" | "error"
  >(hasPendingWork ? "confirming" : "idle");
  const [confirmStepMessage, setConfirmStepMessage] = useState<string>(
    billingParams
      ? "빌링키를 발급받아 저장하고 최초 정기결제를 실행하고 있습니다..."
      : "토스페이먼츠 서버에서 최종 결제를 검증 중입니다. 잠시만 기다려주세요."
  );
  const [confirmError, setConfirmError] = useState<{
    code?: string;
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloadState, setDownloadState] = useState<
    "idle" | "generating" | "done"
  >("idle");
  const processedRef = useRef(false);

  useEffect(() => {
    if ((!billingParams && !confirmParams) || processedRef.current) return;
    processedRef.current = true;

    async function processBillingFlow(params: PaymentBillingParams) {
      try {
        setConfirmStepMessage(
          "빌링키를 발급받아 저장하고 최초 정기결제를 즉시 실행하고 있습니다..."
        );
        const res = await fetch("/api/payments/billing/issue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            authKey: params.authKey,
            customerKey: params.customerKey,
            planId: params.planId,
            billingCycle: params.billingCycle,
            orderId: params.orderId,
            chargeImmediately: true,
          }),
        });

        const payload = (await res.json()) as {
          receipt?: PaymentReceipt;
          code?: string;
          message?: string;
        };

        if (!res.ok || !payload.receipt) {
          setConfirmError({
            code: payload.code,
            message:
              payload.message ??
              "빌링키 발급 또는 최초 정기결제 실행 중 오류가 발생했습니다. 다시 시도해주세요.",
          });
          setConfirmState("error");
          return;
        }

        setReceipt(payload.receipt);
        setConfirmState("confirmed");
      } catch {
        setConfirmError({
          code: "NETWORK_ERROR",
          message:
            "정기 결제 서버와 통신하지 못했습니다. 잠시 후 다시 시도해주세요.",
        });
        setConfirmState("error");
      }
    }

    async function processLegacyConfirm(params: PaymentConfirmParams) {
      try {
        const response = await fetch("/api/payments/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(params),
        });

        const payload = (await response.json()) as {
          receipt?: PaymentReceipt;
          code?: string;
          message?: string;
        };

        if (!response.ok || !payload.receipt) {
          setConfirmError({
            code: payload.code,
            message:
              payload.message ??
              "결제 승인 처리 중 오류가 발생했습니다. 다시 시도해주세요.",
          });
          setConfirmState("error");
          return;
        }

        setReceipt(payload.receipt);
        setConfirmState("confirmed");
      } catch {
        setConfirmError({
          code: "NETWORK_ERROR",
          message:
            "결제 승인 서버와 통신하지 못했습니다. 잠시 후 다시 시도해주세요.",
        });
        setConfirmState("error");
      }
    }

    if (billingParams) {
      void processBillingFlow(billingParams);
    } else if (confirmParams) {
      void processLegacyConfirm(confirmParams);
    }
  }, [billingParams, confirmParams]);

  async function handleCopyOrderNumber() {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(receipt.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  function handleDownloadReceipt() {
    if (receipt.receiptUrl) {
      window.open(receipt.receiptUrl, "_blank", "noopener,noreferrer");
      return;
    }
    setDownloadState("generating");
    setTimeout(() => {
      setDownloadState("done");
      setTimeout(() => setDownloadState("idle"), 1800);
    }, 600);
  }

  if (confirmState === "confirming") {
    return (
      <div className="w-full max-w-xl mx-auto px-4 py-8">
        <div className="bg-surface-container-lowest rounded-2xl shadow-xl p-10 flex flex-col items-center text-center gap-4">
          <div className="w-14 h-14 rounded-full bg-surface-container flex items-center justify-center animate-pulse">
            <span className="material-symbols-outlined text-primary text-3xl">
              hourglass_top
            </span>
          </div>
          <h1 className="text-headline-md text-on-surface">
            결제 승인을 확인하고 있습니다...
          </h1>
          <p className="text-body-md text-on-surface-variant">
            {confirmStepMessage}
          </p>
        </div>
      </div>
    );
  }

  if (confirmState === "error" && confirmError) {
    const retryPlan = billingParams?.planId ?? confirmParams?.planId ?? "pro";
    return (
      <div className="w-full max-w-xl mx-auto px-4 py-8">
        <div className="bg-surface-container-lowest rounded-2xl shadow-xl p-8 sm:p-10 flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">error</span>
          </div>
          <h1 className="text-headline-md text-on-surface">
            결제 승인에 실패했습니다
          </h1>
          <p className="text-body-md text-on-surface-variant">
            {confirmError.message}
          </p>
          {confirmError.code && (
            <span className="px-3 py-1 rounded bg-surface-container font-mono text-code-md text-on-surface-variant">
              {confirmError.code}
            </span>
          )}
          <div className="mt-4 w-full flex flex-col sm:flex-row gap-3">
            <Link
              className="w-full sm:w-1/2 h-11 px-4 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all flex items-center justify-center gap-2 text-label-md font-medium"
              href={`/payment?plan=${retryPlan}`}
            >
              <span>다시 결제 시도하기</span>
            </Link>
            <Link
              className="w-full sm:w-1/2 h-11 px-4 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-all flex items-center justify-center gap-2 text-label-md"
              href="/"
            >
              <span>홈으로 이동</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl mx-auto px-4 py-8">
      <div className="relative">
        <div className="absolute -top-12 -left-12 w-48 h-48 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -right-10 w-44 h-44 bg-surface-container-highest/60 rounded-full blur-2xl pointer-events-none" />

        <div className="relative bg-surface-container-lowest rounded-2xl shadow-xl p-8 sm:p-10 flex flex-col">
          {/* Success Header */}
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-5 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-surface-container-highest animate-ping opacity-30" />
              <div className="relative w-16 h-16 rounded-full bg-surface-container flex items-center justify-center shadow-sm">
                <span className="material-symbols-outlined text-primary text-3xl font-bold">
                  check_circle
                </span>
              </div>
            </div>
            <StatusPill className="mb-3" pulse variant="surface">
              결제 정상 승인
            </StatusPill>
            <h1 className="text-headline-md text-on-surface mb-2">
              결제가 완료되었습니다!
            </h1>
            <p className="text-body-md text-on-surface-variant max-w-md">
              {receipt.planName} 플랜이 즉시 활성화되었습니다. 지금 바로 무제한
              AI 문서 정리와 지식 그래프를 경험해보세요.
            </p>
          </div>

          {/* Receipt Box */}
          <div className="mt-8 bg-surface-container-low rounded-xl p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-4 border-b border-surface-container-high/60">
              <div className="flex flex-col">
                <span className="text-label-sm text-on-surface-variant uppercase tracking-wider">
                  구독 플랜
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-headline-sm text-on-surface">
                    {receipt.planName}
                  </span>
                  <span className="px-2 py-0.5 rounded text-label-sm bg-primary-fixed text-on-primary-fixed">
                    {receipt.billingCycleLabel}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-label-sm text-on-surface-variant">
                  결제 금액
                </span>
                <p className="text-headline-sm text-primary">
                  {formatKrwCurrency(receipt.totalAmountKrw)}{" "}
                  <span className="text-label-sm text-on-surface-variant font-normal">
                    (VAT 포함)
                  </span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-4 pt-1">
              <div className="flex flex-col">
                <span className="text-label-sm text-on-surface-variant">
                  주문 번호
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="font-mono text-code-md text-on-surface select-all">
                    {receipt.orderNumber}
                  </span>
                  <button
                    className="text-secondary hover:text-primary transition-colors cursor-pointer"
                    onClick={handleCopyOrderNumber}
                    title="주문번호 복사"
                    type="button"
                  >
                    <span className="material-symbols-outlined text-sm">
                      {copied ? "done" : "content_copy"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col">
                <span className="text-label-sm text-on-surface-variant">
                  결제 수단
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="text-body-sm text-on-surface font-medium">
                    {receipt.paymentMethodDetail}
                  </span>
                </div>
              </div>

              <div className="flex flex-col">
                <span className="text-label-sm text-on-surface-variant">
                  승인 일시
                </span>
                <span className="text-body-sm text-on-surface mt-0.5">
                  {receipt.approvedAtLabel}
                </span>
              </div>

              <div className="flex flex-col">
                <span className="text-label-sm text-on-surface-variant">
                  다음 결제 예정일
                </span>
                <span className="text-body-sm text-on-surface mt-0.5 font-medium">
                  {receipt.nextBillingDateLabel}{" "}
                  <span className="text-primary">
                    ({formatKrwCurrency(receipt.totalAmountKrw)})
                  </span>
                </span>
              </div>
            </div>

            <div className="mt-2 pt-3 border-t border-surface-container-high/60 flex items-center justify-between text-on-surface-variant text-label-sm">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-base">
                  verified
                </span>
                <span>모든 Pro 전용 플러그인 즉시 동기화 완료</span>
              </div>
              <Link
                className="text-primary font-medium hover:underline"
                href="/dashboard"
              >
                혜택 보기
              </Link>
            </div>
          </div>

          {/* Email Banner */}
          <AlertBanner
            className="mt-4"
            icon="mark_email_read"
            variant="neutral"
          >
            가입하신 이메일(
            <span className="font-medium text-on-surface select-all">
              {receipt.userEmail}
            </span>
            )로 결제 영수증 및 서비스 이용 안내서가 발송되었습니다.
          </AlertBanner>

          {/* Primary Actions */}
          <div className="mt-8 flex flex-col gap-3">
            <Link
              className="w-full h-11 px-4 rounded-lg bg-primary text-on-primary hover:bg-primary-container active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-sm text-label-md font-medium"
              href="/notes"
            >
              <span className="material-symbols-outlined text-lg">
                edit_note
              </span>
              <span>노트 관리 시작하기</span>
              <span className="material-symbols-outlined text-lg">
                arrow_forward
              </span>
            </Link>
            <div className="flex flex-col-reverse sm:flex-row items-center gap-3">
              <button
                className="w-full sm:w-1/2 h-11 px-4 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-label-md cursor-pointer"
                disabled={downloadState === "generating"}
                onClick={handleDownloadReceipt}
                type="button"
              >
                <span className="material-symbols-outlined text-lg">
                  {downloadState === "done" ? "check" : "download"}
                </span>
                <span>
                  {downloadState === "generating"
                    ? "생성 중..."
                    : downloadState === "done"
                      ? "다운로드 완료"
                      : "영수증 다운로드 (PDF)"}
                </span>
              </button>
              <Link
                className="w-full sm:w-1/2 h-11 px-4 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-label-md font-medium"
                href="/dashboard"
              >
                <span>대시보드로 이동</span>
                <span className="material-symbols-outlined text-lg">
                  arrow_forward
                </span>
              </Link>
            </div>
          </div>

          {/* Support Footer */}
          <div className="mt-8 pt-5 border-t border-surface-container-high/40 text-center flex flex-col gap-1.5">
            <p className="text-body-sm text-on-surface-variant">
              결제 관련 문의사항이나 영수증 재발행이 필요하신가요?
            </p>
            <div className="flex items-center justify-center gap-3 text-label-sm text-secondary">
              <a
                className="hover:text-primary transition-colors flex items-center gap-1"
                href="mailto:help@cloudnote.io"
              >
                <span className="material-symbols-outlined text-xs">mail</span>
                help@cloudnote.io
              </a>
              <span className="w-1 h-1 rounded-full bg-outline-variant" />
              <Link
                className="hover:text-primary transition-colors flex items-center gap-1"
                href="/dashboard"
              >
                <span className="material-symbols-outlined text-xs">chat</span>
                1:1 실시간 상담
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
