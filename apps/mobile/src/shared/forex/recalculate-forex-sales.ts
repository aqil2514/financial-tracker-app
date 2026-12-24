import type { SQLiteDatabase } from "expo-sqlite";
import { generateId } from "@/lib/database/generate-id";

// Port dari desktop (shared/forex/recalculate-forex-sales.ts). Antrean sync diisi trigger database.

// Selisih di bawah ini dianggap nol (noise floating point).
const PL_EPSILON = 0.005;
const UNIT_EPSILON = 1e-9;
const ADJUSTMENT_NOTE = "Realized P/L penjualan valas";

type PurchaseRow = { unit: number; rate: number; date: string };
type SaleRow = {
  id: string;
  transaction_id: string | null;
  adjustment_transaction_id: string | null;
  unit: number;
  rate: number;
  average_cost_per_unit: number;
  realized_pl: number;
  date: string;
};
type LegRow = { id: string; type: string; amount: number; account_id: string | null; transfer_account_id: string | null; date: string };

const sortable = (date: string) => date.replace(" ", "T");
const differs = (a: number, b: number) => Math.abs(a - b) >= PL_EPSILON;

async function getLeg(db: SQLiteDatabase, id: string | null): Promise<LegRow | null> {
  if (!id) return null;
  return db.getFirstAsync<LegRow>(
    "SELECT id, type, amount, account_id, transfer_account_id, date FROM transactions WHERE id = ?",
    [id]
  );
}

// Putar ulang riwayat satu akun valas menurut tanggal, lalu samakan modal rata-rata, selisih kurs, dan kedua
// transaksi tiap penjualan. Dipanggil setelah riwayat diubah atau dihapus, supaya sisa unit 0 = saldo 0.
// Kalau saat sebuah penjualan unitnya belum cukup (pembelian asalnya sudah dihapus), pembelian berikutnya
// ikut dihitung sebagai modalnya.
export async function recalculateForexSales(db: SQLiteDatabase, accountId: string): Promise<void> {
  const purchases = await db.getAllAsync<PurchaseRow>(
    "SELECT unit, rate, date FROM forex_purchases WHERE account_id = ? ORDER BY date, id",
    [accountId]
  );
  const sales = await db.getAllAsync<SaleRow>(
    `SELECT id, transaction_id, adjustment_transaction_id, unit, rate, average_cost_per_unit, realized_pl, date
     FROM forex_sales WHERE account_id = ? ORDER BY date, id`,
    [accountId]
  );
  purchases.sort((a, b) => sortable(a.date).localeCompare(sortable(b.date)));
  sales.sort((a, b) => sortable(a.date).localeCompare(sortable(b.date)));

  let poolUnit = 0;
  let poolCost = 0;
  let next = 0;

  for (const sale of sales) {
    while (
      next < purchases.length &&
      (sortable(purchases[next].date) <= sortable(sale.date) || poolUnit < sale.unit - UNIT_EPSILON)
    ) {
      poolUnit += purchases[next].unit;
      poolCost += purchases[next].unit * purchases[next].rate;
      next += 1;
    }

    const average = poolUnit > UNIT_EPSILON ? poolCost / poolUnit : 0;
    poolUnit -= sale.unit;
    poolCost -= average * sale.unit;
    if (Math.abs(poolUnit) <= UNIT_EPSILON) {
      poolUnit = 0;
      poolCost = 0;
    }

    await writeSale(db, sale, average);
  }
}

async function writeSale(db: SQLiteDatabase, sale: SaleRow, average: number) {
  const main = await getLeg(db, sale.transaction_id);
  if (!main) return;

  const realizedPl = (sale.rate - average) * sale.unit;
  const cost = average * sale.unit;
  if (differs(main.amount, cost)) {
    await db.runAsync("UPDATE transactions SET amount = ? WHERE id = ?", [cost, main.id]);
  }

  const adjustment = await getLeg(db, sale.adjustment_transaction_id);
  let adjustmentId = adjustment?.id ?? null;
  const type = realizedPl > 0 ? "income" : "expense";
  const amount = Math.abs(realizedPl);

  if (amount < PL_EPSILON) {
    adjustmentId = null;
  } else if (!adjustment) {
    adjustmentId = generateId();
    await db.runAsync(
      `INSERT INTO transactions (id, note, description, type, amount, date, category_id, account_id, transfer_account_id)
       VALUES (?, ?, NULL, ?, ?, ?, NULL, ?, NULL)`,
      [adjustmentId, ADJUSTMENT_NOTE, type, amount, sale.date, main.transfer_account_id]
    );
  } else if (
    adjustment.type !== type ||
    differs(adjustment.amount, amount) ||
    adjustment.account_id !== main.transfer_account_id ||
    adjustment.date !== sale.date
  ) {
    await db.runAsync("UPDATE transactions SET type = ?, amount = ?, account_id = ?, date = ? WHERE id = ?", [
      type,
      amount,
      main.transfer_account_id,
      sale.date,
      adjustment.id,
    ]);
  }

  if (
    adjustmentId !== sale.adjustment_transaction_id ||
    Math.abs(average - sale.average_cost_per_unit) > UNIT_EPSILON ||
    differs(realizedPl, sale.realized_pl)
  ) {
    await db.runAsync(
      "UPDATE forex_sales SET average_cost_per_unit = ?, realized_pl = ?, adjustment_transaction_id = ? WHERE id = ?",
      [average, realizedPl, adjustmentId, sale.id]
    );
  }

  // Dihapus setelah penjualannya tidak lagi menunjuk ke sana.
  if (adjustment && adjustmentId === null) {
    await db.runAsync("DELETE FROM transactions WHERE id = ?", [adjustment.id]);
  }
}
