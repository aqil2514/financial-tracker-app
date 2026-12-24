import { describe, expect, it } from "vitest";
import {
  computeAccountBalance,
  listTransactions,
  summarizeCashflow,
  summarizeDebts,
  summarizeThirdParty,
  type Account,
  type Debt,
  type SyncSnapshot,
  type Transaction,
} from "./entities";

const alive = { updatedAt: null, deletedAt: null };

function account(id: string, initialBalance = 0): Account {
  return {
    ...alive,
    id,
    name: id,
    icon: null,
    initialBalance,
    groupId: null,
    description: null,
    isActive: true,
    accountType: "cash",
    color: null,
  };
}

function transaction(overrides: Partial<Transaction> & Pick<Transaction, "id" | "type" | "amount">): Transaction {
  return {
    ...alive,
    categoryId: null,
    accountId: "dompet",
    transferAccountId: null,
    note: "",
    date: "2026-12-10",
    description: null,
    contactId: null,
    source: "manual",
    sourceRef: null,
    isCashNeutral: false,
    ...overrides,
  };
}

function snapshot(overrides: Partial<SyncSnapshot>): SyncSnapshot {
  return {
    checkpoint: "2026-12-24 00:00:00",
    accountGroups: [],
    categories: [],
    contacts: [],
    accounts: [],
    transactions: [],
    debts: [],
    debtPayments: [],
    debtAccounts: [],
    investmentAccounts: [],
    investmentPurchases: [],
    investmentSales: [],
    categoryPeriods: [],
    labels: [],
    transactionLabels: [],
    categoryLabels: [],
    accountLabels: [],
    thirdPartyFunds: [],
    ...overrides,
  };
}

const data = snapshot({
  accounts: [account("dompet", 1000), account("bank")],
  transactions: [
    transaction({ id: "gaji", type: "income", amount: 500, date: "2026-12-01" }),
    transaction({ id: "makan", type: "expense", amount: 200, date: "2026-12-15T12:00", note: "Ketoprak" }),
    transaction({ id: "setor", type: "transfer", amount: 300, transferAccountId: "bank" }),
    transaction({ id: "netral", type: "expense", amount: 50, isCashNeutral: true }),
    transaction({ id: "terhapus", type: "expense", amount: 999, deletedAt: "2026-12-11 00:00:00" }),
  ],
});

describe("computeAccountBalance", () => {
  it("menghitung pemasukan, pengeluaran, dan kedua sisi transfer; baris terhapus diabaikan", () => {
    expect(computeAccountBalance(data, "dompet")).toBe(950);
    expect(computeAccountBalance(data, "bank")).toBe(300);
    expect(computeAccountBalance(data, "tidak-ada")).toBeNull();
  });
});

describe("listTransactions", () => {
  it("menyaring tanggal (termasuk yang berjam) dan teks, terbaru dulu", () => {
    expect(listTransactions(data, { from: "2026-12-10", to: "2026-12-15" }).map((t) => t.id)).toEqual([
      "makan",
      "setor",
      "netral",
    ]);
    expect(listTransactions(data, { query: "ketoprak" }).map((t) => t.id)).toEqual(["makan"]);
  });
});

describe("summarizeCashflow", () => {
  it("tidak menghitung transfer, transaksi kas netral, dan baris terhapus", () => {
    const summary = summarizeCashflow(data);
    expect(summary.income.total).toBe(500);
    expect(summary.expense.total).toBe(200);
  });
});

describe("summarizeDebts", () => {
  it("mengurangi pembayaran dan hanya menghitung yang masih berjalan", () => {
    const debt = (id: string, status: Debt["status"]): Debt => ({
      ...alive,
      id,
      type: "receivable",
      contactId: null,
      amount: 1000,
      accountId: null,
      transactionId: null,
      status,
      note: null,
      date: "2026-12-01",
      source: "manual",
      sourceRef: null,
    });
    const result = summarizeDebts(
      snapshot({
        debts: [debt("jalan", "ongoing"), debt("hapus", "written_off")],
        debtPayments: [
          {
            ...alive,
            id: "bayar",
            debtId: "jalan",
            amount: 400,
            accountId: null,
            transactionId: null,
            note: null,
            date: "2026-12-05",
            source: "manual",
            sourceRef: null,
          },
        ],
      })
    );
    expect(result.receivable).toEqual({ ongoing: 600, count: 1 });
  });
});

describe("summarizeThirdParty", () => {
  it("menjumlah per akun+kontak dan menyembunyikan yang sudah habis", () => {
    const fund = (id: string, contactId: string, direction: "in" | "out", amount: number) => ({
      ...alive,
      id,
      accountId: "bank",
      contactId,
      transactionId: null,
      direction,
      amount,
      date: "2026-12-01",
      note: null,
    });
    const result = summarizeThirdParty(
      snapshot({
        thirdPartyFunds: [
          fund("1", "ani", "in", 700),
          fund("2", "ani", "out", 200),
          fund("3", "budi", "in", 100),
          fund("4", "budi", "out", 100),
        ],
      })
    );
    expect(result).toEqual([expect.objectContaining({ contactId: "ani", remaining: 500 })]);
  });
});
