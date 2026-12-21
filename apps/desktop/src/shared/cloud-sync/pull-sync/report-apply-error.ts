import type Database from "@tauri-apps/plugin-sql";

import { isForeignKeyError } from "./is-foreign-key-error";
import { logRejectedRow } from "./log-rejected-row";

/** Dipanggil dari `catch` tiap `apply*Row`. Baris yatim (induknya sudah
 * dihapus, error FOREIGN KEY) cukup dilewati -- bukan kegagalan yang bisa
 * diperbaiki user, jadi tidak dicatat ke `cloud_sync_rejected_log` (yang
 * tampil di Pengaturan). Error lain tetap dicatat supaya terlihat. */
export async function reportApplyError(
  db: Database,
  table: string,
  rowId: string,
  error: unknown
): Promise<void> {
  if (isForeignKeyError(error)) {
    console.warn(`[pull-sync] ${table}/${rowId} dilewati: induknya tidak ada (kemungkinan sudah dihapus)`);
    return;
  }
  await logRejectedRow(db, table, rowId, error);
}
