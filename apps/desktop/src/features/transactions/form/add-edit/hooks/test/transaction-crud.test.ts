import { beforeEach, describe, expect, it, vi } from "vitest";

import { getDb, type Transaction } from "@/lib/db";
import { balanceOf, createTestDb } from "@/shared/forex/test/sqlite-test-db";
import { getTransactionDebtStatus } from "@/shared/debts/use-transaction-debt-status";
import { deleteTransaction } from "@/shared/transactions/delete-transaction";
import type { TransactionFormOutput } from "../../schema";
import { createTransaction } from "../create-transaction";
import { updateTransaction } from "../update-transaction";

// Simpan, ubah, hapus dari form transaksi umum di atas SQLite asli dengan semua migrasi.
vi.mock("@/lib/db", async (original) => ({ ...(await original<object>()), getDb: vi.fn() }));
vi.mock("@/shared/cloud-sync/push-on-write", () => ({
  pushOnWrite: vi.fn(),
  pushDeleteOnWrite: vi.fn(),
  pushDeleteTransactionOnWrite: vi.fn(),
}));

let db: ReturnType<typeof createTestDb>["db"];
let sqlite: ReturnType<typeof createTestDb>["sqlite"];

const values = (overrides: Partial<TransactionFormOutput> = {}): TransactionFormOutput => ({
  type: "expense",
  amount: 1000,
  account_id: "kas",
  category_id: null,
  transfer_account_id: null,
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

const rows = (sql: string) => sqlite.prepare(sql).all() as Record<string, unknown>[];
const stored = (id: string) => sqlite.prepare("SELECT * FROM transactions WHERE id = ?").get(id) as unknown as Transaction;

async function update(id: string, next: TransactionFormOutput) {
  return updateTransaction(stored(id), next, await getTransactionDebtStatus(db, id));
}

beforeEach(() => {
  ({ db, sqlite } = createTestDb());
  vi.mocked(getDb).mockResolvedValue(db);
  sqlite.exec(`
    INSERT INTO accounts (id, name, account_type, initial_balance) VALUES
      ('kas', 'Kas', 'cash', 100000), ('bank', 'Bank', 'cash', 0), ('piutang', 'Piutang', 'debt', 0),
      ('titip', 'Titipan', 'third_party', 0);
    INSERT INTO debt_accounts (account_id, direction) VALUES ('piutang', 'receivable');
    INSERT INTO categories (id, name, type) VALUES ('gaji', 'Gaji', 'income'), ('makan', 'Makan', 'expense');
  `);
});

describe("simpan, ubah, hapus", () => {
  it("transaksi kas mengubah saldo di tiap langkah", async () => {
    const id = await createTransaction(values({ category_id: "makan" }));
    expect(balanceOf(sqlite, "kas")).toBe(99000);

    await update(id, values({ amount: 2500, category_id: "makan" }));
    expect(balanceOf(sqlite, "kas")).toBe(97500);

    await deleteTransaction(id);
    expect(balanceOf(sqlite, "kas")).toBe(100000);
    expect(rows("SELECT id FROM transactions")).toHaveLength(0);
  });

  it("transfer lalu diubah jadi pengeluaran melepas akun tujuan", async () => {
    const id = await createTransaction(values({ type: "transfer", transfer_account_id: "bank" }));
    expect(balanceOf(sqlite, "bank")).toBe(1000);

    await update(id, values({ category_id: "makan" }));
    expect(balanceOf(sqlite, "bank")).toBe(0);
    expect(stored(id).transfer_account_id).toBeNull();
  });

  it("meminjamkan membuat piutang; hapus pelunasan membukanya lagi", async () => {
    await createTransaction(values({ type: "transfer", transfer_account_id: "piutang", contact_name: "Budi" }));
    const [debt] = rows("SELECT id, type, amount, status FROM debts");
    expect(debt).toMatchObject({ type: "receivable", amount: 1000, status: "ongoing" });

    const payment = await createTransaction(
      values({
        type: "transfer",
        account_id: "piutang",
        transfer_account_id: "kas",
        contact_name: "Budi",
        settle_debt_ids: [debt.id as string],
      })
    );
    expect(rows("SELECT status FROM debts")).toEqual([{ status: "paid" }]);

    await deleteTransaction(payment);
    expect(rows("SELECT status FROM debts")).toEqual([{ status: "ongoing" }]);
    expect(rows("SELECT id FROM debt_payments")).toHaveLength(0);
  });
});

describe("aturan saat simpan dan ubah", () => {
  it.each<[string, Partial<TransactionFormOutput>, RegExp]>([
    ["nominal 0", { amount: 0 }, /Nominal/],
    ["transfer ke akun yang sama", { type: "transfer", transfer_account_id: "kas" }, /berbeda/],
    ["kategori beda tipe", { category_id: "gaji" }, /kategori/i],
    ["pemasukan ke akun titipan", { type: "income", account_id: "titip" }, /titipan/],
    ["transfer ke akun titipan", { type: "transfer", transfer_account_id: "titip" }, /titipan/],
  ])("ditolak tanpa menulis apa pun: %s", async (_name, overrides, message) => {
    await expect(createTransaction(values({ ...overrides, contact_name: "Ani" }))).rejects.toThrow(message);

    expect(rows("SELECT id FROM transactions")).toHaveLength(0);
    expect(rows("SELECT id FROM contacts")).toHaveLength(0);
  });

  it("ubah yang ditolak membiarkan baris lama", async () => {
    const id = await createTransaction(values());

    await expect(update(id, values({ amount: 0 }))).rejects.toThrow(/Nominal/);
    expect(stored(id).amount).toBe(1000);
  });

  it("transaksi milik riwayat titipan tidak bisa diubah dari form umum", async () => {
    sqlite.exec(`
      INSERT INTO contacts (id, name) VALUES ('ani', 'Ani');
      INSERT INTO transactions (id, type, amount, account_id, note, date) VALUES ('f1', 'income', 500, 'titip', 'titip', '2026-12-01');
      INSERT INTO third_party_funds (id, account_id, contact_id, transaction_id, direction, amount, date)
        VALUES ('tp1', 'titip', 'ani', 'f1', 'in', 500, '2026-12-01');
    `);

    await expect(update("f1", values({ type: "income" }))).rejects.toThrow(/Dana Pihak Ketiga/);
    expect(rows("SELECT account_id FROM transactions")).toEqual([{ account_id: "titip" }]);
  });
});
