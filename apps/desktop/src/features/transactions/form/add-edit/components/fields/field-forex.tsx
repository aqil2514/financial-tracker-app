"use client";

import { useEffect } from "react";

import { formatCurrency } from "@/lib/format-currency";
import { RateField } from "@/shared/forex/rate-field";
import { useForexAccount } from "@/shared/forex/use-forex-account";
import { useForexHoldingSummary } from "@/shared/forex/use-forex-queries";
import { UnitAmountField } from "@/shared/investments/unit-amount-field";
import { useTransactionFormFields } from "../../context/transaction-form-fields-context";

export function FieldForex() {
  const { form, forexKind, forexAccountId } = useTransactionFormFields();
  const accountId = forexKind ? (forexAccountId ?? undefined) : undefined;
  const { data: account } = useForexAccount(accountId);
  const { data: holding } = useForexHoldingSummary(accountId);
  const unit = form.watch("unit");
  const rate = form.watch("price_per_unit");

  useEffect(() => {
    if (!forexKind) return;
    form.setValue("amount", Number(unit ?? 0) * Number(rate ?? 0), { shouldValidate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forexKind, unit, rate]);

  if (!forexKind) return null;
  const currency = account?.currency ?? "valas";

  return (
    <div className="space-y-4 rounded-lg border p-4">
      {holding && (
        <p className="text-muted-foreground text-sm">
          Dipegang: <span className="font-medium">{holding.remainingUnit}</span> {currency} · modal rata-rata{" "}
          {formatCurrency(holding.averageCostPerUnit, "IDR")}
        </p>
      )}
      <UnitAmountField form={form} name="unit" label={`Jumlah ${currency}`} optional={false} placeholder="Mis. 50" />
      <RateField form={form} name="price_per_unit" label={`Kurs per ${currency}`} />
      <p className="text-muted-foreground text-xs">
        {forexKind === "sale"
          ? "Modal rata-rata keluar dari akun valas, selisih kursnya dicatat di akun kas."
          : "Modal akun valas bertambah sebesar nominal di atas."}
      </p>
    </div>
  );
}
