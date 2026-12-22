"use client";

import { useState } from "react";
import Link from "next/link";

import { LetterAvatar, ListCard, ListRow, SearchInput } from "@/components/master-list";
import { QueryState } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import { useAccountGroups } from "@/hooks/resources/use-account-groups";
import { useAccounts } from "@/hooks/resources/use-accounts";
import { formatCurrency } from "@/lib/format-currency";
import { AccountGroupEditDialog } from "../form/account-group-edit-dialog";
import { DeleteAccountGroupDialog } from "./delete-account-group-dialog";

export function AccountGroupList() {
  const { data: groups, isLoading, error } = useAccountGroups();
  const { data: accounts } = useAccounts();
  const [search, setSearch] = useState("");

  if (isLoading || error || !groups) {
    return <QueryState isLoading={isLoading} error={error} />;
  }

  const query = search.trim().toLowerCase();
  const filtered = groups.filter((group) => group.name.toLowerCase().includes(query));
  const ungrouped = (accounts ?? []).filter((account) => account.group_id == null);
  // "Tanpa grup" bukan grup sungguhan, jadi ikut tersembunyi saat mencari.
  const showUngrouped = !query && ungrouped.length > 0;

  return (
    <div className="space-y-3">
      <div className="flex">
        <SearchInput placeholder="Cari grup akun..." value={search} onChange={setSearch} />
      </div>
      <ListCard
        empty={
          filtered.length === 0 &&
          !showUngrouped &&
          (query ? "Tidak ada grup yang cocok dengan pencarian." : "Belum ada grup. Tambahkan lewat tombol di atas.")
        }
      >
        {filtered.map((group) => {
          const members = (accounts ?? []).filter((account) => account.group_id === group.id);
          // Sama dengan halaman Akun: saldo grup hanya menghitung akun aktif.
          const total = members.filter((a) => a.is_active).reduce((sum, a) => sum + a.balance, 0);

          return (
            <ListRow
              key={group.id}
              leading={<LetterAvatar name={group.name} />}
              title={group.name}
              subtitle={members.length > 0 ? members.map((a) => a.name).join(", ") : "Belum ada akun"}
            >
              <div className="text-right whitespace-nowrap">
                <p className="font-bold">{formatCurrency(total, "IDR")}</p>
                <p className="text-muted-foreground text-xs">{members.length} akun</p>
              </div>
              <div className="flex gap-1">
                <AccountGroupEditDialog group={group} />
                <DeleteAccountGroupDialog group={group} />
              </div>
            </ListRow>
          );
        })}
        {showUngrouped && (
          <ListRow
            leading={<LetterAvatar name="–" className="bg-muted text-muted-foreground" />}
            title="Tanpa grup"
            subtitle={`${ungrouped.length} akun belum dikelompokkan`}
          >
            <Button variant="outline" nativeButton={false} render={<Link href="/master-data/accounts" />}>
              Atur di halaman Akun
            </Button>
          </ListRow>
        )}
      </ListCard>
    </div>
  );
}
