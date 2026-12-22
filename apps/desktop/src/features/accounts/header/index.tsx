"use client";

import { KeyboardShortcutBadge } from "@/components/keyboard-shortcut-badge";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { useAccounts } from "@/hooks/resources/use-accounts";
import { useCreateShortcut } from "@/hooks/use-create-shortcut";
import { BalanceConsistencyCheckDialog } from "@/shared/balance-consistency-check/balance-consistency-check-dialog";
import { useAccountsDialog } from "../contents/detail/dialog";

export function AccountsHeader() {
  const { openDialog } = useAccountsDialog();
  const { data: accounts } = useAccounts();

  useCreateShortcut(() => openDialog("create"));

  const active = accounts?.filter((account) => account.is_active) ?? [];
  const groupCount = new Set(active.map((account) => account.group_id).filter(Boolean)).size;

  return (
    <PageHeader
      title="Akun"
      description={accounts ? `${active.length} akun dalam ${groupCount} grup` : "Kelola akun dan saldo keuangan Anda"}
      actions={
        <div className="flex flex-wrap items-center gap-3">
          <BalanceConsistencyCheckDialog />
          <Button onClick={() => openDialog("create")}>
            Tambah Akun
            <KeyboardShortcutBadge shortcut="N" />
          </Button>
        </div>
      }
    />
  );
}
