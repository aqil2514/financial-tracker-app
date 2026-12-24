import { getDb } from "@/lib/db";
import { getAccountType } from "@/lib/db/helper";
import { checkTransactionRules } from "./transaction-rules";

type Db = Awaited<ReturnType<typeof getDb>>;

type Values = {
  type: "income" | "expense" | "transfer";
  amount: number;
  account_id: string;
  transfer_account_id: string | null;
  category_id: string | null;
};

// Dipanggil sebelum menulis apa pun dari form transaksi umum (simpan baru maupun ubah).
export async function assertTransactionRules(db: Db, values: Values): Promise<void> {
  const transferAccountId = values.type === "transfer" ? values.transfer_account_id : null;
  const accountType = await getAccountType(db, values.account_id);
  const destinationType = transferAccountId ? await getAccountType(db, transferAccountId) : null;

  if (accountType === "third_party" || destinationType === "third_party") {
    throw new Error("Dana titipan dicatat dari halaman Dana Pihak Ketiga supaya pemiliknya tercatat");
  }

  let categoryType: "income" | "expense" | null = null;
  if (values.type !== "transfer" && values.category_id) {
    const rows = await db.select<{ type: "income" | "expense" }[]>("SELECT type FROM categories WHERE id = $1", [
      values.category_id,
    ]);
    categoryType = rows[0]?.type ?? null;
  }

  const reason = checkTransactionRules({
    type: values.type,
    amount: values.amount,
    accountId: values.account_id,
    transferAccountId,
    accountType: accountType ?? null,
    categoryType,
  });
  if (reason) throw new Error(reason);
}
