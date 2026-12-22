"use client";

import { Plus } from "lucide-react";
import { Controller, useWatch, type UseFormReturn } from "react-hook-form";

import { EntityFormDialog } from "@/components/forms/entity-form-dialog";
import { FormFieldText } from "@/components/forms/form-fields";
import { FormFieldDateShortcuts } from "@/components/forms/form-fields/form-field-date-shortcuts";
import { SegmentedControl } from "@/components/segmented-control";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format-currency";
import { Figures, FormBody, FormFooter, useAccountName } from "@/shared/investments/form-parts";
import { BigAmountInput } from "../big-amount-input";
import { CashAccountField } from "../cash-account-field";
import { RateField } from "../rate-field";
import { useCreateForexPurchase } from "./use-create-forex-purchase";
import type { NewForexPurchaseFormOutput, NewForexPurchaseFormValues } from "./schema";

type Props = { forexAccountId: string; currency: string };

export function NewForexPurchaseDialog({ forexAccountId, currency }: Props) {
  const { open, setOpen, form, onSubmit, isPending } = useCreateForexPurchase(forexAccountId);

  return (
    <EntityFormDialog
      trigger={
        <Button>
          <Plus />
          Catat pembelian
        </Button>
      }
      title={`Catat pembelian ${currency}`}
      open={open}
      onOpenChange={setOpen}
      contentClassName="sm:!max-w-lg"
    >
      <NewForexPurchaseForm
        form={form}
        onSubmit={onSubmit}
        isPending={isPending}
        forexAccountId={forexAccountId}
        currency={currency}
      />
    </EntityFormDialog>
  );
}

type FormProps = {
  form: UseFormReturn<NewForexPurchaseFormValues, unknown, NewForexPurchaseFormOutput>;
  onSubmit: (values: NewForexPurchaseFormOutput) => void;
  isPending: boolean;
  forexAccountId: string;
  currency: string;
};

function NewForexPurchaseForm({ form, onSubmit, isPending, forexAccountId, currency }: FormProps) {
  const accountName = useAccountName(forexAccountId);
  const source = useWatch({ control: form.control, name: "source" });
  const unit = Number(useWatch({ control: form.control, name: "unit" })) || 0;
  const rate = Number(useWatch({ control: form.control, name: "rate" })) || 0;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormBody subtitle={accountName}>
        <Controller
          control={form.control}
          name="unit"
          render={({ field, fieldState }) => (
            <BigAmountInput
              id="unit"
              label="Jumlah dibeli"
              suffix={currency}
              decimalsLimit={4}
              value={Number(field.value) || null}
              onChange={field.onChange}
              onBlur={field.onBlur}
              hint="Nominal rupiah = jumlah × kurs"
              error={fieldState.error?.message}
            />
          )}
        />
        <RateField form={form} name="rate" label={`Kurs beli (Rp per 1 ${currency})`} />
        <Controller
          control={form.control}
          name="source"
          render={({ field }) => (
            <div className="space-y-1.5">
              <SegmentedControl
                fullWidth
                label="Sumber dana"
                options={[
                  { value: "cash", label: "Dari akun kas" },
                  { value: "direct", label: "Tanpa akun kas" },
                ]}
                value={field.value}
                onChange={field.onChange}
              />
              <p className="text-muted-foreground text-[13px]">
                {source === "cash"
                  ? "Rupiah keluar dari akun kas yang dipilih."
                  : "Untuk valas yang sudah dipegang sebelumnya. Saldo kas tidak berubah."}
              </p>
            </div>
          )}
        />
        {source === "cash" && <CashAccountField form={form} name="cash_account_id" label="Akun kas" />}
        <Figures
          items={[
            {
              label: source === "cash" ? "Keluar dari akun kas" : "Modal dicatat",
              value: unit > 0 && rate > 0 ? formatCurrency(unit * rate, "IDR") : "—",
            },
          ]}
        />
        <p className="text-muted-foreground text-[13px]">
          Isi kurs yang benar-benar dibayar. Biaya admin bank dicatat sebagai pengeluaran terpisah.
        </p>
        <FormFieldText form={form} name="note" label="Catatan" placeholder="Mis. Beli USD di myBCA" />
        <FormFieldDateShortcuts form={form} name="date" />
      </FormBody>
      <FormFooter isPending={isPending} />
    </form>
  );
}
