interface ProgressBarProps {
  percent: number;
  barColorClass?: string;
  leftLabel: string;
  rightLabel: string;
  rightLabelClass?: string;
}

export function ProgressBar({
  percent,
  barColorClass = "bg-primary",
  leftLabel,
  rightLabel,
  rightLabelClass = "text-on-surface font-semibold",
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, percent));

  return (
    <div className="mt-space-lg pt-space-sm">
      <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
        <div
          className={`${barColorClass} h-2 rounded-full transition-all duration-700`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <div className="flex justify-between items-center mt-2 text-label-sm">
        <span className="text-secondary">{leftLabel}</span>
        <span className={rightLabelClass}>{rightLabel}</span>
      </div>
    </div>
  );
}
