"use client";

import type { Account } from "@/lib/db";

type UseTransactionForexFieldsParams = {
  type: "income" | "expense" | "transfer";
  sourceAccountType: Account["account_type"] | undefined;
  destinationAccountType: Account["account_type"] | undefined;
};

// Beli = Kas -> Valas, atau pemasukan ke akun Valas (tanpa kas). Jual = Valas -> Kas.
export function useTransactionForexFields({
  type,
  sourceAccountType,
  destinationAccountType,
}: UseTransactionForexFieldsParams) {
  const destination = type === "transfer" ? destinationAccountType : undefined;
  let forexKind: "purchase" | "sale" | null = null;
  if (type === "income" && sourceAccountType === "forex") forexKind = "purchase";
  else if (sourceAccountType === "cash" && destination === "forex") forexKind = "purchase";
  else if (sourceAccountType === "forex" && destination === "cash") forexKind = "sale";

  const unsupportedForex = !forexKind && (sourceAccountType === "forex" || destination === "forex");

  function validateForexFields(values: { unit: number | null; price_per_unit: number | null }) {
    if (unsupportedForex) {
      return {
        field: "account_id" as const,
        message: "Transaksi valas hanya beli (dari Kas, atau tanpa kas sebagai pemasukan) dan jual (ke Kas).",
      };
    }
    if (!forexKind) return null;
    if (!(values.unit != null && values.unit > 0)) {
      return { field: "unit" as const, message: "Jumlah unit wajib diisi" };
    }
    if (!(values.price_per_unit != null && values.price_per_unit > 0)) {
      return { field: "price_per_unit" as const, message: "Kurs wajib diisi" };
    }
    return null;
  }

  return { forexKind, validateForexFields };
}
