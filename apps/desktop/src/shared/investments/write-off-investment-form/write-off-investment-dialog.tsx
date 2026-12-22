"use client";

import { useEffect } from "react";

import { EntityFormDialog } from "@/components/forms/entity-form-dialog";
import { WriteOffInvestmentForm } from "./write-off-investment-form";
import { useWriteOffInvestment } from "./use-write-off-investment";

type WriteOffInvestmentDialogProps = {
  /** Akun investasi yang sedang dilihat di /investments/detail. */
  investmentAccountId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Dialog "Write-off Unit" — unit yang hilang/dilepas tanpa kas yang
 * berpindah. Dikontrol dari luar karena dibuka lewat menu aksi header
 * (dialog tidak bisa dipicu langsung dari item menu). Lihat
 * use-write-off-investment.ts untuk logic-nya. */
export function WriteOffInvestmentDialog({
  investmentAccountId,
  open,
  onOpenChange,
}: WriteOffInvestmentDialogProps) {
  const { setOpen, form, onSubmit, isPending } = useWriteOffInvestment({
    investmentAccountId,
    onSuccess: () => onOpenChange(false),
  });

  // State `open` milik useEntityForm yang memicu reset form tiap dibuka.
  useEffect(() => {
    setOpen(open);
  }, [open, setOpen]);

  return (
    <EntityFormDialog
      title="Write-off unit"
      open={open}
      onOpenChange={onOpenChange}
      contentClassName="sm:!max-w-2xl"
    >
      <WriteOffInvestmentForm form={form} onSubmit={onSubmit} isPending={isPending} investmentAccountLocked />
    </EntityFormDialog>
  );
}
