"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ThirdPartyFundForm } from "../content/record-form";
import {
  defaultThirdPartyFundValues,
  thirdPartyFundSchema,
  type ThirdPartyFundFormOutput,
  type ThirdPartyFundFormValues,
} from "../content/record-form/schemas";
import { useCreateThirdPartyFund } from "../content/record-form/use-create-third-party-fund";
import { useThirdPartyDialog } from "./context";

export function RecordDialog() {
  const { closeDialog } = useThirdPartyDialog();

  const form = useForm<ThirdPartyFundFormValues, unknown, ThirdPartyFundFormOutput>({
    resolver: zodResolver(thirdPartyFundSchema),
    defaultValues: defaultThirdPartyFundValues(),
  });

  const { onSubmit, isPending } = useCreateThirdPartyFund({ onCreated: closeDialog });

  return (
    <Dialog open onOpenChange={(next) => !next && closeDialog()}>
      <DialogContent className="sm:max-w-lg!">
        <DialogHeader>
          <DialogTitle>Catat titip / ambil</DialogTitle>
        </DialogHeader>
        <ThirdPartyFundForm form={form} onSubmit={onSubmit} isPending={isPending} />
      </DialogContent>
    </Dialog>
  );
}
