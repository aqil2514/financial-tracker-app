"use client";

import { cn } from "@/lib/utils";

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="bg-muted flex w-fit flex-wrap gap-1 rounded-2xl p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-10 min-w-20 rounded-xl px-4 text-[13px] font-bold transition-colors",
            value === option.value ? "bg-card shadow-sm" : "text-muted-foreground hover:bg-card/60"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
