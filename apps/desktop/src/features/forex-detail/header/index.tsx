"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NewForexPurchaseDialog } from "@/shared/forex/new-purchase/new-forex-purchase-dialog";
import { SellForexDialog } from "@/shared/forex/sell/sell-forex-dialog";
import { useForexAccount } from "@/shared/forex/use-forex-account";
import { useForexDetailPage } from "../page/forex-detail-page-context";
import { AccountEditDialog } from "./account-edit-dialog";

export function ForexDetailHeader() {
  const router = useRouter();
  const { account, isLoading } = useForexDetailPage();
  const { data: forexAccount } = useForexAccount(account?.id);

  const back = (
    <Button variant="outline" size="icon" aria-label="Kembali" onClick={() => router.back()}>
      <ArrowLeft />
    </Button>
  );

  if (!account) {
    return <PageHeader title={isLoading ? "Memuat akun..." : "Akun tidak ditemukan"} leading={back} />;
  }

  return (
    <PageHeader
      title={account.name}
      leading={back}
      meta={
        <>
          {forexAccount && (
            <Badge variant="secondary">
              {forexAccount.country} · {forexAccount.currency}
            </Badge>
          )}
          {account.group_name && <Badge variant="secondary">{account.group_name}</Badge>}
          {!account.is_active && <Badge variant="outline">Nonaktif</Badge>}
        </>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {forexAccount && (
            <>
              <NewForexPurchaseDialog forexAccountId={account.id} currency={forexAccount.currency} />
              <SellForexDialog forexAccountId={account.id} currency={forexAccount.currency} />
            </>
          )}
          <AccountEditDialog account={account} />
        </div>
      }
    />
  );
}
