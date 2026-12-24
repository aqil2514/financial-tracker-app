import type { getDb } from "@/lib/db";
import { newId } from "@/lib/id";
import { createForexChanges, type ForexChanges } from "./forex-changes";

type Db = Awaited<ReturnType<typeof getDb>>;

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

async function getLeg(db: Db, id: string | null): Promise<LegRow | null> {
  if (!id) return null;
  const rows = await db.select<LegRow[]>(
    "SELECT id, type, amount, account_id, transfer_account_id, date FROM transactions WHERE id = $1",
    [id]
  );
  return rows[0] ?? null;
}

// Putar ulang riwayat satu akun valas menurut tanggal, lalu samakan modal rata-rata, selisih kurs, dan kedua
// transaksi tiap penjualan. Dipanggil setelah riwayat diubah atau dihapus, supaya sisa unit 0 = saldo 0.
// Kalau saat sebuah penjualan unitnya belum cukup (pembelian asalnya sudah dihapus), pembelian berikutnya
// ikut dihitung sebagai modalnya.
export async function recalculateForexSales(
  db: Db,
  accountId: string,
  changes: ForexChanges = createForexChanges()
): Promise<ForexChanges> {
  const purchases = await db.select<PurchaseRow[]>(
    "SELECT unit, rate, date FROM forex_purchases WHERE account_id = $1 ORDER BY date, id",
    [accountId]
  );
  const sales = await db.select<SaleRow[]>(
    `SELECT id, transaction_id, adjustment_transaction_id, unit, rate, average_cost_per_unit, realized_pl, date
     FROM forex_sales WHERE account_id = $1 ORDER BY date, id`,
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

    await writeSale(db, sale, average, changes);
  }

  return changes;
}

async function writeSale(db: Db, sale: SaleRow, average: number, changes: ForexChanges) {
  const main = await getLeg(db, sale.transaction_id);
  if (!main) return;

  const realizedPl = (sale.rate - average) * sale.unit;
  const cost = average * sale.unit;
  if (differs(main.amount, cost)) {
    await db.execute("UPDATE transactions SET amount = $1 WHERE id = $2", [cost, main.id]);
    changes.upsertedTransactionIds.add(main.id);
  }

  const adjustment = await getLeg(db, sale.adjustment_transaction_id);
  let adjustmentId = adjustment?.id ?? null;
  const type = realizedPl > 0 ? "income" : "expense";
  const amount = Math.abs(realizedPl);

  if (amount < PL_EPSILON) {
    adjustmentId = null;
  } else if (!adjustment) {
    adjustmentId = newId();
    await db.execute(
      `INSERT INTO transactions (id, type, amount, category_id, account_id, transfer_account_id, note, description, date)
       VALUES ($1, $2, $3, NULL, $4, NULL, $5, NULL, $6)`,
      [adjustmentId, type, amount, main.transfer_account_id, ADJUSTMENT_NOTE, sale.date]
    );
    changes.upsertedTransactionIds.add(adjustmentId);
  } else if (
    adjustment.type !== type ||
    differs(adjustment.amount, amount) ||
    adjustment.account_id !== main.transfer_account_id ||
    adjustment.date !== sale.date
  ) {
    await db.execute("UPDATE transactions SET type = $1, amount = $2, account_id = $3, date = $4 WHERE id = $5", [
      type,
      amount,
      main.transfer_account_id,
      sale.date,
      adjustment.id,
    ]);
    changes.upsertedTransactionIds.add(adjustment.id);
  }

  if (
    adjustmentId !== sale.adjustment_transaction_id ||
    Math.abs(average - sale.average_cost_per_unit) > UNIT_EPSILON ||
    differs(realizedPl, sale.realized_pl)
  ) {
    await db.execute(
      "UPDATE forex_sales SET average_cost_per_unit = $1, realized_pl = $2, adjustment_transaction_id = $3 WHERE id = $4",
      [average, realizedPl, adjustmentId, sale.id]
    );
    changes.upsertedSaleIds.add(sale.id);
  }

  // Dihapus setelah penjualannya tidak lagi menunjuk ke sana.
  if (adjustment && adjustmentId === null) {
    await db.execute("DELETE FROM transactions WHERE id = $1", [adjustment.id]);
    changes.deletedTransactionIds.add(adjustment.id);
  }
}
