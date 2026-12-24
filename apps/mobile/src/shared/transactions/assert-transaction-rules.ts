import type { SQLiteDatabase } from "expo-sqlite";
import { checkTransactionRules } from "./transaction-rules";

export class TransactionRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TransactionRuleError";
  }
}

type Values = {
  type: "income" | "expense" | "transfer";
  amount: number;
  account_id: string;
  transfer_account_id: string | null;
  category_id: string | null;
};

async function accountType(db: SQLiteDatabase, id: string | null): Promise<string | null> {
  if (!id) return null;
  const row = await db.getFirstAsync<{ account_type: string }>("SELECT account_type FROM accounts WHERE id = ?", [id]);
  return row?.account_type ?? null;
}

// Dipanggil sebelum menulis apa pun dari form transaksi umum (simpan baru maupun ubah).
export async function assertTransactionRules(db: SQLiteDatabase, values: Values): Promise<void> {
  const transferAccountId = values.type === "transfer" ? values.transfer_account_id : null;
  const source = await accountType(db, values.account_id);
  const destination = await accountType(db, transferAccountId);

  for (const type of [source, destination]) {
    if (type === "third_party") {
      throw new TransactionRuleError("Dana titipan dicatat dari layar Dana Pihak Ketiga supaya pemiliknya tercatat");
    }
    if (type === "forex") {
      throw new TransactionRuleError("Beli dan jual valas dicatat dari layar Valas");
    }
  }

  let categoryType: "income" | "expense" | null = null;
  if (values.type !== "transfer" && values.category_id) {
    const row = await db.getFirstAsync<{ type: "income" | "expense" }>("SELECT type FROM categories WHERE id = ?", [
      values.category_id,
    ]);
    categoryType = row?.type ?? null;
  }

  const reason = checkTransactionRules({
    type: values.type,
    amount: values.amount,
    accountId: values.account_id,
    transferAccountId,
    accountType: source,
    categoryType,
  });
  if (reason) throw new TransactionRuleError(reason);
}
