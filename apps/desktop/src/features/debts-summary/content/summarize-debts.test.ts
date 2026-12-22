import { describe, expect, it } from "vitest";
import type { DebtListRow } from "@/shared/debts/use-debts-list";
import { summarizeDebts } from "./summarize-debts";

const debt = (remaining: number, status: string) => ({ remaining, status }) as DebtListRow;

describe("summarizeDebts", () => {
  it("menjumlahkan sisa yang masih berjalan saja", () => {
    expect(
      summarizeDebts([debt(1500, "ongoing"), debt(300, "ongoing"), debt(0, "paid")], [debt(950, "ongoing"), debt(100, "written_off")])
    ).toEqual({ receivable: 1800, payable: 950, net: 850 });
  });

  it("bernilai nol saat data belum ada", () => {
    expect(summarizeDebts(undefined, undefined)).toEqual({ receivable: 0, payable: 0, net: 0 });
  });
});
