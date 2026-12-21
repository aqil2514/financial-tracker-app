import type Database from "@tauri-apps/plugin-sql";

import { reportApplyError } from "./report-apply-error";
import type { SyncResponse } from "./types";

/** `debt_accounts` ber-PK `account_id` dan di lokal hanya punya kolom
 * `account_id` + `direction` (tanpa `updated_at`), jadi tidak ada LWW:
 * nilai dari cloud langsung diterapkan. Arah akun utang-piutang praktis
 * tidak berubah setelah akun dipakai (lihat konsep-tipe-akun.md). */
export async function applyDebtAccountRow(
  db: Database,
  row: SyncResponse["debtAccounts"][number]
): Promise<void> {
  try {
    if (row.deletedAt !== null) {
      await db.execute("DELETE FROM debt_accounts WHERE account_id = $1", [row.accountId]);
      return;
    }

    await db.execute(
      `INSERT INTO debt_accounts (account_id, direction) VALUES ($1, $2)
       ON CONFLICT(account_id) DO UPDATE SET direction = excluded.direction`,
      [row.accountId, row.direction]
    );
  } catch (error) {
    await reportApplyError(db, "debt_accounts", row.accountId, error);
  }
}
