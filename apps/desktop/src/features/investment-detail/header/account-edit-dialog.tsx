"use client";

import type { Account } from "@/lib/db";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useInvestmentAccount } from "@/shared/investments/use-investment-account";
import { useAccountLabels } from "@/shared/labels/use-account-labels";
import {
  AccountForm,
  accountValuesFromEntity,
  useUpdateAccount,
} from "@/features/accounts";
import { useAccountIsUsed } from "./use-account-is-used";

export function AccountEditDialog({
  account,
  open,
  onOpenChange,
}: {
  account: Account;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: investmentAccount } = useInvestmentAccount(account.id);
  const { data: labelNames } = useAccountLabels(account.id);
  const { data: accountTypeLocked } = useAccountIsUsed(account.id);

  const { onSubmit, isPending } = useUpdateAccount(account, () => onOpenChange(false));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl!">
        <DialogHeader>
          <DialogTitle>Ubah akun</DialogTitle>
        </DialogHeader>
        <AccountForm
          defaultValues={accountValuesFromEntity(account, {
            unit_label: investmentAccount?.unit_label,
            current_market_value: investmentAccount?.current_market_value,
            label_names: labelNames,
          })}
          onSubmit={onSubmit}
          isPending={isPending}
          submitLabel="Simpan Perubahan"
          accountTypeLocked={accountTypeLocked ?? false}
        />
      </DialogContent>
    </Dialog>
  );
}
