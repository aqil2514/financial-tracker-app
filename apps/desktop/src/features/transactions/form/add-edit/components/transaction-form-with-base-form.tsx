"use client";

import { useRef, useState } from "react";

import { BaseForm } from "@/components/forms/base-form";
import type { PendingAttachment } from "@/shared/attachments/pending-attachment";
import { transactionSchema, defaultTransactionValues } from "../schema";
import type { TransactionFormOutput, TransactionFormValues } from "../schema";
import {
  TransactionFormFieldsProvider,
  useTransactionFormFields,
} from "../context/transaction-form-fields-context";
import { FieldNote } from "./fields/field-note";
import { FieldAccountsRow } from "./fields/field-accounts-row";
import { OptionalFields } from "./optional-fields";
import { FieldTransactionType } from "./fields/field-transaction-type";
import { FieldAmount } from "./fields/field-amount";
import { FieldContactName } from "./fields/field-contact-name";
import { FieldDebtAction } from "./fields/field-debt-action";
import { FieldInvestment } from "./fields/field-investment";
import { FieldForex } from "./fields/field-forex";
import { FieldDate } from "./fields/field-date";
import { CreateAccountDialog } from "./fields/create-account-dialog";
import { CreateCategoryDialog } from "./fields/create-category-dialog";

type TransactionFormWithBaseFormProps = {
  defaultValues: Partial<TransactionFormValues>;
  onSubmit: (values: TransactionFormOutput) => void;
  isPending: boolean;
  submitLabel?: string;
  transactionId?: string;
  pendingAttachments?: PendingAttachment[];
  onPendingAttachmentsChange?: (attachments: PendingAttachment[]) => void;
};

export function TransactionFormWithBaseForm({
  defaultValues,
  onSubmit,
  isPending,
  submitLabel = "Simpan",
  transactionId,
  pendingAttachments,
  onPendingAttachmentsChange,
}: TransactionFormWithBaseFormProps) {
  // Dibekukan saat form dibuka: induk yang render ulang (mis. saat lampiran
  // ditambahkan) tidak boleh me-reset isian yang sedang diketik.
  const [initialValues] = useState<TransactionFormValues>(() => ({
    ...defaultTransactionValues(),
    ...defaultValues,
  }));
  const handleSubmitRef = useRef<(values: TransactionFormOutput) => void>(onSubmit);

  function submitViaRef(values: TransactionFormOutput) {
    handleSubmitRef.current(values);
  }

  return (
    <BaseForm<TransactionFormValues, TransactionFormOutput>
      schema={transactionSchema}
      defaultValues={initialValues}
      onSubmit={submitViaRef}
      isPending={isPending}
      submitLabel={submitLabel}
      cancelable
    >
      {(form) => (
        <TransactionFormFieldsProvider
          form={form}
          onSubmit={onSubmit}
          handleSubmitRef={handleSubmitRef}
          transactionId={transactionId}
          isPending={isPending}
          pendingAttachments={pendingAttachments}
          onPendingAttachmentsChange={onPendingAttachmentsChange}
        >
          <div className="max-h-[70vh] space-y-4 overflow-y-auto px-1">
            <FieldTransactionType />
            <FieldAmount />
            <FieldNote />
            <FieldAccountsRow />
            <RequiredContact />
            <FieldDebtAction />
            <FieldInvestment />
            <FieldForex />
            <FieldDate />
            <OptionalFields />
          </div>
          <CreateAccountDialog />
          <CreateCategoryDialog />
        </TransactionFormFieldsProvider>
      )}
    </BaseForm>
  );
}

/** Kontak hanya tampil di bagian utama kalau wajib (akun utang piutang). */
function RequiredContact() {
  const { involvesDebtAccount } = useTransactionFormFields();
  return involvesDebtAccount ? <FieldContactName /> : null;
}
