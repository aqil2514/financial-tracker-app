import { pushDeleteOnWrite, pushOnWrite } from "@/shared/cloud-sync/push-on-write";

// Baris yang tersentuh saat riwayat valas ditulis ulang, untuk dikirim ke cloud.
export type ForexChanges = {
  upsertedTransactionIds: Set<string>;
  deletedTransactionIds: Set<string>;
  upsertedPurchaseIds: Set<string>;
  deletedPurchaseIds: Set<string>;
  upsertedSaleIds: Set<string>;
  deletedSaleIds: Set<string>;
};

export function createForexChanges(): ForexChanges {
  return {
    upsertedTransactionIds: new Set(),
    deletedTransactionIds: new Set(),
    upsertedPurchaseIds: new Set(),
    deletedPurchaseIds: new Set(),
    upsertedSaleIds: new Set(),
    deletedSaleIds: new Set(),
  };
}

// Urutan penting: baris riwayat punya FK ke transaksi.
export async function pushForexChanges(changes: ForexChanges): Promise<void> {
  for (const id of changes.upsertedTransactionIds) await pushOnWrite("transactions", id);
  for (const id of changes.deletedPurchaseIds) await pushDeleteOnWrite("forex_purchases", id, {});
  for (const id of changes.deletedSaleIds) await pushDeleteOnWrite("forex_sales", id, {});
  for (const id of changes.upsertedPurchaseIds) await pushOnWrite("forex_purchases", id);
  for (const id of changes.upsertedSaleIds) await pushOnWrite("forex_sales", id);
  for (const id of changes.deletedTransactionIds) await pushDeleteOnWrite("transactions", id, {});
}
