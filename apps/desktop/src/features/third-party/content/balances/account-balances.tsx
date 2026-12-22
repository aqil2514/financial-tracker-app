"use client";

import { Pencil, Trash2 } from "lucide-react";

import { QueryState } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import { useAccounts } from "@/features/accounts";
import { resolveAccountColorText } from "@/lib/account-colors";
import { resolveAccountIcon } from "@/lib/account-icons";
import { useThirdPartyDialog } from "../../dialog";
import { BalanceCard } from "./balance-card";
import { useThirdPartySummary } from "./use-third-party-summary";

export function AccountBalances() {
  const { data: accounts, isLoading, error } = useAccounts();
  const { data: rows } = useThirdPartySummary();
  const { openDialog } = useThirdPartyDialog();

  if (isLoading || error) {
    return <QueryState isLoading={isLoading} error={error} />;
  }

  const thirdPartyAccounts = (accounts ?? []).filter((account) => account.account_type === "third_party");

  if (thirdPartyAccounts.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Belum ada akun titipan. Tambahkan lewat tombol &quot;Tambah akun&quot;.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {thirdPartyAccounts.map((account) => {
        const AccountIcon = resolveAccountIcon(account.icon);
        const owners = (rows ?? []).filter((row) => row.account_id === account.id);

        return (
          <BalanceCard
            key={account.id}
            leading={
              <span className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-xl">
                <AccountIcon className={`size-5 ${resolveAccountColorText(account.color)}`} />
              </span>
            }
            title={account.name}
            subtitle={[`${owners.length} pemilik`, account.description].filter(Boolean).join(" · ")}
            total={account.balance}
            actions={
              <div className="flex gap-1">
                <Button variant="ghost" size="icon-sm" aria-label="Ubah akun" onClick={() => openDialog("edit-account", account.id)}>
                  <Pencil className="size-4" />
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label="Hapus akun" className="text-destructive" onClick={() => openDialog("delete-account", account.id)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            }
            rows={owners.map((row) => ({ key: row.contact_id, label: row.contact_name, amount: row.remaining }))}
          />
        );
      })}
    </div>
  );
}
