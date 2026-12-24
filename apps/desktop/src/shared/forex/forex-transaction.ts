import type { getDb } from "@/lib/db";
import { getAccountType } from "@/lib/db/helper";
import { newId } from "@/lib/id";
import { createForexChanges, type ForexChanges } from "./forex-changes";
import { getForexRemainingUnit, roundUnit } from "./forex-holding-math";
import { recalculateForexSales } from "./recalculate-forex-sales";
import { InsufficientForexUnitsError } from "./sell-forex";

// Beli/jual valas lewat form transaksi umum. Kurs memakai field `price_per_unit` milik form.
type Db = Awaited<ReturnType<typeof getDb>>;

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
  unit: number | null;
  price_per_unit: number | null;
};

export async function findForexRecord(db: Db, transactionId: string): Promise<ForexRecord | null> {
  type Row = {
    id: string;
    account_id: string;
    unit: number;
    rate: number;
    transaction_id: string;
    adjustment_transaction_id: string | null;
  };
  const purchases = await db.select<Row[]>(
    `SELECT id, account_id, unit, rate, transaction_id, NULL AS adjustment_transaction_id
     FROM forex_purchases WHERE transaction_id = $1`,
    [transactionId]
  );
  const sales = purchases.length
    ? []
    : await db.select<Row[]>(
        `SELECT id, account_id, unit, rate, transaction_id, adjustment_transaction_id
         FROM forex_sales WHERE transaction_id = $1 OR adjustment_transaction_id = $1`,
        [transactionId]
      );
  const row = purchases[0] ?? sales[0];
  if (!row) return null;
  return {
    kind: purchases.length ? "purchase" : "sale",
    id: row.id,
    accountId: row.account_id,
    unit: row.unit,
    rate: row.rate,
    transactionId: row.transaction_id,
    adjustmentTransactionId: row.adjustment_transaction_id,
  };
}

/**
 * Jenis transaksi valas dari isian form, atau null kalau tidak menyentuh akun valas.
 * Melempar error untuk kombinasi yang tidak didukung.
 */
export async function getForexKind(db: Db, values: ForexValues): Promise<ForexKind | null> {
  const source = await getAccountType(db, values.account_id);
  const transferId = values.type === "transfer" ? values.transfer_account_id : null;
  const destination = transferId ? await getAccountType(db, transferId) : null;
  if (source !== "forex" && destination !== "forex") return null;

  if (values.type === "income") return "purchase";
  if (source === "cash" && destination === "forex") return "purchase";
  if (source === "forex" && destination === "cash") return "sale";
  throw new Error("Transaksi valas hanya beli (dari Kas, atau tanpa kas sebagai pemasukan) dan jual (ke Kas).");
}

const forexAccountOf = (kind: ForexKind, values: ForexValues) =>
  kind === "sale" || values.type === "income" ? values.account_id : (values.transfer_account_id as string);

// Sisa unit setelah perubahan tidak boleh negatif. Dipanggil SEBELUM menulis apa pun.
export async function assertForexChange(
  db: Db,
  previous: ForexRecord | null,
  kind: ForexKind | null,
  values: ForexValues
): Promise<void> {
  const delta = new Map<string, number>();
  const add = (accountId: string, unit: number) => delta.set(accountId, (delta.get(accountId) ?? 0) + unit);

  if (previous) add(previous.accountId, previous.kind === "purchase" ? -previous.unit : previous.unit);
  if (kind) {
    if (!(values.unit != null && values.unit > 0)) throw new Error("Jumlah unit harus lebih dari 0.");
    if (!(values.price_per_unit != null && values.price_per_unit > 0)) throw new Error("Kurs harus lebih dari 0.");
    add(forexAccountOf(kind, values), kind === "purchase" ? values.unit : -values.unit);
  }

  for (const [accountId, change] of delta) {
    const current = await getForexRemainingUnit(db, accountId);
    const after = roundUnit(current + change);
    if (after >= 0) continue;
    if (kind === "sale" && accountId === values.account_id) {
      const available = roundUnit(after + (values.unit as number));
      throw new InsufficientForexUnitsError(available, values.unit as number);
    }
    throw new Error(`Unit pembelian ini sudah terpakai penjualan (sisa unit akan menjadi ${after}).`);
  }
}

async function removeRecord(db: Db, record: ForexRecord, keepTransactionId: string, changes: ForexChanges) {
  if (record.kind === "purchase") {
    await db.execute("DELETE FROM forex_purchases WHERE id = $1", [record.id]);
    changes.deletedPurchaseIds.add(record.id);
    return;
  }
  await db.execute("DELETE FROM forex_sales WHERE id = $1", [record.id]);
  changes.deletedSaleIds.add(record.id);
  const adjustmentId = record.adjustmentTransactionId;
  if (adjustmentId && adjustmentId !== keepTransactionId) {
    await db.execute("DELETE FROM transactions WHERE id = $1", [adjustmentId]);
    changes.deletedTransactionIds.add(adjustmentId);
  }
}

/**
 * Samakan riwayat valas dengan transaksi utama yang sudah ditulis, lalu hitung ulang penjualan akunnya.
 * `kind` null = transaksinya bukan valas lagi, riwayat lamanya dilepas.
 */
export async function writeForexRecord(
  db: Db,
  transactionId: string,
  previous: ForexRecord | null,
  kind: ForexKind | null,
  values: ForexValues
): Promise<ForexChanges> {
  const changes = createForexChanges();
  const accounts = new Set<string>();
  const reusedId = previous && previous.kind === kind ? previous.id : null;

  if (previous) {
    accounts.add(previous.accountId);
    if (!reusedId) await removeRecord(db, previous, transactionId, changes);
  }

  if (kind) {
    const accountId = forexAccountOf(kind, values);
    accounts.add(accountId);
    const id = reusedId ?? newId();
    const params = [accountId, values.unit, values.price_per_unit, values.date, id];

    if (kind === "purchase") {
      await db.execute(
        reusedId
          ? "UPDATE forex_purchases SET account_id = $1, unit = $2, rate = $3, date = $4 WHERE id = $5"
          : "INSERT INTO forex_purchases (account_id, unit, rate, date, id, transaction_id) VALUES ($1, $2, $3, $4, $5, $6)",
        reusedId ? params : [...params, transactionId]
      );
      changes.upsertedPurchaseIds.add(id);
    } else {
      await db.execute(
        reusedId
          ? "UPDATE forex_sales SET account_id = $1, unit = $2, rate = $3, date = $4 WHERE id = $5"
          : `INSERT INTO forex_sales (account_id, unit, rate, date, id, transaction_id, average_cost_per_unit, realized_pl)
             VALUES ($1, $2, $3, $4, $5, $6, 0, 0)`,
        reusedId ? params : [...params, transactionId]
      );
      changes.upsertedSaleIds.add(id);
    }
  }

  for (const accountId of accounts) await recalculateForexSales(db, accountId, changes);
  return changes;
}
