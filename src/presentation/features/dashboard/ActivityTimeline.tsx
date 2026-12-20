import Link from "next/link";
import type { ActivityLogItem } from "@/src/domain/entities/Dashboard";

interface ActivityTimelineProps {
  activities: ActivityLogItem[];
}

function getDotClass(eventType: ActivityLogItem["eventType"]): string {
  switch (eventType) {
    case "ai_summary":
      return "bg-primary";
    case "share":
      return "bg-primary-container";
    case "billing":
      return "bg-emerald-600";
    case "security":
      return "bg-outline";
    default:
      return "bg-secondary";
  }
}

function getBadgeClass(eventType: ActivityLogItem["eventType"]): string {
  switch (eventType) {
    case "ai_summary":
      return "bg-tertiary-fixed text-on-tertiary-fixed-variant";
    case "share":
      return "bg-surface-container text-on-secondary-container";
    case "billing":
      return "bg-emerald-50 text-emerald-700";
    case "security":
      return "bg-surface-container-high text-on-surface";
    default:
      return "bg-surface-container text-secondary";
  }
}

export function ActivityTimeline({ activities }: ActivityTimelineProps) {
  return (
    <section className="lg:col-span-8 rounded-xl bg-surface-container-lowest p-space-xl lg:p-space-2xl shadow-sm">
      <div className="flex items-center justify-between mb-space-xl">
        <div>
          <h2 className="text-headline-sm text-on-surface">최근 활동 내역</h2>
          <p className="text-body-sm text-secondary">
            계정 및 문서의 최신 동기화 이벤트 타임라인
          </p>
        </div>
        <Link
          className="text-primary text-label-md hover:underline inline-flex items-center gap-1"
          href="/notes"
        >
          전체 보기
          <span className="material-symbols-outlined text-[14px]">
            arrow_forward
          </span>
        </Link>
      </div>

      {activities.length === 0 ? (
        <div className="py-12 text-center text-body-sm text-secondary">
          아직 기록된 활동 내역이 없습니다. 첫 노트를 작성해보세요!
        </div>
      ) : (
        <div className="relative pl-6 space-y-space-xl before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-surface-container-high">
          {activities.map((activity) => (
            <div
              key={activity.id}
              className="relative flex items-start justify-between gap-space-md group"
            >
              <div
                className={`absolute -left-[27px] top-1.5 w-3 h-3 rounded-full shadow-[0_0_0_4px_#ffffff] ${getDotClass(
                  activity.eventType
                )}`}
              />
              <div className="space-y-0.5">
                <div className="flex items-center gap-space-xs flex-wrap">
                  <span className="text-body-md text-on-surface font-semibold group-hover:text-primary transition-colors">
                    {activity.title}
                  </span>
                  {activity.badgeLabel && (
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold ${getBadgeClass(
                        activity.eventType
                      )}`}
                    >
                      {activity.badgeLabel}
                    </span>
                  )}
                </div>
                {activity.description && (
                  <p className="text-body-sm text-on-surface-variant">
                    {activity.description}
                  </p>
                )}
              </div>
              <span className="font-mono text-code-md text-secondary shrink-0">
                {activity.relativeTime}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
