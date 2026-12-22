import { useMemo } from "react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { QueryState } from "@/components/query-state";
import { formatCurrency } from "@/lib/format-currency";
import { AccountWithBalance } from "../../../calculate-balance";
import { groupColor } from "../../summary/group-color";
import { useAccountGroupBalances } from "../../summary/use-account-group-balances";
import { useAccountsList } from "../context";
import { AccountRow } from "./account-row";

// Dipakai sebagai group_id akun yang group_id-nya null — group_id asli
// selalu UUID (lihat migrations/0027), jadi string ini tidak pernah
// bentrok dengan id grup akun sungguhan.
const UNGROUPED_KEY = "__ungrouped__";

interface AccountGroupSection {
  key: string;
  name: string;
  accounts: AccountWithBalance[];
  totalBalance: number;
}

export function AccountListContent() {
  const { error, isLoading } = useAccountsList();
  return (
    <>
      <QueryState isLoading={isLoading} error={error} />
      <AccountGroupedList />
    </>
  );
}

function AccountGroupedList() {
  const { accounts } = useAccountsList();
  const { data: groupBalances } = useAccountGroupBalances();

  const groups = useMemo<AccountGroupSection[]>(() => {
    if (!accounts) return [];

    const byGroup = new Map<string, AccountGroupSection>();
    for (const account of accounts) {
      const key = account.group_id ?? UNGROUPED_KEY;
      const name = account.group_name ?? "Tanpa Grup";
      const section = byGroup.get(key);
      if (section) {
        section.accounts.push(account);
        section.totalBalance += account.balance;
      } else {
        byGroup.set(key, { key, name, accounts: [account], totalBalance: account.balance });
      }
    }

    // Grup "Tanpa Grup" selalu di akhir, grup lain urut sesuai kemunculan
    // pertama (mengikuti urutan sort yang sudah diterapkan query-nya).
    return [...byGroup.values()].sort((a, b) => {
      if (a.key === UNGROUPED_KEY) return 1;
      if (b.key === UNGROUPED_KEY) return -1;
      return 0;
    });
  }, [accounts]);

  if (accounts && accounts.length === 0) {
    return (
      <p className="text-muted-foreground bg-card rounded-3xl p-5 text-sm">
        Belum ada akun. Tambahkan lewat tombol di atas.
      </p>
    );
  }

  if (!accounts) return null;

  // key berubah mengikuti susunan grup — defaultValue base-ui Accordion
  // hanya dipakai saat mount, jadi tanpa ini accordion grup BARU (mis.
  // muncul karena filter berubah) bisa ikut state lama alih-alih
  // default terbuka.
  const groupsKey = groups.map((group) => group.key).join(",");

  return (
    <Accordion
      key={groupsKey}
      multiple
      defaultValue={groups.map((group) => group.key)}
      className="gap-3"
    >
      {groups.map((group) => (
        <AccordionItem
          key={group.key}
          value={group.key}
          className="bg-card ring-border/70 overflow-hidden rounded-3xl px-4 ring-1 not-last:border-b-0"
        >
          <AccordionTrigger className="items-center py-3 text-base font-bold hover:no-underline">
            <span className="flex flex-1 items-center gap-2.5 pr-2">
              <span
                className="size-3 shrink-0 rounded"
                style={{ backgroundColor: groupColor(groupBalances, group.name) }}
              />
              <span>{group.name}</span>
              <span className="text-muted-foreground flex-1 text-sm font-normal whitespace-nowrap">
                {group.accounts.length} akun
              </span>
              <span className="tabular-nums">{formatCurrency(group.totalBalance, "IDR")}</span>
            </span>
          </AccordionTrigger>
          <AccordionContent className="pb-1">
            <ul className="divide-border/70 border-border/70 divide-y border-t">
              {group.accounts.map((account) => (
                <AccountRow account={account} key={account.id} />
              ))}
            </ul>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
