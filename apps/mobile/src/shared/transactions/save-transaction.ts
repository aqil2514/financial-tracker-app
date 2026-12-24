import type { SQLiteDatabase } from "expo-sqlite";
import { generateId } from "@/lib/database/generate-id";
import type { TransactionFormOutput } from "@/features/transactions/form/schema";
import { applyEntityLabels } from "@/features/labels/entity-labels";
import { applyDebtTransaction } from "@/shared/debts/apply-debt-transaction";
import { applyDirectDebtTransaction } from "@/shared/debts/apply-direct-debt-transaction";
import { applyDebtTransactionEdit } from "@/shared/debts/apply-debt-transaction-edit";
import { applyDirectDebtTransactionEdit } from "@/shared/debts/apply-direct-debt-transaction-edit";
import { cleanupStaleDebtOnAccountChange } from "@/shared/debts/cleanup-stale-debt-on-account-change";
import { getTransactionDebtStatus } from "@/shared/debts/transaction-debt-status";
import { applyInvestmentTransactionEdit } from "@/shared/investments/apply-investment-transaction-edit";
import { getTransactionInvestmentSale } from "@/shared/investments/investment-sale";
import { assertForexChange, findForexRecord, getForexKind, writeForexRecord } from "@/shared/forex";
import { getTransactionThirdPartyFund } from "@/shared/third-party-funds";
import { assertTransactionRules, TransactionRuleError } from "./assert-transaction-rules";

// Nominal transaksi valas selalu unit × kurs, tanpa kategori.
async function prepareForex(db: SQLiteDatabase, values: TransactionFormOutput) {
  const kind = await getForexKind(db, values);
  if (!kind) return { kind, values };
  const amount = (values.unit ?? 0) * (values.rate ?? 0);
  return { kind, values: { ...values, amount, category_id: null } };
}

// Field yang hanya milik satu tipe dibuang, supaya sisa isian tipe sebelumnya tidak ikut tersimpan.
function normalize(values: TransactionFormOutput): TransactionFormOutput {
  return values.type === "transfer"
    ? { ...values, category_id: null }
    : { ...values, transfer_account_id: null };
}

async function isDebtAccount(db: SQLiteDatabase, accountId: string) {
  const row = await db.getFirstAsync<{ account_type: string }>("SELECT account_type FROM accounts WHERE id = ?", [
    accountId,
  ]);
  return row?.account_type === "debt";
}

export async function createTransaction(db: SQLiteDatabase, input: TransactionFormOutput): Promise<string> {
  const { kind: forexKind, values } = await prepareForex(db, normalize(input));
  if (forexKind) await assertForexChange(db, null, forexKind, values);
  await assertTransactionRules(db, values);
  const transactionId = generateId();

  // Satu transaksi SQLite: gagal di catatan utang tidak boleh meninggalkan transaksi setengah jadi.
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO transactions
        (id, note, description, type, amount, date, category_id, account_id, transfer_account_id, contact_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        transactionId,
        values.note,
        values.description,
        values.type,
        values.amount,
        values.date,
        values.category_id,
        values.account_id,
        values.transfer_account_id,
        values.contact_id,
      ]
    );

    await applyEntityLabels(db, "transaction", transactionId, values.label_names);

    const debtInput = {
      db,
      transactionId,
      accountId: values.account_id,
      contactId: values.contact_id,
      amount: values.amount,
      date: values.date,
      settleDebtIds: values.settle_debt_ids,
    };
    if (values.type === "transfer") {
      await applyDebtTransaction({ ...debtInput, type: values.type, transferAccountId: values.transfer_account_id });
    } else if (await isDebtAccount(db, values.account_id)) {
      await applyDirectDebtTransaction({ ...debtInput, type: values.type });
    }

    if (forexKind) await writeForexRecord(db, transactionId, null, forexKind, values);
  });

  return transactionId;
}

