import { getDb } from "@/lib/db";
import { pushDeleteTransactionOnWrite, pushDeleteOnWrite } from "@/shared/cloud-sync/push-on-write";
import { detachDebtForDeletedTransaction, type DeletedTransactionDebtInfo } from "@/shared/debts/apply-debt-transaction";
import { detachInvestmentPurchaseForDeletedTransaction } from "@/shared/investments/apply-investment-transaction";
import { detachInvestmentSaleForDeletedTransaction } from "@/shared/investments/apply-sell-investment-transaction";
import { assertForexPurchaseDeletable } from "@/shared/forex/assert-forex-purchase-deletable";
import { detachForexForDeletedTransaction } from "@/shared/forex/detach-forex-for-deleted-transaction";
import { recalculateForexSales } from "@/shared/forex/recalculate-forex-sales";
import { pushForexChanges } from "@/shared/forex/forex-changes";
import { detachThirdPartyFundsForDeletedTransaction } from "@/shared/third-party-funds";

// Hapus transaksi beserta catatan turunannya (utang/piutang, investasi, valas, titipan).
export async function deleteTransaction(id: string): Promise<DeletedTransactionDebtInfo> {
  // Guard valas SEBELUM apa pun (termasuk push ke Worker): pembelian yang unitnya sudah terpakai
  // penjualan tidak boleh dihapus, sisa unit akan negatif.
  await assertForexPurchaseDeletable(await getDb(), id);

  // Push SEBELUM hard-delete lokal, pola sama 4 tabel lain
  // (use-delete-contact.ts dst) -- gagal/offline TIDAK memblokir
  // delete lokal (fungsi ini sendiri sudah dijamin tidak pernah
  // throw, masuk antrian retry kalau perlu). Hasilnya (debtInfo
  // versi Worker) TIDAK dipakai utk toast di sini -- lihat komentar
  // describeDebtInfo soal kenapa sumbernya harus status LOKAL.
  await pushDeleteTransactionOnWrite(id);

  const db = await getDb();
  const debtInfo = await detachDebtForDeletedTransaction(db, id);
  // Beda dari debts (transaction_id SET NULL, principal tetap ada) --
  // investment_purchases TIDAK punya makna tanpa transaksi asalnya
  // (bukan tumpuan accounts.balance), jadi dihapus total alih-alih
  // dibiarkan yatim. Lihat apply-investment-transaction.ts.
  const purchaseInfo = await detachInvestmentPurchaseForDeletedTransaction(db, id);
  if (purchaseInfo.role === "purchase") {
    await pushDeleteOnWrite("investment_purchases", purchaseInfo.investmentPurchaseId, {});
  }
  // Sama alasannya untuk investment_sales (arah jual) -- juga
  // menghapus transaksi penyesuaian Realized P/L (leg kedua) lewat
  // kolom adjustment_transaction_id (FK eksplisit, migrasi 0039).
  // Dipanggil SEBELUM hard-delete leg transfer utama di bawah, pola
  // sama detachInvestmentPurchaseForDeletedTransaction. Lihat
  // apply-sell-investment-transaction.ts.
  const saleInfo = await detachInvestmentSaleForDeletedTransaction(db, id);
  if (saleInfo.role === "sale") {
    await pushDeleteOnWrite("investment_sales", saleInfo.investmentSaleId, {});
    if (saleInfo.adjustmentTransactionId != null) {
      await pushDeleteOnWrite("transactions", saleInfo.adjustmentTransactionId, {});
    }
  }
  // Beda dari debts (transaction_id SET NULL, principal tetap ada) --
  // third_party_funds TIDAK punya makna sebagai baris yatim (FK
  // ON DELETE SET NULL di skema cuma jaring pengaman, bukan perilaku
  // yang diinginkan) -- dihapus total, pola sama investment_purchases.
  // Valas: riwayat beli/jual dihapus total bersama transaksinya (pola investasi). Dua transaksi sebuah
  // penjualan saling bergantung, jadi pasangan yang ikut terhapus juga di-push sebagai hapus.
  const forexInfo = await detachForexForDeletedTransaction(db, id);
  for (const purchaseId of forexInfo.deletedPurchaseIds) {
    await pushDeleteOnWrite("forex_purchases", purchaseId, {});
  }
  for (const saleId of forexInfo.deletedSaleIds) {
    await pushDeleteOnWrite("forex_sales", saleId, {});
  }
  for (const pairedTransactionId of forexInfo.deletedAdjustmentTransactionIds) {
    await pushDeleteOnWrite("transactions", pairedTransactionId, {});
  }
  const thirdPartyInfo = await detachThirdPartyFundsForDeletedTransaction(db, id);
  for (const fundId of thirdPartyInfo.deletedThirdPartyFundIds) {
    void pushDeleteOnWrite("third_party_funds", fundId, {});
  }
  await db.execute("DELETE FROM transactions WHERE id = $1", [id]);
  // Penjualan yang tersisa dihitung ulang supaya saldo cocok dengan unit.
  for (const accountId of forexInfo.affectedAccountIds) {
    await pushForexChanges(await recalculateForexSales(db, accountId));
  }

  return debtInfo;
}
