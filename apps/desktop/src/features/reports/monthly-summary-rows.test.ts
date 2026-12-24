import { describe, expect, it } from "vitest";

import { buildMonthlySummaryRows } from "./monthly-summary-rows";

describe("buildMonthlySummaryRows", () => {
  it("menghasilkan tepat sejumlah bulan yang diminta, lewat batas tahun, bulan kosong diisi 0", () => {
    const rows = buildMonthlySummaryRows(
      [
        { month: "2026-01", type: "income", total: 500 },
        { month: "2025-08", type: "expense", total: 9 },
      ],
      6,
      new Date(2026, 1, 15)
    );

    expect(rows.map((row) => row.month)).toEqual([
      "2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02",
    ]);
    expect(rows[4]).toEqual({ month: "2026-01", income: 500, expense: 0 });
    expect(rows.reduce((sum, row) => sum + row.expense, 0)).toBe(0);
  });
});
