import type { ReactNode } from "react";
import { MaterialIcon } from "./MaterialIcon";

export type AlertBannerVariant = "error" | "info" | "success" | "neutral";

interface AlertBannerProps {
  variant?: AlertBannerVariant;
  icon?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<AlertBannerVariant, string> = {
  error: "bg-error-container text-on-error-container",
  info: "bg-primary-fixed/70 text-on-primary-fixed",
  success: "bg-primary-fixed text-on-primary-fixed",
  neutral: "bg-surface-container/60 text-on-surface",
};

const DEFAULT_ICONS: Record<AlertBannerVariant, string> = {
  error: "error",
  info: "info",
  success: "mark_email_read",
  neutral: "mark_email_read",
};

export function AlertBanner({
  variant = "info",
  icon,
  children,
  action,
  className = "",
}: AlertBannerProps) {
  const role = variant === "error" ? "alert" : "status";
  const resolvedIcon = icon ?? DEFAULT_ICONS[variant];

  return (
    <div
      className={`p-3 rounded-lg text-body-sm flex flex-wrap items-center justify-between gap-2 ${VARIANT_CLASSES[variant]} ${className}`.trim()}
      role={role}
    >
      <div className="flex items-start gap-2 flex-1 min-w-0">
        <MaterialIcon
          className={`text-[18px] shrink-0 mt-0.5 ${
            variant === "error" ? "" : "text-primary"
          }`}
          name={resolvedIcon}
        />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
