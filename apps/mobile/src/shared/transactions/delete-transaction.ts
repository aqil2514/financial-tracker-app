import type { SQLiteDatabase } from "expo-sqlite";
import { detachDebtForDeletedTransaction } from "@/shared/debts/detach-debt-for-deleted-transaction";
import { detachInvestmentPurchaseForDeletedTransaction } from "@/shared/investments/detach-investment-purchase-for-deleted-transaction";
import { detachInvestmentSaleForDeletedTransaction } from "@/shared/investments/investment-sale";
import { detachForexForDeletedTransaction, recalculateForexSales } from "@/shared/forex";
import { detachThirdPartyFundsForDeletedTransaction } from "@/shared/third-party-funds";

// Hapus transaksi beserta catatan turunannya dalam satu transaksi SQLite. Hasilnya dipakai layar untuk memberi tahu
// apa saja yang ikut berubah.
export async function deleteTransaction(db: SQLiteDatabase, id: string) {
  // `as` supaya TS tidak mempersempit ke { role: "none" } (nilainya baru diisi di dalam closure).
  let result = { role: "none" } as Awaited<ReturnType<typeof detachDebtForDeletedTransaction>>;
  let investmentResult = { role: "none" } as Awaited<ReturnType<typeof detachInvestmentPurchaseForDeletedTransaction>>;
  let saleResult = { role: "none" } as Awaited<ReturnType<typeof detachInvestmentSaleForDeletedTransaction>>;
  let fundResult = { role: "none" } as Awaited<ReturnType<typeof detachThirdPartyFundsForDeletedTransaction>>;
  let forexResult = {
    deletedPurchaseIds: [],
    deletedSaleIds: [],
    deletedPairedTransactionIds: [],
    affectedAccountIds: [],
  } as Awaited<ReturnType<typeof detachForexForDeletedTransaction>>;

  await db.withTransactionAsync(async () => {
    result = await detachDebtForDeletedTransaction(db, id);
    investmentResult = await detachInvestmentPurchaseForDeletedTransaction(db, id);
    saleResult = await detachInvestmentSaleForDeletedTransaction(db, id);
    fundResult = await detachThirdPartyFundsForDeletedTransaction(db, id);
    forexResult = await detachForexForDeletedTransaction(db, id);
    await db.runAsync("DELETE FROM transactions WHERE id = ?", [id]);
    // Penjualan yang tersisa dihitung ulang supaya saldo cocok dengan unit.
    for (const accountId of forexResult.affectedAccountIds) await recalculateForexSales(db, accountId);
  });

  return { result, investmentResult, saleResult, fundResult, forexResult };
}
