import { endOfMonth, format, startOfMonth, subMonths } from "date-fns";

export type PeriodPreset = "this-month" | "last-month" | "three-months" | "custom";

export type StringRange = { from: string; to: string };

export function toStringRange(from: Date, to: Date): StringRange {
  return { from: format(from, "yyyy-MM-dd"), to: format(to, "yyyy-MM-dd") };
}

export function presetRange(preset: Exclude<PeriodPreset, "custom">, now: Date): StringRange {
  if (preset === "last-month") {
    const month = subMonths(now, 1);
    return toStringRange(startOfMonth(month), endOfMonth(month));
  }
  const monthsBack = preset === "three-months" ? 2 : 0;
  return toStringRange(startOfMonth(subMonths(now, monthsBack)), now);
}
