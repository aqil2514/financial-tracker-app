import type { SQLiteDatabase } from "expo-sqlite";
import { generateId } from "@/lib/database/generate-id";
import { TransactionRuleError } from "@/shared/transactions/assert-transaction-rules";
import { getForexRemainingUnit, roundUnit } from "./forex-holding-math";
import { recalculateForexSales } from "./recalculate-forex-sales";

// Beli/jual valas lewat form transaksi umum. Port dari desktop (shared/forex/forex-transaction.ts).
export type ForexKind = "purchase" | "sale";

export type ForexRecord = {
  kind: ForexKind;
  id: string;
  accountId: string;
  unit: number;
  rate: number;
  // Transaksi utama. Untuk penjualan bisa beda dari transaksi yang dibuka (leg selisih kurs).
  transactionId: string;
  adjustmentTransactionId: string | null;
};

type ForexValues = {
  type: "income" | "expense" | "transfer";
  account_id: string;
  transfer_account_id: string | null;
  date: string;
  unit?: number | null;
  rate?: number | null;
};

type RecordRow = {
  id: string;
  account_id: string;
  unit: number;
  rate: number;
  transaction_id: string;
  adjustment_transaction_id: string | null;
};

export async function findForexRecord(db: SQLiteDatabase, transactionId: string): Promise<ForexRecord | null> {
  const purchase = await db.getFirstAsync<RecordRow>(
    `SELECT id, account_id, unit, rate, transaction_id, NULL AS adjustment_transaction_id
     FROM forex_purchases WHERE transaction_id = ?`,
    [transactionId]
  );
  const row =
    purchase ??
    (await db.getFirstAsync<RecordRow>(
      `SELECT id, account_id, unit, rate, transaction_id, adjustment_transaction_id
       FROM forex_sales WHERE transaction_id = ? OR adjustment_transaction_id = ?`,
      [transactionId, transactionId]
    ));
  if (!row) return null;
  return {
    kind: purchase ? "purchase" : "sale",
    id: row.id,
    accountId: row.account_id,
    unit: row.unit,
    rate: row.rate,
    transactionId: row.transaction_id,
    adjustmentTransactionId: row.adjustment_transaction_id,
  };
}

async function accountType(db: SQLiteDatabase, id: string | null): Promise<string | null> {
  if (!id) return null;
  const row = await db.getFirstAsync<{ account_type: string }>("SELECT account_type FROM accounts WHERE id = ?", [id]);
  return row?.account_type ?? null;
}

// Jenis transaksi valas dari isian form, atau null kalau tidak menyentuh akun valas.
export async function getForexKind(db: SQLiteDatabase, values: ForexValues): Promise<ForexKind | null> {
  const source = await accountType(db, values.account_id);
  const destination = await accountType(db, values.type === "transfer" ? values.transfer_account_id : null);
  if (source !== "forex" && destination !== "forex") return null;

  if (values.type === "income") return "purchase";
  if (source === "cash" && destination === "forex") return "purchase";
  if (source === "forex" && destination === "cash") return "sale";
  throw new TransactionRuleError(
    "Transaksi valas hanya beli (dari Kas, atau tanpa kas sebagai pemasukan) dan jual (ke Kas)."
  );
}

const forexAccountOf = (kind: ForexKind, values: ForexValues) =>
  kind === "sale" || values.type === "income" ? values.account_id : (values.transfer_account_id as string);

// Sisa unit setelah perubahan tidak boleh negatif. Dipanggil SEBELUM menulis apa pun.
export async function assertForexChange(
  db: SQLiteDatabase,
  previous: ForexRecord | null,
  kind: ForexKind | null,
  values: ForexValues
): Promise<void> {
  const delta = new Map<string, number>();
  const add = (accountId: string, unit: number) => delta.set(accountId, (delta.get(accountId) ?? 0) + unit);

  if (previous) add(previous.accountId, previous.kind === "purchase" ? -previous.unit : previous.unit);
  if (kind) {
    if (!(values.unit != null && values.unit > 0)) throw new TransactionRuleError("Jumlah unit harus lebih dari 0.");
    if (!(values.rate != null && values.rate > 0)) throw new TransactionRuleError("Kurs harus lebih dari 0.");
    add(forexAccountOf(kind, values), kind === "purchase" ? values.unit : -values.unit);
  }

  for (const [accountId, change] of delta) {
    const after = roundUnit((await getForexRemainingUnit(db, accountId)) + change);
    if (after >= 0) continue;
    if (kind === "sale" && accountId === values.account_id) {
      throw new TransactionRuleError(
        `Unit yang dijual (${values.unit}) melebihi sisa unit yang dimiliki (${roundUnit(after + (values.unit as number))}).`
      );
    }
    throw new TransactionRuleError(`Unit pembelian ini sudah terpakai penjualan (sisa unit akan menjadi ${after}).`);
  }
}

async function removeRecord(db: SQLiteDatabase, record: ForexRecord, keepTransactionId: string) {
  if (record.kind === "purchase") {
    await db.runAsync("DELETE FROM forex_purchases WHERE id = ?", [record.id]);
    return;
  }
  await db.runAsync("DELETE FROM forex_sales WHERE id = ?", [record.id]);
  const adjustmentId = record.adjustmentTransactionId;
  if (adjustmentId && adjustmentId !== keepTransactionId) {
    await db.runAsync("DELETE FROM transactions WHERE id = ?", [adjustmentId]);
  }
}

// Samakan riwayat valas dengan transaksi utama yang sudah ditulis, lalu hitung ulang penjualan akunnya.
// `kind` null = transaksinya bukan valas lagi, riwayat lamanya dilepas.
export async function writeForexRecord(
  db: SQLiteDatabase,
  transactionId: string,
  previous: ForexRecord | null,
  kind: ForexKind | null,
  values: ForexValues
): Promise<void> {
  const accounts = new Set<string>();
  const reusedId = previous && previous.kind === kind ? previous.id : null;

  if (previous) {
    accounts.add(previous.accountId);
    if (!reusedId) await removeRecord(db, previous, transactionId);
  }

  if (kind) {
    const accountId = forexAccountOf(kind, values);
    accounts.add(accountId);
    const id = reusedId ?? generateId();
    const params = [accountId, values.unit as number, values.rate as number, values.date, id];
    const table = kind === "purchase" ? "forex_purchases" : "forex_sales";

    if (reusedId) {
      await db.runAsync(`UPDATE ${table} SET account_id = ?, unit = ?, rate = ?, date = ? WHERE id = ?`, params);
    } else if (kind === "purchase") {
      await db.runAsync(
        "INSERT INTO forex_purchases (account_id, unit, rate, date, id, transaction_id) VALUES (?, ?, ?, ?, ?, ?)",
        [...params, transactionId]
      );
    } else {
      await db.runAsync(
        `INSERT INTO forex_sales (account_id, unit, rate, date, id, transaction_id, average_cost_per_unit, realized_pl)
         VALUES (?, ?, ?, ?, ?, ?, 0, 0)`,
        [...params, transactionId]
      );
    }
  }

  for (const accountId of accounts) await recalculateForexSales(db, accountId);
}
