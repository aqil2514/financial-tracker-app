import { useState } from "react";
import { presetRange, type PeriodPreset, type StringRange } from "./period-presets";

export function usePeriodPreset() {
  const [preset, setPreset] = useState<PeriodPreset>("this-month");
  const [range, setRange] = useState<StringRange>(() => presetRange("this-month", new Date()));

  function selectPreset(next: PeriodPreset) {
    setPreset(next);
    // "custom" mempertahankan rentang terakhir sebagai titik awal picker.
    if (next !== "custom") setRange(presetRange(next, new Date()));
  }

  return { preset, range, selectPreset, setRange };
}
