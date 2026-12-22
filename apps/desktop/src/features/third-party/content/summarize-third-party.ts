import type { ThirdPartySummaryRow } from "./balances/use-third-party-summary";

export function summarizeThirdParty(rows: ThirdPartySummaryRow[]) {
  return {
    total: rows.reduce((sum, row) => sum + row.remaining, 0),
    ownerCount: new Set(rows.map((row) => row.contact_id)).size,
    accountCount: new Set(rows.map((row) => row.account_id)).size,
  };
}

export type OwnerGroup = {
  contactId: string;
  contactName: string;
  total: number;
  rows: ThirdPartySummaryRow[];
};

/** Mengelompokkan per pemilik; urutan mengikuti urutan baris masukan. */
export function groupByOwner(rows: ThirdPartySummaryRow[]): OwnerGroup[] {
  const groups = new Map<string, OwnerGroup>();
  for (const row of rows) {
    const group = groups.get(row.contact_id) ?? {
      contactId: row.contact_id,
      contactName: row.contact_name,
      total: 0,
      rows: [],
    };
    group.total += row.remaining;
    group.rows.push(row);
    groups.set(row.contact_id, group);
  }
  return [...groups.values()];
}

/** Sisa titipan satu pemilik di satu akun, dicocokkan lewat nama (seperti
 * `resolveContactId`, tanpa membedakan huruf besar kecil). */
export function remainingFor(rows: ThirdPartySummaryRow[], accountId: string, contactName: string | null) {
  const name = contactName?.trim().toLowerCase();
  return rows.find((row) => row.account_id === accountId && row.contact_name.toLowerCase() === name)?.remaining ?? 0;
}
