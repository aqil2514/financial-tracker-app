import { getDb, type Transaction } from "@/lib/db";
import { resolveContactId } from "@/shared/contacts/resolve-contact";
import { assertTransactionRules } from "@/shared/transactions/assert-transaction-rules";
import { assertForexTransactionSupported } from "@/shared/forex/assert-forex-transaction-supported";
import type { TransactionDebtStatus } from "@/shared/debts/use-transaction-debt-status";
import type { TransactionFormOutput } from "../../schema";
import { updateIncomeTransaction } from "./income";
import { updateExpenseTransaction } from "./expense";
import { updateTransferTransaction } from "./transfer";
import { cleanupStaleDomainOnAccountChange } from "./cleanup-stale-domain";

export async function updateTransaction(
  transaction: Transaction,
  values: TransactionFormOutput,
  status: TransactionDebtStatus
): Promise<string> {
  const db = await getDb();

  const transferAccountId = values.type === "transfer" ? values.transfer_account_id : null;
  await assertForexTransactionSupported(db, [values.account_id, transferAccountId]);
  const funds = await db.select<{ id: string }[]>("SELECT id FROM third_party_funds WHERE transaction_id = $1", [
    transaction.id,
  ]);
  if (funds.length > 0) {
    throw new Error("Transaksi ini bagian dari riwayat Dana Pihak Ketiga, ubah dari halaman itu");
  }
  await assertTransactionRules(db, values);
  const contactId = await resolveContactId(values.contact_name);
  const dangerousFieldsChanged =
    values.type !== transaction.type ||
    values.account_id !== transaction.account_id ||
    transferAccountId !== transaction.transfer_account_id ||
    values.amount !== transaction.amount ||
    contactId !== transaction.contact_id;

  await cleanupStaleDomainOnAccountChange(db, transaction, values);

  if (values.type === "income") {
    return updateIncomeTransaction({ db, contactId, transaction, values, status, dangerousFieldsChanged });
  }
  if (values.type === "expense") {
    return updateExpenseTransaction({ db, contactId, transaction, values, status, dangerousFieldsChanged });
  }

  return updateTransferTransaction({
    db,
    contactId,
    transaction,
    values,
    status,
    dangerousFieldsChanged,
  });
}
