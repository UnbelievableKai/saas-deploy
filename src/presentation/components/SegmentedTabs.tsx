"use client";

export interface SegmentedTabOption<T extends string> {
  value: T;
  label: string;
  badge?: string;
}

interface SegmentedTabsProps<T extends string> {
  options: ReadonlyArray<SegmentedTabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  fullWidth?: boolean;
  className?: string;
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  fullWidth = false,
  className = "",
}: SegmentedTabsProps<T>) {
  return (
    <div
      className={`p-1 bg-surface-container-low rounded-xl flex items-center ${
        fullWidth ? "w-full" : "inline-flex"
      } ${className}`.trim()}
      role="tablist"
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            aria-selected={isActive}
            className={`${
              fullWidth ? "flex-1 py-2" : "px-space-xl py-space-sm"
            } text-center rounded-lg text-label-md transition-all duration-200 flex items-center justify-center gap-space-xs cursor-pointer ${
              isActive
                ? "bg-surface-container-lowest text-primary font-semibold shadow-sm"
                : "font-medium text-secondary hover:text-on-surface"
            }`}
            onClick={() => onChange(opt.value)}
            role="tab"
            type="button"
          >
            <span>{opt.label}</span>
            {opt.badge && (
              <span className="px-1.5 py-0.5 rounded-full bg-primary-container text-on-primary text-label-sm tracking-wide">
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
