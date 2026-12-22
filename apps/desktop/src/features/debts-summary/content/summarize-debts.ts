import type { DebtListRow } from "@/shared/debts/use-debts-list";

function sumOngoing(debts: DebtListRow[] | undefined) {
  return (debts ?? [])
    .filter((debt) => debt.status === "ongoing")
    .reduce((sum, debt) => sum + debt.remaining, 0);
}

/** Sisa piutang dan utang yang masih berjalan, serta selisihnya. */
export function summarizeDebts(
  receivables: DebtListRow[] | undefined,
  payables: DebtListRow[] | undefined
) {
  const receivable = sumOngoing(receivables);
  const payable = sumOngoing(payables);
  return { receivable, payable, net: receivable - payable };
}
