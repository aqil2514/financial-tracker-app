import { describe, expect, it } from "vitest";

import { describeExpenseChange } from "./describe-expense-change";

describe("describeExpenseChange", () => {
  it("menyebut lebih kecil atau lebih besar", () => {
    expect(describeExpenseChange(880, 1000, "November")).toBe(
      "Pengeluaran 12% lebih kecil dari November sampai tanggal yang sama."
    );
    expect(describeExpenseChange(1500, 1000, "November")).toBe(
      "Pengeluaran 50% lebih besar dari November sampai tanggal yang sama."
    );
  });

  it("menyebut sama kalau selisihnya membulat ke 0%", () => {
    expect(describeExpenseChange(1001, 1000, "November")).toBe(
      "Pengeluaran sama dengan November sampai tanggal yang sama."
    );
  });

  it("tidak menampilkan apa pun tanpa data bulan lalu", () => {
    expect(describeExpenseChange(1000, 0, "November")).toBeNull();
  });
});
