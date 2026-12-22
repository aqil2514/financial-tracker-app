"use client";

import { z } from "zod";

import { Button } from "@/components/ui/button";
import { EntityFormDialog } from "@/components/forms/entity-form-dialog";
import { useAccounts } from "@/features/accounts";
import { getDb } from "@/lib/db";
import { useEntityForm } from "@/hooks/use-entity-form";
import { dependentKeysOf } from "@/lib/query-dependencies";
import { pushOnWrite } from "@/shared/cloud-sync/push-on-write";
import { FormBody, FormFooter } from "@/shared/investments/form-parts";
import { formatForexUnit } from "../forex-format";
import { useForexAccount } from "../use-forex-account";
import { useForexHoldingSummary } from "../use-forex-queries";
import { RateOrTotalField } from "./rate-or-total-field";

const updateForexRateSchema = z.object({
  current_rate: z.coerce.number().positive("Nilai harus lebih dari 0"),
});

type FormOutput = z.output<typeof updateForexRateSchema>;

// Update kurs terkini tidak membuat transaksi dan tidak mengubah accounts.balance.
// Yang tersimpan selalu kurs per unit; mode "Nilai total" hanya cara mengisinya.
export function UpdateForexRateDialog({ accountId, currentRate }: { accountId: string; currentRate: number }) {
  const { data: holding } = useForexHoldingSummary(accountId);
  const { data: forexAccount } = useForexAccount(accountId);
  const { data: accounts } = useAccounts();
  const account = accounts?.find((item) => item.id === accountId);

  const { open, setOpen, form, onSubmit, isPending } = useEntityForm({
    schema: updateForexRateSchema,
    defaultValues: () => ({ current_rate: currentRate }),
    resetOnOpen: true,
    mutationFn: async (values: FormOutput) => {
      const db = await getDb();
      await db.execute(
        "UPDATE forex_accounts SET current_rate = $1, updated_at = datetime('now') WHERE account_id = $2",
        [values.current_rate, accountId]
      );
      void pushOnWrite("forex_accounts", accountId);
    },
    invalidateKey: dependentKeysOf("accounts"),
    successMessage: "Nilai terkini berhasil diperbarui",
    errorMessage: "Gagal memperbarui nilai terkini",
  });

  const currency = forexAccount?.currency ?? "";
  const unit = holding?.remainingUnit ?? 0;

  return (
    <EntityFormDialog
      trigger={<Button variant="outline">Perbarui kurs</Button>}
      title="Perbarui kurs"
      open={open}
      onOpenChange={setOpen}
      contentClassName="sm:!max-w-md"
    >
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <FormBody subtitle={account && `${account.name} · ${formatForexUnit(unit, currency)}`}>
          <RateOrTotalField
            form={form}
            name="current_rate"
            remainingUnit={unit}
            currency={currency}
            modal={account?.balance}
          />
        </FormBody>
        <FormFooter isPending={isPending} />
      </form>
    </EntityFormDialog>
  );
}
