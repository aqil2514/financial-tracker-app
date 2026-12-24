import { uuidv7 } from "uuidv7";
import type { Env } from "../../shared/env";
import type { SyncSource } from "../../shared/auth";
import { nowText } from "../../shared/lww";

// Port dari apps/desktop/src/shared/forex/recalculate-forex-sales.ts, dengan soft-delete dan updated_at.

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

async function getLeg(env: Env, id: string | null): Promise<LegRow | null> {
  if (!id) return null;
  return env.DB.prepare(
    "SELECT id, type, amount, account_id, transfer_account_id, date FROM transactions WHERE id = ?1 AND deleted_at IS NULL"
  )
    .bind(id)
    .first<LegRow>();
}

// Putar ulang riwayat satu akun valas menurut tanggal, lalu samakan modal rata-rata, selisih kurs, dan kedua
// transaksi tiap penjualan, supaya sisa unit 0 = saldo 0.
export async function recalculateForexSales(env: Env, accountId: string, syncSource: SyncSource): Promise<void> {
  const { results: purchases } = await env.DB.prepare(
    "SELECT unit, rate, date FROM forex_purchases WHERE account_id = ?1 AND deleted_at IS NULL ORDER BY date, id"
  )
    .bind(accountId)
    .all<PurchaseRow>();
  const { results: sales } = await env.DB.prepare(
    `SELECT id, transaction_id, adjustment_transaction_id, unit, rate, average_cost_per_unit, realized_pl, date
     FROM forex_sales WHERE account_id = ?1 AND deleted_at IS NULL ORDER BY date, id`
  )
    .bind(accountId)
    .all<SaleRow>();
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

    await writeSale(env, sale, average, syncSource);
  }
}

async function writeSale(env: Env, sale: SaleRow, average: number, syncSource: SyncSource) {
  const main = await getLeg(env, sale.transaction_id);
  if (!main) return;

  const now = nowText();
  const realizedPl = (sale.rate - average) * sale.unit;
  const cost = average * sale.unit;
  if (differs(main.amount, cost)) {
    await env.DB.prepare("UPDATE transactions SET amount = ?1, updated_at = ?2 WHERE id = ?3")
      .bind(cost, now, main.id)
      .run();
  }

  const adjustment = await getLeg(env, sale.adjustment_transaction_id);
  let adjustmentId = adjustment?.id ?? null;
  const type = realizedPl > 0 ? "income" : "expense";
  const amount = Math.abs(realizedPl);

  if (amount < PL_EPSILON) {
    adjustmentId = null;
  } else if (!adjustment) {
    adjustmentId = uuidv7();
    await env.DB.prepare(
      `INSERT INTO transactions
         (id, type, amount, category_id, account_id, transfer_account_id, note, date, description,
          created_at, updated_at, sync_source)
       VALUES (?1, ?2, ?3, NULL, ?4, NULL, ?5, ?6, NULL, ?7, ?7, ?8)`
    )
      .bind(adjustmentId, type, amount, main.transfer_account_id, ADJUSTMENT_NOTE, sale.date, now, syncSource)
      .run();
  } else if (adjustment.type !== type || differs(adjustment.amount, amount)) {
    await env.DB.prepare("UPDATE transactions SET type = ?1, amount = ?2, updated_at = ?3 WHERE id = ?4")
      .bind(type, amount, now, adjustment.id)
      .run();
  }

  if (
    adjustmentId !== sale.adjustment_transaction_id ||
    Math.abs(average - sale.average_cost_per_unit) > UNIT_EPSILON ||
    differs(realizedPl, sale.realized_pl)
  ) {
    await env.DB.prepare(
      `UPDATE forex_sales
       SET average_cost_per_unit = ?1, realized_pl = ?2, adjustment_transaction_id = ?3, updated_at = ?4
       WHERE id = ?5`
    )
      .bind(average, realizedPl, adjustmentId, now, sale.id)
      .run();
  }

  if (adjustment && adjustmentId === null) {
    await env.DB.prepare("UPDATE transactions SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2")
      .bind(now, adjustment.id)
      .run();
  }
}
