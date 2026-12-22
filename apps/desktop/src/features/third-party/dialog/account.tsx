"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AccountForm,
  accountValuesFromEntity,
  DeleteAccountDialog,
  defaultAccountValues,
  useAccounts,
  useCreateAccount,
  useUpdateAccount,
  type AccountWithBalance,
} from "@/features/accounts";
import { useAccountLabels } from "@/shared/labels/use-account-labels";
import { useThirdPartyDialog } from "./context";

export function CreateAccountDialog() {
  const { closeDialog } = useThirdPartyDialog();
  const { onSubmit, isPending } = useCreateAccount({ onCreated: closeDialog });

  return (
    <Dialog open onOpenChange={(next) => !next && closeDialog()}>
      <DialogContent className="sm:max-w-2xl!">
        <DialogHeader>
          <DialogTitle>Tambah akun titipan</DialogTitle>
        </DialogHeader>
        <AccountForm
          hideAccountType
          defaultValues={{ ...defaultAccountValues(), account_type: "third_party" }}
          onSubmit={onSubmit}
          isPending={isPending}
        />
      </DialogContent>
    </Dialog>
  );
}

/** Ubah dan hapus akun titipan. Guard "masih ada riwayat titip/ambil" ada
 * di dalam `DeleteAccountDialog` generik, jadi berlaku juga dari halaman
 * Akun. */
export function ExistingAccountDialog({ type }: { type: "edit-account" | "delete-account" }) {
  const { dialog, closeDialog } = useThirdPartyDialog();
  const { data: accounts } = useAccounts();
  const account = accounts?.find((item) => item.id === dialog?.dataId);

  if (!account) return null;

  if (type === "delete-account") {
    return <DeleteAccountDialog account={account} open onOpenChange={(next) => !next && closeDialog()} />;
  }

  return <EditAccountDialog account={account} onClose={closeDialog} />;
}

/** Dipisah karena hook label butuh `account.id` yang sudah pasti ada. */
function EditAccountDialog({ account, onClose }: { account: AccountWithBalance; onClose: () => void }) {
  const { data: labelNames } = useAccountLabels(account.id);
  const { onSubmit, isPending } = useUpdateAccount(account, onClose);

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-2xl!">
        <DialogHeader>
          <DialogTitle>Ubah akun</DialogTitle>
        </DialogHeader>
        <AccountForm
          hideAccountType
          defaultValues={accountValuesFromEntity(account, { label_names: labelNames })}
          onSubmit={onSubmit}
          isPending={isPending}
          submitLabel="Simpan perubahan"
        />
      </DialogContent>
    </Dialog>
  );
}
