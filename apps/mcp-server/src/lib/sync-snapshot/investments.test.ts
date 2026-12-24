import { describe, expect, it } from "vitest";
import {
  getAverageCostPerUnit,
  getInvestmentHolding,
  getRemainingUnit,
  listInvestmentDetail,
  summarizeInvestments,
  type Account,
  type InvestmentPurchase,
  type InvestmentSale,
  type SyncSnapshot,
  type Transaction,
} from "./entities";

// Angka yang ditampilkan get_investment_summary / get_investment_detail.

const alive = { updatedAt: null, deletedAt: null };
const deleted = { deletedAt: "2026-12-11 00:00:00" };

const account = { ...alive, id: "saham", name: "Saham", initialBalance: 0 } as Account;

const purchase = (overrides: Partial<InvestmentPurchase>) =>
  ({ ...alive, accountId: "saham", unit: 100, pricePerUnit: 10_000, status: "settled", ...overrides }) as InvestmentPurchase;

const sale = (overrides: Partial<InvestmentSale>) =>
  ({ ...alive, accountId: "saham", unit: 10, realizedPl: 0, status: "settled", ...overrides }) as InvestmentSale;

function snapshot(overrides: Partial<SyncSnapshot> = {}): SyncSnapshot {
  return {
    checkpoint: "2026-12-24 00:00:00",
    accounts: [account],
    transactions: [
      { ...alive, id: "beli", type: "transfer", amount: 3_000_000, accountId: "kas", transferAccountId: "saham" } as Transaction,
    ],
    investmentAccounts: [{ ...alive, accountId: "saham", unitLabel: "lembar", currentMarketValue: 3_600_000 }],
    investmentPurchases: [purchase({ id: "p1" }), purchase({ id: "p2", pricePerUnit: 20_000 })],
    investmentSales: [],
    ...overrides,
  } as SyncSnapshot;
}

describe("average cost dan sisa unit", () => {
  const data = snapshot({
    investmentPurchases: [
      purchase({ id: "p1" }),
      purchase({ id: "p2", pricePerUnit: 20_000 }),
      purchase({ id: "pending", unit: 50, pricePerUnit: 99_000, status: "pending" }),
      purchase({ id: "hapus", pricePerUnit: 1, ...deleted }),
      purchase({ id: "lain", accountId: "emas" }),
    ],
    investmentSales: [
      sale({ id: "s1", unit: 30 }),
      sale({ id: "s2", unit: 20, status: "pending", realizedPl: null }),
      sale({ id: "s3", unit: 99, ...deleted }),
    ],
  });

  it("average cost hanya dari pembelian settled yang hidup", () => {
    expect(getAverageCostPerUnit(data, "saham")).toBe(15_000);
    expect(getAverageCostPerUnit(data, "tidak-ada")).toBe(0);
  });

  it("sisa unit: pembelian settled dikurangi penjualan pending dan settled", () => {
    expect(getRemainingUnit(data, "saham")).toBe(150);
  });

  it("riwayat hanya baris hidup milik akun itu", () => {
    const { purchases, sales } = listInvestmentDetail(data, "saham");
    expect(purchases.map((p) => p.id)).toEqual(["p1", "p2", "pending"]);
    expect(sales.map((s) => s.id)).toEqual(["s1", "s2"]);
  });
});

describe("holding dan ringkasan", () => {
  it("sebelum ada penjualan: modal, nilai pasar, dan unrealized P/L", () => {
    expect(getInvestmentHolding(snapshot(), "saham")).toMatchObject({
      balance: 3_000_000,
      marketValue: 3_600_000,
      unrealizedPl: 600_000,
      unrealizedPlPercent: 20,
      totalUnit: 200,
      averageCost: 15_000,
      remainingUnit: 200,
    });
  });

  it("akun tanpa data investasi: null", () => {
    expect(getInvestmentHolding(snapshot(), "kas")).toBeNull();
  });

  it("realized P/L hanya dari penjualan settled yang hidup, untung dan rugi dijumlahkan", () => {
    const data = snapshot({
      investmentSales: [
        sale({ id: "untung", realizedPl: 80_000 }),
        sale({ id: "rugi", realizedPl: -30_000 }),
        sale({ id: "pending", status: "pending", realizedPl: null }),
        sale({ id: "hapus", realizedPl: 999, ...deleted }),
      ],
    });

    const result = summarizeInvestments(data);
    expect(result.totalRealizedPl).toBe(50_000);
    expect(result.totalUnrealizedPl).toBe(600_000);
    expect(result.accounts).toMatchObject([{ accountName: "Saham", unitLabel: "lembar" }]);
  });
});
