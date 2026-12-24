import { getDb } from "@/lib/db";
import { resolveContactId } from "@/shared/contacts/resolve-contact";
import { assertTransactionRules } from "@/shared/transactions/assert-transaction-rules";
import { assertForexChange, getForexKind } from "@/shared/forex/forex-transaction";
import type { TransactionFormOutput } from "../../schema";
import { createIncomeTransaction } from "./income";
import { createExpenseTransaction } from "./expense";
import { createTransferTransaction } from "./transfer";
import { createForexFormTransaction } from "./forex";

export async function createTransaction(values: TransactionFormOutput): Promise<string> {
  const db = await getDb();

  const forexKind = await getForexKind(db, values);
  if (forexKind) {
    await assertForexChange(db, null, forexKind, values);
    values = { ...values, amount: (values.unit as number) * (values.price_per_unit as number), category_id: null };
  }
  await assertTransactionRules(db, values);
  const contactId = await resolveContactId(values.contact_name);

  if (forexKind) {
    return createForexFormTransaction({ db, contactId, kind: forexKind, values });
  }
  if (values.type === "income") {
    return createIncomeTransaction({ db, contactId, values });
  }
  if (values.type === "expense") {
    return createExpenseTransaction({ db, contactId, values });
  }
  return createTransferTransaction({ db, contactId, values });
}
