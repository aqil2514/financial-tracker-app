import { beforeEach, describe, expect, it } from "vitest";
import type { SQLiteDatabase } from "expo-sqlite";
import { createSqliteTestDb } from "@/lib/database/testing/sqlite-test-db";
import type { TransactionFormOutput } from "@/features/transactions/form/schema";
import { createTransaction, updateTransaction } from "@/shared/transactions/save-transaction";
import { deleteTransaction } from "@/shared/transactions/delete-transaction";
import { getForexRemainingUnit, sellForex } from "./index";

// Beli, jual, ubah, dan hapus valas lewat form transaksi umum. `rate` = kurs.
let db: SQLiteDatabase;

const values = (overrides: Partial<TransactionFormOutput> = {}): TransactionFormOutput => ({
  type: "transfer",
  amount: 0,
  account_id: "kas",
  category_id: null,
  transfer_account_id: null,
  note: "uji",
  description: null,
  date: "2026-12-01 12:00:00",
  contact_id: null,
  settle_debt_ids: [],
  label_names: [],
  unit: null,
  rate: null,
  ...overrides,
});

const buy = (unit: number, rate: number, day = 1, overrides: Partial<TransactionFormOutput> = {}) =>
  values({ transfer_account_id: "usd", unit, rate, date: `2026-12-0${day} 12:00:00`, ...overrides });
const sell = (unit: number, rate: number, day = 2, overrides: Partial<TransactionFormOutput> = {}) =>
  values({ account_id: "usd", transfer_account_id: "kas", unit, rate, date: `2026-12-0${day} 12:00:00`, ...overrides });

async function balance(accountId: string): Promise<number> {
  const row = await db.getFirstAsync<{ balance: number }>(
    `SELECT initial_balance
       + COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id = a.id AND type = 'income'), 0)
       - COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id = a.id AND type = 'expense'), 0)
       - COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id = a.id AND type = 'transfer'), 0)
       + COALESCE((SELECT SUM(amount) FROM transactions WHERE transfer_account_id = a.id AND type = 'transfer'), 0) AS balance
     FROM accounts a WHERE a.id = ?`,
    [accountId]
  );
  return row?.balance ?? NaN;
}

const state = async () => [await balance("kas"), await balance("usd"), await getForexRemainingUnit(db, "usd")];
const sales = () =>
  db.getAllAsync("SELECT unit, rate, average_cost_per_unit AS avg, realized_pl AS pl FROM forex_sales ORDER BY date");
const transactionCount = async () =>
  (await db.getAllAsync<{ id: string }>("SELECT id FROM transactions")).length;
const adjustmentIdOf = async (id: string) =>
  (await db.getFirstAsync<{ id: string }>(
    "SELECT adjustment_transaction_id AS id FROM forex_sales WHERE transaction_id = ?",
    [id]
  ))!.id;

beforeEach(async () => {
  db = await createSqliteTestDb();
  await db.runAsync("INSERT INTO accounts (id, name, account_type, initial_balance) VALUES ('kas', 'Kas', 'cash', 1000000)");
  await db.runAsync("INSERT INTO accounts (id, name, account_type) VALUES ('usd', 'USD', 'forex')");
  await db.runAsync("INSERT INTO forex_accounts (account_id, country, currency) VALUES ('usd', 'AS', 'USD')");
});

