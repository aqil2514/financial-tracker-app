import type { getDb } from "@/lib/db";
import { writeForexRecord, type ForexKind } from "@/shared/forex/forex-transaction";
import { pushForexChanges } from "@/shared/forex/forex-changes";
import type { TransactionFormOutput } from "../../schema";
import { applyLabelsAndPush, insertTransactionToDb } from "../helper";

type CreateForexInput = {
  db: Awaited<ReturnType<typeof getDb>>;
  contactId: string | null;
  kind: ForexKind;
  values: TransactionFormOutput;
};

export async function createForexFormTransaction({ db, contactId, kind, values }: CreateForexInput): Promise<string> {
  const transactionId = await insertTransactionToDb({
    db,
    contactId,
    amount: values.amount,
    transferAccountId: values.type === "transfer" ? values.transfer_account_id : null,
    values,
  });
  const changes = await writeForexRecord(db, transactionId, null, kind, values);

  // applyLabelsAndPush mengirim transaksi utamanya lebih dulu: riwayat valas punya FK ke sana.
  await applyLabelsAndPush({ transactionId, labelNames: values.label_names });
  changes.upsertedTransactionIds.delete(transactionId);
  await pushForexChanges(changes);

  return transactionId;
}
