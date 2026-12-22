import type { InvestmentPurchaseRow } from "@/shared/investments/use-investment-purchases";

/** Ringkasan lot pembelian. Baris yang unit/harganya belum diisi (order
 * masih diproses) tidak dianggap 0: dihitung terpisah di `unvaluedCount`. */
export function summarizePurchases(
  purchases: Pick<InvestmentPurchaseRow, "unit" | "price_per_unit" | "status">[]
) {
  let totalUnit = 0;
  let pending = 0;
  let settled = 0;
  let unvaluedCount = 0;

  for (const purchase of purchases) {
    totalUnit += purchase.unit ?? 0;
    if (purchase.unit == null || purchase.price_per_unit == null) {
      unvaluedCount += 1;
    } else if (purchase.status === "pending") {
      pending += purchase.unit * purchase.price_per_unit;
    } else {
      settled += purchase.unit * purchase.price_per_unit;
    }
  }

  return { totalUnit, pending, settled, unvaluedCount };
}
