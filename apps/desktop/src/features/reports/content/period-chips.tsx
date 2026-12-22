"use client";

import { PeriodPicker } from "@/components/query/period-picker";
import { Button } from "@/components/ui/button";
import { toStringRange, type PeriodPreset, type StringRange } from "./period-presets";

const PRESETS: { value: PeriodPreset; label: string }[] = [
  { value: "this-month", label: "Bulan ini" },
  { value: "last-month", label: "Bulan lalu" },
  { value: "three-months", label: "3 bulan" },
  { value: "custom", label: "Pilih tanggal" },
];

export function PeriodChips({
  preset,
  range,
  onPresetChange,
  onRangeChange,
}: {
  preset: PeriodPreset;
  range: StringRange;
  onPresetChange: (preset: PeriodPreset) => void;
  onRangeChange: (range: StringRange) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {PRESETS.map((option) => (
        <Button
          key={option.value}
          type="button"
          variant={preset === option.value ? "default" : "outline"}
          className="rounded-full"
          aria-pressed={preset === option.value}
          onClick={() => onPresetChange(option.value)}
        >
          {option.label}
        </Button>
      ))}
      {preset === "custom" && (
        <PeriodPicker
          value={{ from: new Date(`${range.from}T00:00`), to: new Date(`${range.to}T00:00`) }}
          onChange={(next) => {
            if (next?.from && next.to) onRangeChange(toStringRange(next.from, next.to));
          }}
        />
      )}
    </div>
  );
}
