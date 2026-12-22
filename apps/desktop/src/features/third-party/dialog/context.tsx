"use client";

import { createDialogQueryContext } from "@/provider/dialog-query-state";

export type ThirdPartyDialogType =
  | "record"
  | "transfer"
  | "create-account"
  | "edit-account"
  | "delete-account";

const { DialogProvider, useDialog } = createDialogQueryContext<ThirdPartyDialogType>();

export { DialogProvider as ThirdPartyDialogProvider };
export { useDialog as useThirdPartyDialog };