describe("valas dari form umum", () => {
  it("beli dari kas dan tanpa kas", async () => {
    await createTransaction(db, buy(10, 16000));
    await createTransaction(db, buy(1, 16000, 1, { type: "income", account_id: "usd", transfer_account_id: null }));

    expect(await state()).toEqual([840000, 176000, 11]);
  });

  it("jual ke kas: modal rata-rata keluar, selisih kurs dicatat di kas", async () => {
    await createTransaction(db, buy(10, 16000));
    await createTransaction(db, sell(4, 17000));

    expect(await state()).toEqual([908000, 96000, 6]);
    expect(await sales()).toEqual([{ unit: 4, rate: 17000, avg: 16000, pl: 4000 }]);
  });

  it.each<[string, TransactionFormOutput, RegExp]>([
    ["jual melebihi unit", sell(11, 17000), /melebihi/],
    ["tanpa unit", buy(0, 16000), /unit/i],
    ["pengeluaran dari akun valas", values({ type: "expense", account_id: "usd", amount: 5 }), /valas/i],
  ])("ditolak tanpa menulis apa pun: %s", async (_name, next, message) => {
    await createTransaction(db, buy(10, 16000));

    await expect(createTransaction(db, next)).rejects.toThrow(message);
    expect(await transactionCount()).toBe(1);
  });

  it("ubah pembelian menghitung ulang penjualan sesudahnya", async () => {
    const id = await createTransaction(db, buy(10, 16000));
    await createTransaction(db, sell(4, 17000));

    await updateTransaction(db, id, buy(8, 15000), null);

    expect(await sales()).toEqual([{ unit: 4, rate: 17000, avg: 15000, pl: 8000 }]);
    expect(await state()).toEqual([948000, 60000, 4]);
  });

  it.each(["leg transfer", "leg selisih kurs"])("ubah penjualan lewat %s", async (leg) => {
    await createTransaction(db, buy(10, 16000));
    const id = await createTransaction(db, sell(4, 17000));

    await updateTransaction(db, leg === "leg transfer" ? id : await adjustmentIdOf(id), sell(5, 15000), null);

    expect(await sales()).toEqual([{ unit: 5, rate: 15000, avg: 16000, pl: -5000 }]);
    expect(await state()).toEqual([915000, 80000, 5]);
    expect(await transactionCount()).toBe(3);
  });

  it("beli diubah jadi pengeluaran biasa, lalu sebaliknya", async () => {
    const id = await createTransaction(db, buy(10, 16000));

    await updateTransaction(db, id, values({ type: "expense", amount: 5000 }), null);
    expect(await state()).toEqual([995000, 0, 0]);

    await updateTransaction(db, id, buy(2, 16000), null);
    expect(await state()).toEqual([968000, 32000, 2]);
  });

  it("mengurangi pembelian di bawah unit terjual ditolak tanpa mengubah apa pun", async () => {
    const id = await createTransaction(db, buy(10, 16000));
    await createTransaction(db, sell(4, 17000));

    await expect(updateTransaction(db, id, buy(3, 16000), null)).rejects.toThrow(/terpakai/);
    expect(await state()).toEqual([908000, 96000, 6]);
  });
});

describe("hapus valas", () => {
  it("hapus pembelian lama setelah ada penjualan tidak menyisakan saldo", async () => {
    const first = await createTransaction(db, buy(10, 16000, 1));
    await createTransaction(db, sell(10, 17000, 2));
    await createTransaction(db, buy(10, 18000, 3));

    await deleteTransaction(db, first);

    expect(await state()).toEqual([990000, 0, 0]);
    expect(await sales()).toEqual([{ unit: 10, rate: 17000, avg: 18000, pl: -10000 }]);
  });

  it("hapus penjualan menghitung ulang penjualan sesudahnya", async () => {
    await createTransaction(db, buy(10, 16000, 1));
    const first = await createTransaction(db, sell(10, 17000, 2));
    await createTransaction(db, buy(10, 18000, 3));
    await createTransaction(db, sell(5, 19000, 4));

    await deleteTransaction(db, first);

    expect(await sales()).toEqual([{ unit: 5, rate: 19000, avg: 17000, pl: 10000 }]);
  });
});

describe("pembulatan desimal", () => {
  it("jual semua diterima walau jumlah unit desimal tidak pas di biner", async () => {
    await createTransaction(db, buy(0.7, 16000));
    await createTransaction(db, buy(0.1, 16000));

    await sellForex({ db, forexAccountId: "usd", cashAccountId: "kas", unit: 0.8, rate: 16000, date: "2026-12-05", note: "x" });

    expect(await getForexRemainingUnit(db, "usd")).toBe(0);
  });
});
