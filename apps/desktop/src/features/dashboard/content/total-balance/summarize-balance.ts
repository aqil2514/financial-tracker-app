import type { AccountType } from "@/lib/account-types";

type OwnAccountType = Exclude<AccountType, "third_party">;

/** Total saldo Beranda dan porsinya per tipe akun. Dana pihak ketiga
 * (titipan) bukan uang sendiri, jadi tidak ikut total maupun porsinya. */
export function summarizeBalance(rows: { account_type: AccountType; total: number }[]) {
  const own = rows.filter(
    (row): row is { account_type: OwnAccountType; total: number } => row.account_type !== "third_party"
  );
  return {
    total: own.reduce((sum, row) => sum + row.total, 0),
    parts: own.filter((row) => row.total > 0),
  };
}
