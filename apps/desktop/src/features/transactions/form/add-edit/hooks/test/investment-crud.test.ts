import { beforeEach, describe, expect, it, vi } from "vitest";

import { getDb, type Transaction } from "@/lib/db";
import { balanceOf, createTestDb } from "@/shared/forex/test/sqlite-test-db";
import { getTransactionDebtStatus } from "@/shared/debts/use-transaction-debt-status";
import { deleteTransaction } from "@/shared/transactions/delete-transaction";
import type { TransactionFormOutput } from "../../schema";
import { createTransaction } from "../create-transaction";
import { updateTransaction } from "../update-transaction";

// Beli, jual, hibah, dan write-off dari form transaksi umum: simpan, ubah, hapus di atas SQLite asli.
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
  amount: 1_000_000,
  account_id: "kas",
  category_id: null,
  transfer_account_id: "saham",
  note: "uji",
  description: null,
  date: "2026-12-24T12:00",
  contact_name: null,
  settle_debt_ids: [],
  unit: null,
  price_per_unit: null,
  investment_status: null,
  label_names: [],
  ...overrides,
});

// 100 unit @ 10.000 dari kas, settled.
const settledBuy = (overrides: Partial<TransactionFormOutput> = {}) =>
  values({ unit: 100, price_per_unit: 10_000, investment_status: "settled", ...overrides });

const sell = (overrides: Partial<TransactionFormOutput> = {}) =>
  values({ amount: 1, account_id: "saham", transfer_account_id: "kas", unit: 40, price_per_unit: 12_000, ...overrides });

const direct = (type: "income" | "expense", overrides: Partial<TransactionFormOutput> = {}) =>
  values({ type, account_id: "saham", transfer_account_id: null, ...overrides });

const rows = (sql: string) => sqlite.prepare(sql).all() as Record<string, unknown>[];
const stored = (id: string) => sqlite.prepare("SELECT * FROM transactions WHERE id = ?").get(id) as unknown as Transaction;
const purchases = () => rows("SELECT * FROM investment_purchases ORDER BY rowid");
const sales = () => rows("SELECT * FROM investment_sales ORDER BY rowid");

async function update(id: string, next: TransactionFormOutput) {
  return updateTransaction(stored(id), next, await getTransactionDebtStatus(db, id));
}

beforeEach(() => {
  ({ db, sqlite } = createTestDb());
  vi.mocked(getDb).mockResolvedValue(db);
  sqlite.exec(`
    INSERT INTO accounts (id, name, account_type, initial_balance) VALUES
      ('kas', 'Kas', 'cash', 5000000), ('saham', 'Saham', 'investment', 0);
    INSERT INTO investment_accounts (account_id, unit_label) VALUES ('saham', 'lembar');
  `);
});

describe("beli", () => {
  it("pending tanpa unit, lalu ubah jadi settled, lalu hapus", async () => {
    const id = await createTransaction(values());
    expect(purchases()).toMatchObject([{ status: "pending", unit: null }]);
    expect(balanceOf(sqlite, "saham")).toBe(1_000_000);

    await update(id, settledBuy());
    expect(purchases()).toMatchObject([{ status: "settled", unit: 100, price_per_unit: 10_000 }]);

    await deleteTransaction(id);
    expect(purchases()).toHaveLength(0);
    expect(balanceOf(sqlite, "saham")).toBe(0);
    expect(balanceOf(sqlite, "kas")).toBe(5_000_000);
  });

  it("mengurangi unit di bawah yang sudah terjual ditolak", async () => {
    const id = await createTransaction(settledBuy());
    await createTransaction(sell());

    await expect(update(id, settledBuy({ unit: 39 }))).rejects.toThrow(/sisa unit/);
    expect(purchases()).toMatchObject([{ unit: 100 }]);
  });
});

describe("jual", () => {
  beforeEach(async () => {
    await createTransaction(settledBuy());
  });

  it("untung: nominal dari average cost, penyesuaian masuk kas; hapus mengembalikan semuanya", async () => {
    const id = await createTransaction(sell());
    expect(stored(id).amount).toBe(400_000);
    expect(sales()).toMatchObject([{ realized_pl: 80_000 }]);
    expect(balanceOf(sqlite, "saham")).toBe(600_000);
    expect(balanceOf(sqlite, "kas")).toBe(4_480_000);

    await deleteTransaction(id);
    expect(sales()).toHaveLength(0);
    expect(rows("SELECT id FROM transactions")).toHaveLength(1);
    expect(balanceOf(sqlite, "kas")).toBe(4_000_000);
  });

  it("ubah jadi rugi mengganti penjualan dan penyesuaian lama", async () => {
    const id = await createTransaction(sell());

    await update(id, sell({ unit: 10, price_per_unit: 7_000 }));

    expect(sales()).toMatchObject([{ unit: 10, realized_pl: -30_000 }]);
    expect(rows("SELECT id FROM transactions")).toHaveLength(3);
    expect(balanceOf(sqlite, "kas")).toBe(4_070_000);
  });

  it("melebihi sisa unit ditolak tanpa menulis apa pun", async () => {
    await expect(createTransaction(sell({ unit: 101 }))).rejects.toThrow(/melebihi/);
    expect(rows("SELECT id FROM transactions")).toHaveLength(1);
    expect(sales()).toHaveLength(0);
  });
});

describe("hibah (pembelian langsung)", () => {
  it("nominal 0 boleh: tersimpan settled, bisa diubah dan dihapus", async () => {
    const id = await createTransaction(direct("income", { amount: 0, unit: 10, price_per_unit: 500 }));
    expect(purchases()).toMatchObject([{ status: "settled", unit: 10 }]);
    expect(balanceOf(sqlite, "saham")).toBe(0);

    await update(id, direct("income", { amount: 0, unit: 20, price_per_unit: 500 }));
    expect(purchases()).toMatchObject([{ unit: 20 }]);

    await deleteTransaction(id);
    expect(purchases()).toHaveLength(0);
  });
});

describe("write-off", () => {
  beforeEach(async () => {
    await createTransaction(settledBuy());
  });

  it("nominal dari average cost tanpa menyentuh kas; ubah unit; hapus", async () => {
    const id = await createTransaction(direct("expense", { amount: 1, unit: 30 }));
    expect(stored(id).amount).toBe(300_000);
    expect(sales()).toMatchObject([{ price_per_unit: 0, realized_pl: -300_000 }]);
    expect(balanceOf(sqlite, "kas")).toBe(4_000_000);

    await update(id, direct("expense", { amount: 1, unit: 100 }));
    expect(stored(id).amount).toBe(1_000_000);
    expect(sales()).toMatchObject([{ unit: 100 }]);
    expect(balanceOf(sqlite, "saham")).toBe(0);

    await deleteTransaction(id);
    expect(sales()).toHaveLength(0);
    expect(balanceOf(sqlite, "saham")).toBe(1_000_000);
  });

  it("melebihi sisa unit ditolak", async () => {
    await expect(createTransaction(direct("expense", { amount: 1, unit: 101 }))).rejects.toThrow(/melebihi/);
    expect(sales()).toHaveLength(0);
  });
});
