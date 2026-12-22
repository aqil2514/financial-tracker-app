import { describe, expect, it } from "vitest";
import { toBars } from "./to-bars";

describe("toBars", () => {
  it("menghitung porsi terhadap jumlah dan lebar terhadap yang terbesar", () => {
    const bars = toBars([
      { key: "a", label: "A", total: 750 },
      { key: "b", label: "B", total: 250 },
    ]);
    expect(bars.map((bar) => bar.percent)).toEqual([75, 25]);
    expect(bars[0].width).toBe(100);
    expect(bars[1].width).toBeCloseTo(33.33, 1);
  });

  it("nilai negatif tidak punya batang dan tidak merusak porsi", () => {
    const bars = toBars([
      { key: "a", label: "A", total: 100 },
      { key: "b", label: "B", total: -40 },
    ]);
    expect(bars.map((bar) => bar.percent)).toEqual([100, 0]);
    expect(bars[1].width).toBe(0);
  });

  it("semua nol tidak membagi dengan nol", () => {
    expect(toBars([{ key: "a", label: "A", total: 0 }])[0]).toMatchObject({ percent: 0, width: 0 });
  });
});
