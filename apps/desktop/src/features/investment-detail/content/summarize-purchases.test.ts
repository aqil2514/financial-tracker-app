import { describe, expect, it } from "vitest";
import { summarizePurchases } from "./summarize-purchases";

describe("summarizePurchases", () => {
  it("memisahkan pending, settled, dan yang belum diketahui nilainya", () => {
    expect(
      summarizePurchases([
        { unit: 1, price_per_unit: 100, status: "pending" },
        { unit: 2, price_per_unit: 50, status: "settled" },
        { unit: 3, price_per_unit: null, status: "pending" },
        { unit: null, price_per_unit: null, status: "pending" },
      ])
    ).toEqual({ totalUnit: 6, pending: 100, settled: 100, unvaluedCount: 2 });
  });
});
