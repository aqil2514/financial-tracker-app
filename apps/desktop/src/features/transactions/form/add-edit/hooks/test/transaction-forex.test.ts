import { beforeEach, describe, expect, it, vi } from "vitest";

import { getDb, type Transaction } from "@/lib/db";
import { pushDeleteOnWrite, pushOnWrite } from "@/shared/cloud-sync/push-on-write";
import { balanceOf, createTestDb } from "@/shared/forex/test/sqlite-test-db";
import { getForexRemainingUnit } from "@/shared/forex/forex-holding-math";
import { sellForex } from "@/shared/forex/sell-forex";
import { getTransactionDebtStatus } from "@/shared/debts/use-transaction-debt-status";
import { deleteTransaction } from "@/shared/transactions/delete-transaction";
import type { TransactionFormOutput } from "../../schema";
import { createTransaction } from "../create-transaction";
import { updateTransaction } from "../update-transaction";

// Beli, jual, ubah, dan hapus valas lewat form transaksi umum, di atas SQLite asli dengan semua migrasi.
// `price_per_unit` = kurs.
vi.mock("@/lib/db", async (original) => ({ ...(await original<object>()), getDb: vi.fn() }));
vi.mock("@/shared/cloud-sync/push-on-write", () => ({
  pushOnWrite: vi.fn(),
  pushDeleteOnWrite: vi.fn(),
  pushDeleteTransactionOnWrite: vi.fn(),
}));

let db: ReturnType<typeof createTestDb>["db"];
let sqlite: ReturnType<typeof createTestDb>["sqlite"];

const values = (overrides: Partial<TransactionFormOutput> = {}): TransactionFormOutput => ({
  type: "transfer",
  amount: 0,
  account_id: "kas",
  category_id: null,
  transfer_account_id: null,
  note: "uji",
  description: null,
  date: "2026-12-01T12:00",
  contact_name: null,
  settle_debt_ids: [],
  unit: null,
  price_per_unit: null,
  investment_status: null,
  label_names: [],
  ...overrides,
});

const buy = (unit: number, rate: number, day = 1, overrides: Partial<TransactionFormOutput> = {}) =>
  values({
    transfer_account_id: "usd",
    unit,
    price_per_unit: rate,
    amount: unit * rate,
    date: `2026-12-0${day}T12:00`,
    ...overrides,
  });

const sell = (unit: number, rate: number, day = 2, overrides: Partial<TransactionFormOutput> = {}) =>
  values({
    account_id: "usd",
    transfer_account_id: "kas",
    unit,
    price_per_unit: rate,
    amount: unit * rate,
    date: `2026-12-0${day}T12:00`,
    ...overrides,
  });

const rows = (sql: string) => sqlite.prepare(sql).all() as Record<string, unknown>[];
const stored = (id: string) => sqlite.prepare("SELECT * FROM transactions WHERE id = ?").get(id) as unknown as Transaction;
const sales = () =>
  rows("SELECT unit, rate, average_cost_per_unit AS avg, realized_pl AS pl FROM forex_sales ORDER BY date");
const kas = () => balanceOf(sqlite, "kas");
const usd = () => balanceOf(sqlite, "usd");
const units = () => getForexRemainingUnit(db, "usd");

async function update(id: string, next: TransactionFormOutput) {
  return updateTransaction(stored(id), next, await getTransactionDebtStatus(db, id));
}

const adjustmentIdOf = (saleTransactionId: string) =>
  (
    sqlite
      .prepare("SELECT adjustment_transaction_id AS id FROM forex_sales WHERE transaction_id = ?")
      .get(saleTransactionId) as { id: string }
  ).id;

beforeEach(() => {
  vi.clearAllMocks();
  ({ db, sqlite } = createTestDb());
  vi.mocked(getDb).mockResolvedValue(db);
  sqlite.exec(`
    INSERT INTO accounts (id, name, account_type, initial_balance) VALUES
      ('kas', 'Kas', 'cash', 1000000), ('usd', 'USD', 'forex', 0), ('eur', 'EUR', 'forex', 0),
      ('piutang', 'Piutang', 'debt', 0);
    INSERT INTO forex_accounts (account_id, country, currency) VALUES ('usd', 'AS', 'USD'), ('eur', 'EU', 'EUR');
    INSERT INTO debt_accounts (account_id, direction) VALUES ('piutang', 'receivable');
  `);
});

describe("beli dan jual valas dari form umum", () => {
  it("beli dari kas: nominal = unit × kurs dan riwayat tercatat", async () => {
    const id = await createTransaction(buy(10, 16000, 1, { amount: 1 }));

    expect(stored(id).amount).toBe(160000);
    expect([kas(), usd(), await units()]).toEqual([840000, 160000, 10]);
  });

  it("tanpa kas: pemasukan ke akun valas", async () => {
    await createTransaction(buy(10, 16000, 1, { type: "income", account_id: "usd", transfer_account_id: null }));

    expect([kas(), usd(), await units()]).toEqual([1000000, 160000, 10]);
  });

  it("jual ke kas: modal rata-rata keluar, selisih kurs dicatat di kas", async () => {
    await createTransaction(buy(10, 16000));
    const id = await createTransaction(sell(4, 17000));

    expect(stored(id).amount).toBe(64000);
    expect([kas(), usd(), await units()]).toEqual([908000, 96000, 6]);
    expect(sales()).toEqual([{ unit: 4, rate: 17000, avg: 16000, pl: 4000 }]);
  });

  it.each<[string, TransactionFormOutput, RegExp]>([
    ["jual melebihi unit", sell(11, 17000), /melebihi/],
    ["tanpa unit", buy(0, 16000), /unit/i],
    ["tanpa kurs", buy(1, 0), /kurs/i],
    ["pengeluaran dari akun valas", values({ type: "expense", account_id: "usd", amount: 5 }), /valas/i],
    ["valas ke piutang", sell(1, 17000, 2, { transfer_account_id: "piutang" }), /valas/i],
    ["valas ke valas", sell(1, 17000, 2, { transfer_account_id: "eur" }), /valas/i],
  ])("ditolak tanpa menulis apa pun: %s", async (_name, next, message) => {
    await createTransaction(buy(10, 16000));

    await expect(createTransaction(next)).rejects.toThrow(message);
    expect(rows("SELECT id FROM transactions")).toHaveLength(1);
    expect(await units()).toBe(10);
  });
});

