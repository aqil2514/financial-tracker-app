import { beforeEach, describe, expect, it } from "vitest";
import type { SQLiteDatabase } from "expo-sqlite";
import { createSqliteTestDb } from "@/lib/database/testing/sqlite-test-db";
import type { TransactionFormOutput } from "@/features/transactions/form/schema";
import { createTransaction, updateTransaction } from "./save-transaction";
import { deleteTransaction } from "./delete-transaction";
import { recordInvestmentPurchase } from "@/shared/investments/record-investment-purchase";
import { recordInvestmentSale } from "@/shared/investments/investment-sale";

// Simpan, ubah, hapus dari form transaksi umum di atas SQLite asli dengan semua migrasi.
let db: SQLiteDatabase;

const values = (overrides: Partial<TransactionFormOutput> = {}): TransactionFormOutput => ({
  type: "expense",
  amount: 1000,
  account_id: "kas",
  category_id: null,
  transfer_account_id: null,
  note: "uji",
  description: null,
  date: "2026-12-24T12:00",
  contact_id: null,
  settle_debt_ids: [],
  label_names: [],
  ...overrides,
});

const rows = <T = Record<string, unknown>>(sql: string) => db.getAllAsync<T>(sql);

beforeEach(async () => {
  db = await createSqliteTestDb();
  await db.execAsync(`
    INSERT INTO accounts (id, name, account_type, initial_balance) VALUES
      ('kas', 'Kas', 'cash', 100000), ('bank', 'Bank', 'cash', 0), ('piutang', 'Piutang', 'debt', 0),
      ('titip', 'Titipan', 'third_party', 0);
    INSERT INTO debt_accounts (account_id, direction) VALUES ('piutang', 'receivable');
    INSERT INTO categories (id, name, type) VALUES ('gaji', 'Gaji', 'income'), ('makan', 'Makan', 'expense');
    INSERT INTO contacts (id, name) VALUES ('budi', 'Budi');
  `);
});

describe("simpan, ubah, hapus", () => {
  it("transaksi kas", async () => {
    const id = await createTransaction(db, values({ category_id: "makan" }));
    expect(await rows("SELECT amount FROM transactions")).toEqual([{ amount: 1000 }]);

    await updateTransaction(db, id, values({ amount: 2500, category_id: "makan" }), null);
    expect(await rows("SELECT amount FROM transactions")).toEqual([{ amount: 2500 }]);

    await deleteTransaction(db, id);
    expect(await rows("SELECT id FROM transactions")).toHaveLength(0);
  });

  it("sisa isian tipe lain tidak ikut tersimpan", async () => {
    const id = await createTransaction(
      db,
      values({ type: "transfer", transfer_account_id: "bank", category_id: "makan" })
    );
    expect(await rows("SELECT category_id FROM transactions")).toEqual([{ category_id: null }]);

    await updateTransaction(db, id, values({ transfer_account_id: "bank", category_id: "makan" }), null);
    expect(await rows("SELECT transfer_account_id FROM transactions")).toEqual([{ transfer_account_id: null }]);
  });

  it("meminjamkan membuat piutang; hapus pelunasan membukanya lagi", async () => {
    await createTransaction(db, values({ type: "transfer", transfer_account_id: "piutang", contact_id: "budi" }));
    const [debt] = await rows<{ id: string }>("SELECT id, type, amount, status FROM debts");
    expect(debt).toMatchObject({ type: "receivable", amount: 1000, status: "ongoing" });

    const payment = await createTransaction(
      db,
      values({
        type: "transfer",
        account_id: "piutang",
        transfer_account_id: "kas",
        contact_id: "budi",
        settle_debt_ids: [debt.id],
      })
    );
    expect(await rows("SELECT status FROM debts")).toEqual([{ status: "paid" }]);

    await deleteTransaction(db, payment);
    expect(await rows("SELECT status FROM debts")).toEqual([{ status: "ongoing" }]);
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
    await expect(createTransaction(db, values(overrides))).rejects.toThrow(message);
    expect(await rows("SELECT id FROM transactions")).toHaveLength(0);
  });

  it("ubah yang ditolak membiarkan baris lama", async () => {
    const id = await createTransaction(db, values());

    await expect(updateTransaction(db, id, values({ amount: 0 }), null)).rejects.toThrow(/Nominal/);
    expect(await rows("SELECT amount FROM transactions")).toEqual([{ amount: 1000 }]);
  });
});

// Akun investasi tidak bisa dipilih di form umum; transaksinya lahir di layar Investasi tapi diubah/dihapus dari sini.
describe("transaksi investasi", () => {
  beforeEach(async () => {
    await db.execAsync(`
      INSERT INTO accounts (id, name, account_type, initial_balance) VALUES ('saham', 'Saham', 'investment', 0);
      INSERT INTO investment_accounts (account_id, unit_label) VALUES ('saham', 'lembar');
    `);
  });

  const buy = () =>
    recordInvestmentPurchase({
      db,
      investmentAccountId: "saham",
      cashAccountId: "kas",
      amount: 1000,
      unit: 10,
      pricePerUnit: 100,
      date: "2026-12-24T12:00",
      note: "beli",
      status: "settled",
    });

  const sale = () =>
    recordInvestmentSale({
      db,
      investmentAccountId: "saham",
      cashAccountId: "kas",
      unit: 4,
      pricePerUnit: 150,
      date: "2026-12-24T12:00",
      status: "settled",
    });

  const edit = values({ type: "transfer", transfer_account_id: "saham", date: "2026-12-25T09:00", note: "revisi" });

  it("ubah transaksi beli: tanggal ikut, unit dan status tetap; hapus membuang pembeliannya", async () => {
    const id = await buy();

    await updateTransaction(db, id, edit, null);
    expect(await rows("SELECT date, unit, status FROM investment_purchases")).toEqual([
      { date: "2026-12-25T09:00", unit: 10, status: "settled" },
    ]);

    await deleteTransaction(db, id);
    expect(await rows("SELECT id FROM investment_purchases")).toHaveLength(0);
  });

  it("hapus pembelian yang unitnya sudah terjual ditolak, tidak ada yang berubah", async () => {
    const id = await buy();
    await sale();

    await expect(deleteTransaction(db, id)).rejects.toThrow(/sudah terjual/);
    expect(await rows("SELECT id FROM investment_purchases")).toHaveLength(1);
    expect(await rows("SELECT id FROM transactions WHERE id = '" + id + "'")).toHaveLength(1);
  });

  it("transaksi penjualan tidak bisa diubah, tapi menghapusnya membuang kedua leg", async () => {
    await buy();
    await sale();
    const [{ transaction_id }] = await rows<{ transaction_id: string }>("SELECT transaction_id FROM investment_sales");

    await expect(updateTransaction(db, transaction_id, values(), null)).rejects.toThrow(/penjualan investasi/);

    await deleteTransaction(db, transaction_id);
    expect(await rows("SELECT id FROM investment_sales")).toHaveLength(0);
    expect(await rows("SELECT id FROM transactions")).toHaveLength(1);
  });
});