type StoredTransaction = {
  type: "income" | "expense" | "transfer";
  amount: number;
  account_id: string;
  transfer_account_id: string | null;
  contact_id: string | null;
};

// `originalContactId`: kontak yang ditampilkan form saat dibuka (baris lama menyimpannya di debts).
export async function updateTransaction(
  db: SQLiteDatabase,
  id: string,
  input: TransactionFormOutput,
  originalContactId: string | null
): Promise<void> {
  // Membuka leg selisih kurs sebuah penjualan valas = mengubah penjualannya (transaksi utama).
  const previousForex = await findForexRecord(db, id);
  if (previousForex) id = previousForex.transactionId;
  const { kind: forexKind, values } = await prepareForex(db, normalize(input));
  const original = await db.getFirstAsync<StoredTransaction>("SELECT * FROM transactions WHERE id = ?", [id]);
  if (!original) return;

  // Kedua leg penjualan investasi (transfer + penyesuaian P/L) nilainya turunan dari average cost saat dijual.
  if ((await getTransactionInvestmentSale(db, id)).role === "sale") {
    throw new TransactionRuleError(
      "Transaksi ini bagian dari penjualan investasi. Hapus transaksinya (penjualan ikut terhapus), lalu catat ulang dari layar Investasi."
    );
  }
  // third_party_funds menyimpan akun, kontak, arah, dan nominal sendiri.
  if ((await getTransactionThirdPartyFund(db, id)).role === "fund") {
    throw new TransactionRuleError(
      "Transaksi ini bagian dari riwayat Dana Pihak Ketiga. Ubah nominal/tanggal/catatannya dari layar Dana Pihak Ketiga, atau hapus lalu catat ulang."
    );
  }
  if (forexKind || previousForex) await assertForexChange(db, previousForex, forexKind, values);
  await assertTransactionRules(db, values);

  const dangerousFieldsChanged =
    values.type !== original.type ||
    values.account_id !== original.account_id ||
    values.transfer_account_id !== original.transfer_account_id ||
    values.amount !== original.amount ||
    values.contact_id !== originalContactId;

  await db.withTransactionAsync(async () => {
    await applyInvestmentTransactionEdit({
      db,
      transactionId: id,
      type: values.type,
      accountId: values.account_id,
      transferAccountId: values.transfer_account_id,
      date: values.date,
    });

    await cleanupStaleDebtOnAccountChange(
      db,
      id,
      { accountId: original.account_id, transferAccountId: original.transfer_account_id },
      { accountId: values.account_id, transferAccountId: values.transfer_account_id }
    );

    await db.runAsync(
      `UPDATE transactions
       SET note = ?, description = ?, type = ?, amount = ?, date = ?,
           category_id = ?, account_id = ?, transfer_account_id = ?, contact_id = ?
       WHERE id = ?`,
      [
        values.note,
        values.description,
        values.type,
        values.amount,
        values.date,
        values.category_id,
        values.account_id,
        values.transfer_account_id,
        values.contact_id,
        id,
      ]
    );
    await applyEntityLabels(db, "transaction", id, values.label_names);

    // Status di-query SETELAH cleanup: cleanup bisa sudah melepas peran transaksi ini.
    const status = await getTransactionDebtStatus(db, id);
    const debtInput = {
      db,
      transactionId: id,
      accountId: values.account_id,
      contactId: values.contact_id,
      amount: values.amount,
      date: values.date,
      settleDebtIds: values.settle_debt_ids,
      status,
      dangerousFieldsChanged,
    };
    if (values.type === "transfer") {
      await applyDebtTransactionEdit({
        ...debtInput,
        type: values.type,
        transferAccountId: values.transfer_account_id,
      });
    } else if (await isDebtAccount(db, values.account_id)) {
      await applyDirectDebtTransactionEdit({ ...debtInput, type: values.type });
    }

    if (forexKind || previousForex) await writeForexRecord(db, id, previousForex, forexKind, values);
  });
}
