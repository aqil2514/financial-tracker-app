import { useEffect, useState } from "react";
import { useDatabase } from "@/lib/database";

type Account = { account_type: string; currency: string | null };
type Loaded = { source: Account | null; destination: Account | null };

// Beli = Kas -> Valas, atau pemasukan ke akun Valas (tanpa kas). Jual = Valas -> Kas.
export function useTransactionForexFields({
  type,
  accountId,
  transferAccountId,
}: {
  type: "income" | "expense" | "transfer";
  accountId: string;
  transferAccountId: string | null;
}) {
  const db = useDatabase();
  const [accounts, setAccounts] = useState<Loaded>({ source: null, destination: null });

  useEffect(() => {
    let cancelled = false;
    async function load(id: string | null) {
      if (!id) return null;
      return db.getFirstAsync<Account>(
        `SELECT a.account_type, f.currency FROM accounts a
         LEFT JOIN forex_accounts f ON f.account_id = a.id
         WHERE a.id = ?`,
        [id]
      );
    }
    Promise.all([load(accountId || null), load(transferAccountId)]).then(([source, destination]) => {
      if (!cancelled) setAccounts({ source, destination });
    });
    return () => {
      cancelled = true;
    };
  }, [db, accountId, transferAccountId]);

  const source = accounts.source;
  const destination = type === "transfer" ? accounts.destination : null;
  let forexKind: "purchase" | "sale" | null = null;
  if (type === "income" && source?.account_type === "forex") forexKind = "purchase";
  else if (source?.account_type === "cash" && destination?.account_type === "forex") forexKind = "purchase";
  else if (source?.account_type === "forex" && destination?.account_type === "cash") forexKind = "sale";

  const forexAccount = source?.account_type === "forex" ? source : destination;
  return { forexKind, currency: forexAccount?.currency ?? "valas" };
}
