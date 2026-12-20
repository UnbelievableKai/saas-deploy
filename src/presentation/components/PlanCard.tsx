import type { ReactNode } from "react";
import type { Plan } from "@/src/domain/entities/Plan";
import { MaterialIcon } from "./MaterialIcon";

interface PlanCardProps {
  plan: Plan;
  priceText: string;
  unitText: string;
  highlighted?: boolean;
  topBadge?: string;
  headerRight?: ReactNode;
  subLabel?: string;
  showFreeDisabledFeature?: boolean;
  action: ReactNode;
  onClick?: () => void;
}

export function PlanCard({
  plan,
  priceText,
  unitText,
  highlighted = false,
  topBadge,
  headerRight,
  subLabel,
  showFreeDisabledFeature = false,
  action,
  onClick,
}: PlanCardProps) {
  const isPro = plan.id === "pro";

  return (
    <div
      className={
        highlighted
          ? "relative bg-surface-container-lowest rounded-xl p-8 flex flex-col justify-between shadow-xl ring-2 ring-primary transition-all"
          : "bg-surface-container-lowest rounded-xl p-8 flex flex-col justify-between shadow-md hover:shadow-lg transition-shadow"
      }
      onClick={onClick}
    >
      {topBadge && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-primary text-on-primary px-4 py-1 rounded-full text-label-sm font-bold shadow-md flex items-center gap-1 whitespace-nowrap">
          <MaterialIcon className="text-[15px]" filled name="stars" />
          <span>{topBadge}</span>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            {subLabel && (
              <span
                className={`text-label-sm uppercase tracking-wider block ${
                  isPro ? "text-primary font-bold" : "text-on-surface-variant"
                }`}
              >
                {subLabel}
              </span>
            )}
            <h3
              className={`text-headline-md font-bold ${
                isPro ? "text-primary" : "text-on-surface"
              }`}
            >
              {plan.name}
            </h3>
          </div>
          {headerRight}
        </div>

        <p className="text-body-sm text-on-surface-variant mb-6">
          {plan.tagline}
        </p>

        <div className="flex items-baseline gap-1 mb-8">
          <span
            className={`text-headline-xl font-extrabold ${
              highlighted ? "text-primary" : "text-on-surface"
            }`}
          >
            {priceText}
          </span>
          <span className="text-body-sm text-on-surface-variant">
            {unitText}
          </span>
        </div>

        <ul className="space-y-3.5 mb-8 text-body-sm text-on-surface">
          {plan.features.map((feature, idx) => (
            <li key={idx} className="flex items-center gap-3">
              <MaterialIcon
                className="text-primary text-[18px]"
                name={isPro && idx === 2 ? "auto_awesome" : "check_circle"}
              />
              <span
                className={
                  isPro && idx === 2 ? "font-semibold text-primary" : undefined
                }
              >
                {feature}
              </span>
            </li>
          ))}
          {showFreeDisabledFeature && plan.id === "free" && (
            <li className="flex items-center gap-3 text-outline">
              <MaterialIcon className="text-[18px]" name="block" />
              <span className="line-through">
                AI 자동 요약 &amp; 키워드 추출
              </span>
            </li>
          )}
        </ul>
      </div>

      {action}
    </div>
  );
}
