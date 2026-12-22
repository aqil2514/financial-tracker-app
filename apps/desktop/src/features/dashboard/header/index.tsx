"use client";

import { KeyboardShortcutBadge } from "@/components/keyboard-shortcut-badge";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { useTransactionsDialog } from "@/features/transactions";
import { useCreateShortcut } from "@/hooks/use-create-shortcut";

export function DashboardHeader() {
  const { openDialog } = useTransactionsDialog();

  useCreateShortcut(() => openDialog("create"));

  return (
    <PageHeader
      title="Beranda"
      description="Ringkasan kantong dan arus uangmu"
      actions={
        <Button onClick={() => openDialog("create")}>
          Tambah Transaksi
          <KeyboardShortcutBadge shortcut="N" />
        </Button>
      }
    />
  );
}
