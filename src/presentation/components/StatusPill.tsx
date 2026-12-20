import type { ReactNode } from "react";

type StatusPillVariant = "primary" | "surface" | "success" | "glass" | "error";

interface StatusPillProps {
  variant?: StatusPillVariant;
  pulse?: boolean;
  dotColorClass?: string;
  children: ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<StatusPillVariant, string> = {
  primary: "bg-primary-fixed/50 text-primary",
  surface: "bg-surface-container-low text-on-secondary-container",
  success: "bg-emerald-50 text-emerald-700",
  glass: "bg-white/10 text-surface-container-lowest backdrop-blur-md",
  error: "bg-error-container text-on-error-container",
};

export function StatusPill({
  variant = "surface",
  pulse = false,
  dotColorClass = "bg-primary",
  children,
  className = "",
}: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-label-sm font-semibold ${VARIANT_CLASSES[variant]} ${className}`.trim()}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${dotColorClass} ${
          pulse ? "animate-pulse" : ""
        }`}
      />
      {children}
    </span>
  );
}
