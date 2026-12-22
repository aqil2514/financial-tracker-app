import { describe, expect, it } from "vitest";

import { summarizeForex } from "./summarize-forex";

describe("summarizeForex", () => {
  it("menjumlah nilai, modal, dan selisih akun berkurs", () => {
    expect(
      summarizeForex([
        { modal: 4_000_000, unit: 250, rate: 16_500 },
        { modal: 1_100_000, unit: 100, rate: 105.35 },
      ])
    ).toEqual({ value: 4_135_535, modal: 5_100_000, profit: -964_465, unratedCount: 0 });
  });

  it("tidak memasukkan akun tanpa kurs ke total", () => {
    expect(
      summarizeForex([
        { modal: 4_000_000, unit: 250, rate: 16_500 },
        { modal: 900_000, unit: 50, rate: 0 },
      ])
    ).toEqual({ value: 4_125_000, modal: 4_000_000, profit: 125_000, unratedCount: 1 });
  });
});
