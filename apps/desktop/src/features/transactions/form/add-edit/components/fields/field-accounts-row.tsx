import { ArrowLeftRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTransactionFormFields } from "../../context/transaction-form-fields-context";
import { FieldAccountId } from "./field-account-id";
import { FieldTransferAccountOrCategory } from "./field-transfer-account-or-category";

/** Akun + kategori berdampingan; untuk transfer jadi Dari ⇄ Ke. */
export function FieldAccountsRow() {
  const { form, type, debtFieldsLocked } = useTransactionFormFields();

  if (type !== "transfer") {
    return (
      <div className="grid items-start gap-3 sm:grid-cols-2">
        <FieldAccountId />
        <FieldTransferAccountOrCategory />
      </div>
    );
  }

  function swapAccounts() {
    const from = form.getValues("account_id");
    const to = form.getValues("transfer_account_id");
    form.setValue("account_id", to ?? "", { shouldDirty: true });
    form.setValue("transfer_account_id", from || null, { shouldDirty: true });
  }

  return (
    <div className="grid items-start gap-3 sm:grid-cols-[1fr_auto_1fr]">
      <FieldAccountId />
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className="justify-self-center sm:mt-5.5"
        onClick={swapAccounts}
        disabled={debtFieldsLocked}
        aria-label="Tukar akun"
      >
        <ArrowLeftRight className="size-4" />
      </Button>
      <FieldTransferAccountOrCategory />
    </div>
  );
}
