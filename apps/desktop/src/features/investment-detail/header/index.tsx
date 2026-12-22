"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";

import { ListItemActionsMenu } from "@/components/list-item-actions-menu";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NewInvestmentPurchaseDialog } from "@/shared/investments/new-purchase-form/new-investment-purchase-dialog";
import { SellInvestmentDialog } from "@/shared/investments/sell-investment-form/sell-investment-dialog";
import { useInvestmentAccountLabels } from "@/shared/investments/use-investment-account-labels";
import { WriteOffInvestmentDialog } from "@/shared/investments/write-off-investment-form/write-off-investment-dialog";
import { useInvestmentDetailPage } from "../page/investment-detail-page-context";
import { AccountEditDialog } from "./account-edit-dialog";

export function InvestmentDetailHeader() {
  const router = useRouter();
  const { account, isLoading } = useInvestmentDetailPage();
  const { data: labels } = useInvestmentAccountLabels();
  const [dialog, setDialog] = useState<"edit" | "write-off" | null>(null);

  const back = (
    <Button variant="outline" size="icon" aria-label="Kembali" onClick={() => router.back()}>
      <ArrowLeft />
    </Button>
  );

  if (!account) {
    return (
      <PageHeader title={isLoading ? "Memuat akun..." : "Akun tidak ditemukan"} leading={back} />
    );
  }

  const accountLabels = (labels ?? []).filter((row) => row.account_id === account.id);

  return (
    <>
      <PageHeader
        title={account.name}
        leading={back}
        meta={
          <>
            {account.group_name && <Badge variant="secondary">{account.group_name}</Badge>}
            {accountLabels.map((row) => (
              <Badge key={row.name} variant="outline">
                {row.name}
              </Badge>
            ))}
            {!account.is_active && <Badge variant="outline">Nonaktif</Badge>}
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <NewInvestmentPurchaseDialog investmentAccountId={account.id} />
            <SellInvestmentDialog investmentAccountId={account.id} />
            <ListItemActionsMenu
              actions={[
                { label: "Ubah akun", icon: Pencil, onClick: () => setDialog("edit") },
                {
                  label: "Write-off unit (hilang atau dihibahkan)",
                  icon: Trash2,
                  variant: "destructive",
                  onClick: () => setDialog("write-off"),
                },
              ]}
            />
          </div>
        }
      />

      <AccountEditDialog
        account={account}
        open={dialog === "edit"}
        onOpenChange={(open) => setDialog(open ? "edit" : null)}
      />
      <WriteOffInvestmentDialog
        investmentAccountId={account.id}
        open={dialog === "write-off"}
        onOpenChange={(open) => setDialog(open ? "write-off" : null)}
      />
    </>
  );
}