describe("ubah valas dari form umum", () => {
  it("ubah unit dan kurs pembelian menghitung ulang penjualan sesudahnya", async () => {
    const id = await createTransaction(buy(10, 16000));
    await createTransaction(sell(4, 17000));

    await update(id, buy(8, 15000));

    expect(sales()).toEqual([{ unit: 4, rate: 17000, avg: 15000, pl: 8000 }]);
    expect([kas(), usd(), await units()]).toEqual([1000000 - 120000 + 68000, 60000, 4]);
  });

  it.each(["leg transfer", "leg selisih kurs"])("ubah penjualan lewat %s", async (leg) => {
    await createTransaction(buy(10, 16000));
    const id = await createTransaction(sell(4, 17000));

    await update(leg === "leg transfer" ? id : adjustmentIdOf(id), sell(5, 15000));

    expect(sales()).toEqual([{ unit: 5, rate: 15000, avg: 16000, pl: -5000 }]);
    expect([kas(), usd(), await units()]).toEqual([915000, 80000, 5]);
    expect(rows("SELECT id FROM transactions")).toHaveLength(3);
  });

  it("kurs jual jadi sama dengan modal: leg selisih kurs hilang", async () => {
    await createTransaction(buy(10, 16000));
    const id = await createTransaction(sell(4, 17000));
    const adjustmentId = adjustmentIdOf(id);

    await update(id, sell(4, 16000));

    expect(rows("SELECT id FROM transactions")).toHaveLength(2);
    expect([kas(), usd()]).toEqual([904000, 96000]);
    expect(pushDeleteOnWrite).toHaveBeenCalledWith("transactions", adjustmentId, {});
  });

  it("beli diubah jadi pengeluaran biasa: riwayat valas dilepas", async () => {
    const id = await createTransaction(buy(10, 16000));

    await update(id, values({ type: "expense", amount: 5000 }));

    expect([kas(), usd(), await units()]).toEqual([995000, 0, 0]);
    expect(rows("SELECT id FROM forex_purchases")).toHaveLength(0);
  });

  it("pengeluaran biasa diubah jadi beli valas", async () => {
    const id = await createTransaction(values({ type: "expense", amount: 5000 }));

    await update(id, buy(2, 16000));

    expect([kas(), usd(), await units()]).toEqual([968000, 32000, 2]);
  });

  it("mengurangi pembelian di bawah unit terjual ditolak tanpa mengubah apa pun", async () => {
    const id = await createTransaction(buy(10, 16000));
    await createTransaction(sell(4, 17000));

    await expect(update(id, buy(3, 16000))).rejects.toThrow(/terpakai|melebihi/);
    await expect(update(id, values({ type: "expense", amount: 5 }))).rejects.toThrow(/terpakai|melebihi/);
    expect([kas(), usd(), await units()]).toEqual([908000, 96000, 6]);
  });
});

describe("hapus valas", () => {
  it("hapus pembelian lama setelah ada penjualan tidak menyisakan saldo", async () => {
    const first = await createTransaction(buy(10, 16000, 1));
    await createTransaction(sell(10, 17000, 2));
    await createTransaction(buy(10, 18000, 3));

    await deleteTransaction(first);

    expect(await units()).toBe(0);
    expect(usd()).toBe(0);
    expect(sales()).toEqual([{ unit: 10, rate: 17000, avg: 18000, pl: -10000 }]);
    // Kas: 1jt − beli 180rb + hasil jual 170rb.
    expect(kas()).toBe(990000);
    expect(pushOnWrite).toHaveBeenCalledWith("forex_sales", expect.any(String));
  });

  it("hapus penjualan menghitung ulang penjualan sesudahnya", async () => {
    await createTransaction(buy(10, 16000, 1));
    const first = await createTransaction(sell(10, 17000, 2));
    await createTransaction(buy(10, 18000, 3));
    await createTransaction(sell(5, 19000, 4));

    await deleteTransaction(first);

    expect(sales()).toEqual([{ unit: 5, rate: 19000, avg: 17000, pl: 10000 }]);
    expect([await units(), usd()]).toEqual([15, 255000]);
  });

  it("pembelian yang unitnya sudah terjual tetap tidak bisa dihapus", async () => {
    const id = await createTransaction(buy(10, 16000));
    await createTransaction(sell(4, 17000));

    await expect(deleteTransaction(id)).rejects.toThrow(/terpakai/);
  });
});

describe("pembulatan desimal", () => {
  it("jual semua diterima walau jumlah unit desimal tidak pas di biner", async () => {
    await createTransaction(buy(0.7, 16000));
    await createTransaction(buy(0.1, 16000));

    expect(await units()).toBe(0.8);
    await sellForex({ db, forexAccountId: "usd", cashAccountId: "kas", unit: 0.8, rate: 16000, date: "2026-12-05", note: "x" });

    expect(await units()).toBe(0);
    expect(Math.abs(usd())).toBeLessThan(0.001);
  });
});
