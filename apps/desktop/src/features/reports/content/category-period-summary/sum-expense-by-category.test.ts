import { describe, expect, it } from "vitest";
import { sumExpenseByCategory } from "./sum-expense-by-category";

describe("sumExpenseByCategory", () => {
  it("hanya menjumlah pengeluaran, urut dari yang terbesar", () => {
    expect(
      sumExpenseByCategory([
        { type: "expense", category_id: "a", amount: 10 },
        { type: "income", category_id: "a", amount: 999 },
        { type: "expense", category_id: "b", amount: 50 },
        { type: "expense", category_id: "a", amount: 5 },
      ])
    ).toEqual([
      { categoryId: "b", total: 50 },
      { categoryId: "a", total: 15 },
    ]);
  });
});
