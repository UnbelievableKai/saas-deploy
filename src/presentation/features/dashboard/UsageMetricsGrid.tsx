import {
  calculatePercentage,
  formatBytesToGb,
  type DashboardUsage,
} from "@/src/domain/entities/Dashboard";
import { MaterialIcon } from "@/src/presentation/components/MaterialIcon";
import { ProgressBar } from "@/src/presentation/components/ProgressBar";

interface UsageMetricsGridProps {
  usage: DashboardUsage;
}

export function UsageMetricsGrid({ usage }: UsageMetricsGridProps) {
  const storagePercent = calculatePercentage(
    usage.storageUsedBytes,
    usage.storageLimitBytes
  );
  const storageUsedGb = formatBytesToGb(usage.storageUsedBytes);
  const storageLimitGb = usage.storageLimitBytes
    ? formatBytesToGb(usage.storageLimitBytes)
    : null;
  const storageFreeGb =
    usage.storageLimitBytes !== null
      ? formatBytesToGb(
          Math.max(0, usage.storageLimitBytes - usage.storageUsedBytes)
        )
      : null;

  const aiPercent = calculatePercentage(
    usage.aiSummaryUsed,
    usage.aiSummaryLimit
  );
  const aiRemaining =
    usage.aiSummaryLimit !== null
      ? Math.max(0, usage.aiSummaryLimit - usage.aiSummaryUsed)
      : null;

  const notePercent =
    usage.maxNotes !== null
      ? calculatePercentage(usage.noteCount, usage.maxNotes)
      : 100;

  return (
    <div>
      <div className="flex items-center justify-between mb-space-md">
        <div>
          <h2 className="text-headline-sm text-on-surface">사용량 통계</h2>
          <p className="text-body-sm text-secondary">
            현재 구독 주기 동안 활성화된 자원 소모 현황
          </p>
        </div>
        <span className="text-label-sm text-secondary">실시간 집계 기준</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-lg">
        {/* Metric Card 1: 노트 용량 */}
        <div className="group p-space-lg rounded-xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-secondary mb-space-sm">
              <span className="text-label-sm uppercase tracking-wider font-semibold">
                노트 용량
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
                <MaterialIcon className="text-[18px]" name="sticky_note_2" />
              </div>
            </div>
            <div className="flex items-baseline gap-space-xs mb-1">
              <span className="text-headline-lg text-on-surface font-bold">
                {usage.noteCount}
              </span>
              <span className="text-body-sm text-secondary font-medium">
                / {usage.maxNotes ? `${usage.maxNotes}개` : "무제한"}
              </span>
            </div>
            <p className="text-body-sm text-primary font-medium flex items-center gap-1">
              <MaterialIcon className="text-[14px]" name="trending_up" />
              이달 {usage.monthlyNewNotes}개 신규 생성
            </p>
          </div>
          <ProgressBar
            barColorClass="bg-primary"
            leftLabel={usage.maxNotes ? "기본 저장소" : "제한 없는 저장소"}
            percent={notePercent}
            rightLabel={
              usage.maxNotes ? `${notePercent}% 사용` : "무제한 이용"
            }
            rightLabelClass="text-primary font-semibold"
          />
        </div>

        {/* Metric Card 2: 클라우드 드라이브 */}
        <div className="group p-space-lg rounded-xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-secondary mb-space-sm">
              <span className="text-label-sm uppercase tracking-wider font-semibold">
                클라우드 드라이브
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
                <MaterialIcon className="text-[18px]" name="cloud_sync" />
              </div>
            </div>
            <div className="flex items-baseline gap-space-xs mb-1">
              <span className="text-headline-lg text-on-surface font-bold">
                {storageUsedGb}
              </span>
              <span className="text-body-sm text-secondary font-medium">
                GB / {storageLimitGb ? `${storageLimitGb} GB` : "무제한"}
              </span>
            </div>
            <p className="text-body-sm text-secondary">
              {storageFreeGb
                ? `총 ${storageFreeGb} GB의 가용 여유 공간`
                : "무제한 전용 스토리지 활성화"}
            </p>
          </div>
          <ProgressBar
            barColorClass="bg-primary-container"
            leftLabel={`${storagePercent}% 사용 중`}
            percent={storagePercent}
            rightLabel={storageLimitGb ? `${storageLimitGb} GB 한도` : "무제한"}
          />
        </div>

        {/* Metric Card 3: AI 스마트 요약 */}
        <div className="group p-space-lg rounded-xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-secondary mb-space-sm">
              <span className="text-label-sm uppercase tracking-wider font-semibold">
                AI 스마트 요약
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
                <MaterialIcon className="text-[18px]" name="auto_awesome" />
              </div>
            </div>
            <div className="flex items-baseline gap-space-xs mb-1">
              <span className="text-headline-lg text-on-surface font-bold">
                {usage.aiSummaryUsed}
              </span>
              <span className="text-body-sm text-secondary font-medium">
                회 /{" "}
                {usage.aiSummaryLimit !== null
                  ? `${usage.aiSummaryLimit}회 완료`
                  : "무제한"}
              </span>
            </div>
            <p className="text-body-sm text-secondary flex items-center gap-1">
              <MaterialIcon className="text-[14px]" name="refresh" />
              매월 1일 사용량 자동 리셋
            </p>
          </div>
          <ProgressBar
            barColorClass="bg-tertiary-container"
            leftLabel={
              aiRemaining !== null
                ? `${aiPercent}% 소진 (잔여 ${aiRemaining}회)`
                : "무제한 이용"
            }
            percent={aiPercent}
            rightLabel={`다음 갱신: ${usage.aiSummaryResetDateLabel}`}
            rightLabelClass="text-tertiary font-semibold"
          />
        </div>
      </div>
    </div>
  );
}
