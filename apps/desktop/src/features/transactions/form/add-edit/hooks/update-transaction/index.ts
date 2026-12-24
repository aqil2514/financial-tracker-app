import { getDb, type Transaction } from "@/lib/db";
import { resolveContactId } from "@/shared/contacts/resolve-contact";
import { assertTransactionRules } from "@/shared/transactions/assert-transaction-rules";
import {
  assertForexChange,
  findForexRecord,
  getForexKind,
  writeForexRecord,
} from "@/shared/forex/forex-transaction";
import { pushForexChanges } from "@/shared/forex/forex-changes";
import { applyLabelsAndPush, updateTransactionToDb } from "../helper";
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

  // Membuka leg selisih kurs sebuah penjualan = mengubah penjualannya (transaksi utama).
  const previousForex = await findForexRecord(db, transaction.id);
  if (previousForex && previousForex.transactionId !== transaction.id) {
    const rows = await db.select<Transaction[]>("SELECT * FROM transactions WHERE id = $1", [
      previousForex.transactionId,
    ]);
    transaction = rows[0];
  }

  const forexKind = await getForexKind(db, values);
  if (forexKind) {
    values = {
      ...values,
      amount: (values.unit ?? 0) * (values.price_per_unit ?? 0),
      category_id: null,
    };
  }
  if (forexKind || previousForex) await assertForexChange(db, previousForex, forexKind, values);

  const transferAccountId = values.type === "transfer" ? values.transfer_account_id : null;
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

  if (forexKind) {
    await updateTransactionToDb({
      db,
      transactionId: transaction.id,
      contactId,
      amount: values.amount,
      transferAccountId,
      values,
    });
    const changes = await writeForexRecord(db, transaction.id, previousForex, forexKind, values);
    await applyLabelsAndPush({ transactionId: transaction.id, labelNames: values.label_names });
    changes.upsertedTransactionIds.delete(transaction.id);
    await pushForexChanges(changes);
    return transaction.id;
  }

  // Tidak lagi valas: riwayat lamanya dilepas, transaksinya diperbarui seperti biasa.
  if (previousForex) {
    const changes = await writeForexRecord(db, transaction.id, previousForex, null, values);
    changes.upsertedTransactionIds.delete(transaction.id);
    await pushForexChanges(changes);
  }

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
