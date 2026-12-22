import { describe, expect, it } from "vitest";
import { presetRange } from "./period-presets";

describe("presetRange", () => {
  const now = new Date(2026, 0, 15);

  it("bulan ini: tanggal 1 sampai hari ini", () => {
    expect(presetRange("this-month", now)).toEqual({ from: "2026-01-01", to: "2026-01-15" });
  });

  it("bulan lalu: sebulan penuh, melewati pergantian tahun", () => {
    expect(presetRange("last-month", now)).toEqual({ from: "2025-12-01", to: "2025-12-31" });
  });

  it("3 bulan: dua bulan sebelumnya ditambah bulan berjalan", () => {
    expect(presetRange("three-months", now)).toEqual({ from: "2025-11-01", to: "2026-01-15" });
  });
});
