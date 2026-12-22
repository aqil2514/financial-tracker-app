"use client";

import { cn } from "@/lib/utils";

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  fullWidth = false,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  fullWidth?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("bg-muted flex flex-wrap gap-1 rounded-2xl p-1", !fullWidth && "w-fit")}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-10 min-w-20 rounded-xl px-4 text-[13px] font-bold transition-colors",
            fullWidth && "flex-1",
            value === option.value ? "bg-card shadow-sm" : "text-muted-foreground hover:bg-card/60"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
