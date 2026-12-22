"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ThirdPartyTransferForm } from "../content/transfer-form";
import {
  defaultThirdPartyTransferValues,
  thirdPartyTransferSchema,
  type ThirdPartyTransferFormOutput,
  type ThirdPartyTransferFormValues,
} from "../content/transfer-form/schemas";
import { useCreateThirdPartyTransfer } from "../content/transfer-form/use-create-third-party-transfer";
import { useThirdPartyDialog } from "./context";

export function TransferDialog() {
  const { closeDialog } = useThirdPartyDialog();

  const form = useForm<ThirdPartyTransferFormValues, unknown, ThirdPartyTransferFormOutput>({
    resolver: zodResolver(thirdPartyTransferSchema),
    defaultValues: defaultThirdPartyTransferValues(),
  });

  const { onSubmit, isPending } = useCreateThirdPartyTransfer({ onCreated: closeDialog });

  return (
    <Dialog open onOpenChange={(next) => !next && closeDialog()}>
      <DialogContent className="sm:max-w-lg!">
        <DialogHeader>
          <DialogTitle>Pindahkan titipan</DialogTitle>
        </DialogHeader>
        <ThirdPartyTransferForm form={form} onSubmit={onSubmit} isPending={isPending} />
      </DialogContent>
    </Dialog>
  );
}
