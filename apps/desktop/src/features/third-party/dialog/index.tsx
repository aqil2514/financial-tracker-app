"use client";

import { CreateAccountDialog, ExistingAccountDialog } from "./account";
import { useThirdPartyDialog } from "./context";
import { RecordDialog } from "./record";
import { TransferDialog } from "./transfer";

/** Hanya dialog yang aktif yang dipasang, jadi isian form selalu mulai baru. */
export function ThirdPartyDialogs() {
  const { dialog } = useThirdPartyDialog();

  switch (dialog?.type) {
    case "record":
      return <RecordDialog />;
    case "transfer":
      return <TransferDialog />;
    case "create-account":
      return <CreateAccountDialog />;
    case "edit-account":
    case "delete-account":
      return <ExistingAccountDialog type={dialog.type} />;
    default:
      return null;
  }
}

export { ThirdPartyDialogProvider, useThirdPartyDialog } from "./context";
