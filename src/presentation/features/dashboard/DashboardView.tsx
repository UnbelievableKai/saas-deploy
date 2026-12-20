"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  calculateDaysRemaining,
  calculatePercentage,
  formatKoreanDate,
  type DashboardData,
} from "@/src/domain/entities/Dashboard";
import { formatKrwWon } from "@/src/domain/entities/Plan";
import { AlertBanner } from "@/src/presentation/components/AlertBanner";
import { Modal } from "@/src/presentation/components/Modal";
import { StatusPill } from "@/src/presentation/components/StatusPill";
import { ActivityTimeline } from "./ActivityTimeline";
import { TeamWorkspaceCard } from "./TeamWorkspaceCard";
import { UsageMetricsGrid } from "./UsageMetricsGrid";

interface DashboardViewProps {
  data: DashboardData;
}

export function DashboardView({ data }: DashboardViewProps) {
  const router = useRouter();
  const [cancelAtPeriodEnd, setCancelAtPeriodEnd] = useState(
    data.subscription.cancelAtPeriodEnd ?? false
  );
  const [paymentMethodLabel, setPaymentMethodLabel] = useState(
    data.subscription.paymentMethodLabel
  );
  const [paymentMethodLast4, setPaymentMethodLast4] = useState(
    data.subscription.paymentMethodLast4
  );
  const [nextBillingAt, setNextBillingAt] = useState(
    data.subscription.nextBillingAt
  );
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);

  const daysRemaining = calculateDaysRemaining(nextBillingAt);
  const storagePercent = calculatePercentage(
    data.usage.storageUsedBytes,
    data.usage.storageLimitBytes
  );
  const dashOffset = Math.round(88 - (88 * storagePercent) / 100);
  const isAnnual = data.subscription.billingCycle === "annual";
  const isPaidPlan =
    data.subscription.planId === "pro" ||
    data.subscription.planId === "enterprise";
  const nextBillingLabel = formatKoreanDate(nextBillingAt);

  async function handleConfirmCancel() {
    setIsCanceling(true);
    setCancelError(null);

    try {
      const response = await fetch("/api/payments/billing/cancel", {
        method: "POST",
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        nextBillingAtIso?: string | null;
        message?: string;
      };

      if (!response.ok || !payload.ok) {
        setCancelError(
          payload.message ??
            "구독 취소 처리 중 오류가 발생했습니다. 다시 시도해주세요."
        );
        return;
      }

      const resolvedNextBillingAt =
        payload.nextBillingAtIso ?? nextBillingAt;
      setCancelAtPeriodEnd(true);
      setPaymentMethodLabel(null);
      setPaymentMethodLast4(null);
      setNextBillingAt(resolvedNextBillingAt);
      setIsCancelModalOpen(false);
      setCancelNotice(
        `구독이 취소되고 빌링키가 삭제되었습니다. ${formatKoreanDate(resolvedNextBillingAt)} 전까지 현재 플랜 권한이 그대로 유지됩니다.`
      );
      router.refresh();
    } catch {
      setCancelError(
        "서버와 통신하지 못했습니다. 잠시 후 다시 시도해주세요."
      );
    } finally {
      setIsCanceling(false);
    }
  }

  return (
    <div className="w-full max-w-[1400px] mx-auto px-margin-tablet lg:px-margin-desktop py-space-xl flex flex-col gap-space-xl">
      {!data.isAuthenticated && (
        <AlertBanner
          action={
            <Link
              className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-label-sm font-semibold hover:bg-primary-container transition-colors"
              href="/auth"
            >
              로그인하기
            </Link>
          }
          className="rounded-xl px-4 py-3"
          variant="info"
        >
          현재 비로그인 미리보기 데이터입니다. 로그인하면 내 Supabase 계정
          데이터와 실시간 연동됩니다.
        </AlertBanner>
      )}

      {cancelNotice && (
        <AlertBanner className="rounded-xl px-4 py-3" variant="info">
          {cancelNotice}
        </AlertBanner>
      )}

      {/* Top Level Minimalist Indicator Bar */}
      <div className="flex flex-wrap items-center justify-between gap-space-md text-on-surface-variant">
        <div className="flex items-center gap-space-sm text-label-md">
          <span className="text-secondary font-medium">계정</span>
          <span className="material-symbols-outlined text-[14px]">
            chevron_right
          </span>
          <span className="text-on-surface font-semibold">
            구독 관리 및 플랜
          </span>
        </div>
        <div className="flex items-center gap-space-md">
          <StatusPill pulse variant="surface">
            실시간 클라우드 동기화 완료
          </StatusPill>
          <span className="font-mono text-code-md text-secondary">
            {data.workspaceRegion}
          </span>
        </div>
      </div>

      {/* 1. Top Welcome Banner */}
      <section className="relative overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm p-space-xl lg:p-space-2xl">
        <div className="absolute -right-20 -top-20 w-96 h-96 rounded-full bg-gradient-to-br from-primary/10 via-primary-container/5 to-transparent blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 -bottom-24 w-80 h-80 rounded-full bg-surface-container-high/40 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-space-xl">
          <div className="space-y-space-sm max-w-2xl">
            <div className="inline-flex items-center gap-space-xs text-label-sm uppercase tracking-wider text-primary font-bold">
              <span className="material-symbols-outlined text-[16px]">
                verified
              </span>
              Workspace {data.subscription.planId.toUpperCase()} Active
            </div>
            <h1 className="text-headline-xl text-on-surface tracking-tight">
              안녕하세요, {data.user.fullName}님! 👋
            </h1>
            <p className="text-body-lg text-on-surface-variant leading-relaxed">
              현재{" "}
              <span className="text-primary font-semibold">
                {data.subscription.planName}(
                {isAnnual ? "연간 구독" : "월간 구독"})
              </span>
              을 이용 중입니다.
              {daysRemaining !== null && (
                <>
                  {" "}
                  {cancelAtPeriodEnd
                    ? "이용 만료 예정일까지 "
                    : "다음 정기 결제일까지 "}
                  <strong className="text-on-surface font-semibold text-headline-sm">
                    {daysRemaining}일
                  </strong>{" "}
                  남았습니다.
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-space-md shrink-0">
            <Link
              className="group relative inline-flex items-center gap-space-sm px-space-xl h-11 rounded-lg bg-surface-container text-on-surface text-label-md hover:bg-surface-container-high transition-all shadow-sm"
              href="/notes?new=1"
            >
              <span className="material-symbols-outlined text-[20px] text-primary group-hover:scale-110 transition-transform">
                edit_document
              </span>
              새 노트 작성
            </Link>
            <Link
              className="inline-flex items-center gap-space-sm px-space-xl h-11 rounded-lg bg-primary-container text-on-primary text-label-md hover:bg-primary transition-all shadow-md"
              href="/payment"
            >
              <span className="material-symbols-outlined text-[18px]">
                rocket_launch
              </span>
              플랜 업그레이드
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Bento Grid: Subscription Details & Plan Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl">
        {/* Subscription Details Card (Col 7) */}
        <section className="lg:col-span-7 flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-xl lg:p-space-2xl shadow-sm">
          <div>
            <div className="flex items-center justify-between gap-space-md pb-space-lg mb-space-lg bg-surface-container-low/40 -mx-space-xl -mt-space-xl p-space-xl rounded-t-xl">
              <div className="flex items-center gap-space-md">
                <div className="w-12 h-12 rounded-lg bg-primary-fixed flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[28px]">
                    stars
                  </span>
                </div>
                <div>
                  <span className="text-label-sm uppercase tracking-wider text-secondary">
                    현재 적용 중인 플랜
                  </span>
                  <div className="flex items-center gap-space-sm mt-0.5">
                    <h2 className="text-headline-md text-on-surface">
                      {data.subscription.planName}
                    </h2>
                    {cancelAtPeriodEnd ? (
                      <StatusPill
                        dotColorClass="bg-amber-500"
                        variant="surface"
                      >
                        해지 예정
                      </StatusPill>
                    ) : (
                      <StatusPill
                        dotColorClass="bg-emerald-500"
                        variant="success"
                      >
                        활성 (Active)
                      </StatusPill>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span className="text-label-sm text-secondary block">
                  이용 주기
                </span>
                <span className="text-label-md font-semibold text-primary">
                  {isAnnual ? "연간 플랜 (2개월 무료)" : "월간 정기 결제"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-space-lg gap-x-space-xl py-space-sm">
              <div className="space-y-1">
                <span className="text-label-sm text-secondary flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">
                    payments
                  </span>
                  결제 금액
                </span>
                <div className="flex items-baseline gap-space-xs">
                  <span className="text-headline-sm text-on-surface font-bold">
                    월 {formatKrwWon(data.subscription.monthlyPriceKrw)}
                  </span>
                  {isAnnual && data.subscription.annualPriceKrw > 0 && (
                    <span className="text-body-sm text-secondary">
                      (연 {formatKrwWon(data.subscription.annualPriceKrw)} 일시불)
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-label-sm text-secondary flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">
                    event_repeat
                  </span>
                  {cancelAtPeriodEnd ? "이용 만료 예정일" : "다음 결제일"}
                </span>
                <div className="text-body-lg text-on-surface font-semibold">
                  {nextBillingLabel}
                </div>
                <span className="text-label-sm text-primary">
                  {cancelAtPeriodEnd
                    ? "자동 갱신 중단 (만료 전까지 이용 가능)"
                    : nextBillingAt
                      ? "자동 갱신 예정"
                      : "무료 플랜 이용 중"}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-label-sm text-secondary flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">
                    credit_card
                  </span>
                  등록된 결제 수단
                </span>
                <div className="flex items-center gap-space-sm mt-0.5">
                  <div className="px-2 py-1 rounded bg-surface-container font-mono text-code-md text-on-surface font-medium">
                    {paymentMethodLabel ?? "미등록"}
                  </div>
                  {paymentMethodLast4 && (
                    <span className="font-mono text-code-md text-on-surface-variant tracking-wider">
                      •••• {paymentMethodLast4}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-label-sm text-secondary flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">
                    receipt_long
                  </span>
                  세금계산서 및 영수증
                </span>
                <Link
                  className="inline-flex items-center gap-1 text-label-md text-primary hover:underline pt-0.5"
                  href="/payment/done"
                >
                  최근 발행 내역 보기
                  <span className="material-symbols-outlined text-[14px]">
                    arrow_outward
                  </span>
                </Link>
              </div>
            </div>
          </div>

          <div className="pt-space-xl mt-space-xl flex flex-wrap items-center justify-between gap-space-md bg-surface-container-low/20 -mx-space-xl -mb-space-xl p-space-xl rounded-b-xl">
            <div className="text-secondary text-body-sm flex items-center gap-space-xs">
              <span className="material-symbols-outlined text-[16px]">
                info
              </span>
              {cancelAtPeriodEnd
                ? `${nextBillingLabel} 전까지 현재 플랜 권한이 유지됩니다.`
                : "구독 해지 시 빌링키가 삭제되며 다음 결제일 전까지 혜택이 유지됩니다."}
            </div>
            <div className="flex items-center gap-space-sm">
              {isPaidPlan && !cancelAtPeriodEnd && (
                <button
                  className="px-space-lg h-9 rounded-lg bg-surface-container-low text-secondary text-label-md hover:bg-error-container hover:text-on-error-container transition-colors flex items-center cursor-pointer"
                  onClick={() => {
                    setCancelError(null);
                    setIsCancelModalOpen(true);
                  }}
                  type="button"
                >
                  구독 취소
                </button>
              )}
              <Link
                className="px-space-xl h-9 rounded-lg bg-surface-container-highest text-on-surface text-label-md hover:bg-secondary-container transition-colors flex items-center"
                href="/payment"
              >
                {cancelAtPeriodEnd ? "다시 구독하기" : "플랜 변경"}
              </Link>
            </div>
          </div>
        </section>

        {/* Plan Highlights Card (Col 5) */}
        <section className="lg:col-span-5 flex flex-col justify-between rounded-xl bg-gradient-to-br from-surface-container-low via-surface-container-lowest to-surface-container p-space-xl shadow-sm relative overflow-hidden">
          <div className="space-y-space-md">
            <div className="flex items-center justify-between">
              <span className="text-label-sm uppercase tracking-wider text-secondary font-bold">
                Pro 멤버십 혜택
              </span>
              <span className="material-symbols-outlined text-primary text-[22px]">
                workspace_premium
              </span>
            </div>
            <div className="space-y-space-md pt-space-xs">
              <div className="flex items-start gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[18px] mt-0.5">
                  check_circle
                </span>
                <div>
                  <p className="text-label-md text-on-surface font-semibold">
                    AI 오토 서머리 150회 매월 충전
                  </p>
                  <p className="text-body-sm text-on-surface-variant">
                    긴 회의록과 기술 문서를 한 줄로 자동 요약
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[18px] mt-0.5">
                  check_circle
                </span>
                <div>
                  <p className="text-label-md text-on-surface font-semibold">
                    100 GB 대용량 클라우드 드라이브
                  </p>
                  <p className="text-body-sm text-on-surface-variant">
                    고해상도 이미지, 첨부 PDF 무제한 인덱싱
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[18px] mt-0.5">
                  check_circle
                </span>
                <div>
                  <p className="text-label-md text-on-surface font-semibold">
                    무제한 지식 그래프 (Knowledge Graph)
                  </p>
                  <p className="text-body-sm text-on-surface-variant">
                    아이디어 간 양방향 백링크 시각화 분석
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-space-lg p-space-md rounded-lg bg-surface-container-lowest shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-space-md">
              <div className="relative w-11 h-11 flex items-center justify-center">
                <svg
                  className="w-11 h-11 transform -rotate-90"
                  viewBox="0 0 36 36"
                >
                  <circle
                    className="stroke-surface-container-high"
                    cx="18"
                    cy="18"
                    fill="none"
                    r="14"
                    strokeWidth="3"
                  />
                  <circle
                    className="stroke-primary"
                    cx="18"
                    cy="18"
                    fill="none"
                    r="14"
                    strokeDasharray="88"
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                    strokeWidth="3"
                  />
                </svg>
                <span className="absolute text-label-sm font-bold text-on-surface">
                  {storagePercent}%
                </span>
              </div>
              <div>
                <span className="text-label-sm text-secondary block">
                  전체 리소스 사용량
                </span>
                <span className="text-body-sm text-on-surface font-semibold">
                  균형잡힌 자원 분배 유지 중
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-secondary text-[18px]">
              speed
            </span>
          </div>
        </section>
      </div>

      {/* 3. Usage Metrics Grid */}
      <UsageMetricsGrid usage={data.usage} />

      {/* 4. Recent Activities Timeline & Workspace Team Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-start">
        <ActivityTimeline activities={data.activities} />
        <TeamWorkspaceCard members={data.members} />
      </div>

      {/* Subscription Cancel Confirmation Dialog */}
      <Modal
        footer={
          <>
            <button
              className="px-4 h-10 rounded-lg bg-surface-container text-on-surface text-label-md hover:bg-surface-container-high transition-colors cursor-pointer"
              disabled={isCanceling}
              onClick={() => setIsCancelModalOpen(false)}
              type="button"
            >
              유지하기
            </button>
            <button
              className="px-4 h-10 rounded-lg bg-error text-on-error text-label-md font-semibold hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
              disabled={isCanceling}
              onClick={handleConfirmCancel}
              type="button"
            >
              {isCanceling ? "취소 처리 중..." : "구독 취소 확정"}
            </button>
          </>
        }
        isOpen={isCancelModalOpen}
        maxWidthClass="max-w-md"
        onClose={() => {
          if (!isCanceling) setIsCancelModalOpen(false);
        }}
        title="정말로 구독을 취소하시겠습니까?"
        titleIcon="warning"
      >
        <div className="space-y-3 text-body-md text-on-surface-variant">
          <p className="text-on-surface font-medium">
            {data.subscription.planName} 정기 구독 해지를 진행하면 아래 사항이
            적용됩니다.
          </p>
          <ul className="space-y-2 text-body-sm list-disc pl-5">
            <li>
              등록된 자동결제 카드의{" "}
              <strong className="text-on-surface">빌링키가 즉시 삭제</strong>되어
              다음 결제일에 추가 결제가 발생하지 않습니다.
            </li>
            <li>
              현재 유료 플랜 및 노트 관리 권한은{" "}
              <strong className="text-on-surface">
                다음 결제 예정일({nextBillingLabel}) 전까지
              </strong>{" "}
              그대로 유지됩니다.
            </li>
          </ul>

          {cancelError && (
            <AlertBanner className="mt-2" variant="error">
              {cancelError}
            </AlertBanner>
          )}
        </div>
      </Modal>
    </div>
  );
}
