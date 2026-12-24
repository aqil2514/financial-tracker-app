import { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useDatabase } from "@/lib/database";
import { TransactionForm, type TransactionFormRef } from "@/features/transactions/form/transaction-form";
import type { TransactionFormOutput, TransactionFormValues } from "@/features/transactions/form/schema";
import { AttachmentUploader } from "@/shared/attachments";
import { loadEntityLabelNames } from "@/features/labels/entity-labels";
import {
  DebtEditBlockedError,
  DebtSelfSettlementError,
  getTransactionDebtStatus,
} from "@/shared/debts";
import { InvestmentPurchaseEditBlockedError } from "@/shared/investments";
import { findForexRecord, ForexPurchaseDeleteBlockedError, type ForexRecord } from "@/shared/forex";
import { ThirdPartyFundEditBlockedError } from "@/shared/third-party-funds";
import { TransactionRuleError } from "@/shared/transactions/assert-transaction-rules";
import { updateTransaction } from "@/shared/transactions/save-transaction";
import { deleteTransaction } from "@/shared/transactions/delete-transaction";

interface TransactionRow {
  note: string;
  description: string | null;
  type: "income" | "expense" | "transfer";
  amount: number;
  date: string;
  category_id: string | null;
  account_id: string;
  transfer_account_id: string | null;
  contact_id: string | null;
}

function toFormValues(
  row: TransactionRow,
  contactId: string | null,
  settleDebtIds: string[],
  labelNames: string[],
  forex: ForexRecord | null
): TransactionFormValues {
  return {
    type: row.type,
    amount: row.amount,
    account_id: row.account_id,
    category_id: row.category_id,
    transfer_account_id: row.transfer_account_id,
    note: row.note,
    description: row.description,
    date: row.date,
    contact_id: contactId,
    settle_debt_ids: settleDebtIds,
    label_names: labelNames,
    unit: forex?.unit ?? null,
    rate: forex?.rate ?? null,
  };
}

async function loadDebtContactId(
  db: ReturnType<typeof useDatabase>,
  debtId: string
): Promise<string | null> {
  const debt = await db.getFirstAsync<{ contact_id: string | null }>(
    "SELECT contact_id FROM debts WHERE id = ?",
    [debtId]
  );
  return debt?.contact_id ?? null;
}

export default function EditTransactionPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const db = useDatabase();
  const formRef = useRef<TransactionFormRef>(null);
  const [defaultValues, setDefaultValues] = useState<TransactionFormValues | null>(null);
  // Membuka leg selisih kurs sebuah penjualan valas = mengubah penjualannya (transaksi utama).
  const [mainId, setMainId] = useState(id);
  const [originalContactId, setOriginalContactId] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    async function load() {
      const forex = await findForexRecord(db, id);
      const targetId = forex?.transactionId ?? id;
      const row = await db.getFirstAsync<TransactionRow>(
        "SELECT * FROM transactions WHERE id = ?",
        [targetId]
      );
      if (!row) return;
      setMainId(targetId);

      const status = await getTransactionDebtStatus(db, targetId);
      let contactId: string | null = null;
      const settleDebtIds: string[] = [];

      if (status.role === "principal") {
        contactId = await loadDebtContactId(db, status.debtId);
      } else if (status.role === "payment") {
        contactId = await loadDebtContactId(db, status.debtId);
        settleDebtIds.push(status.debtId);
      }
      // Kontak yang tersimpan di transaksi menang atas kontak debts (baris lama sebelum kolom ini ada tidak punya).
      contactId = row.contact_id ?? contactId;

      setOriginalContactId(contactId);
      const labelNames = await loadEntityLabelNames(db, "transaction", targetId);
      setDefaultValues(toFormValues(row, contactId, settleDebtIds, labelNames, forex));
    }
    load();
  }, [db, id]);

  async function handleSubmit(values: TransactionFormOutput) {
    const debtError = formRef.current?.validateDebtFields(values);
    if (debtError) {
      Alert.alert("Tidak bisa disimpan", debtError);
      return;
    }

    setIsPending(true);
    try {
      await updateTransaction(db, id, values, originalContactId);
      router.back();
    } catch (error) {
      if (
        error instanceof TransactionRuleError ||
        error instanceof InvestmentPurchaseEditBlockedError ||
        error instanceof DebtEditBlockedError ||
        error instanceof DebtSelfSettlementError
      ) {
        Alert.alert("Tidak bisa disimpan", error.message);
        return;
      }
      throw error;
    } finally {
      setIsPending(false);
    }
  }

  function handleDelete() {
    Alert.alert("Hapus transaksi ini?", "Tindakan ini tidak bisa dibatalkan.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          let deleted: Awaited<ReturnType<typeof deleteTransaction>>;
          try {
            deleted = await deleteTransaction(db, id);
          } catch (error) {
            if (error instanceof InvestmentPurchaseEditBlockedError ||
              error instanceof ThirdPartyFundEditBlockedError ||
              error instanceof ForexPurchaseDeleteBlockedError
            ) {
              Alert.alert("Tidak bisa dihapus", error.message);
              return;
            }
            throw error;
          }
          const { result, investmentResult, saleResult, fundResult, forexResult } = deleted;
          router.back();

          if (forexResult.deletedSaleIds.length > 0) {
            Alert.alert(
              "Penjualan valas ikut dihapus",
              "Baris penjualan dan transaksi pasangannya (transfer dan penyesuaian selisih kurs) dihapus bersamanya; unit kembali ke akun valas."
            );
          } else if (forexResult.deletedPurchaseIds.length > 0) {
            Alert.alert(
              "Pembelian valas ikut dihapus",
              "Riwayat pembelian yang lahir dari transaksi ini dihapus bersamanya, dan modal akun valas menyesuaikan."
            );
          }

          if (fundResult.role === "fund") {
            Alert.alert(
              "Riwayat Dana Pihak Ketiga ikut dihapus",
              "Baris riwayat titip/ambil/pindah yang lahir dari transaksi ini dihapus bersamanya, dan sisa titipan menyesuaikan."
            );
          }

          if (saleResult.role === "sale") {
            Alert.alert(
              "Penjualan investasi ikut dihapus",
              "Baris penjualan dan transaksi pasangannya (transfer dan penyesuaian P/L) dihapus bersamanya; unit kembali ke akun investasi."
            );
          }

          if (investmentResult.role === "purchase") {
            Alert.alert(
              "Pembelian investasi ikut dihapus",
              "Riwayat pembelian yang lahir dari transaksi ini dihapus bersamanya, dan modal akun investasi menyesuaikan."
            );
          }

          if (result.role === "principal") {
            Alert.alert(
              "Transaksi terkait piutang/utang dihapus",
              "Riwayat piutang/utang tetap tersimpan, cuma kehilangan tautan ke transaksi ini."
            );
          } else if (result.role === "payment") {
            Alert.alert(
              "Transaksi cicilan dihapus",
              "Cicilan ini dibatalkan — status piutang/utang terkait disesuaikan ulang."
            );
          }
        },
      },
    ]);
  }

  return (
    <>
      <Stack.Screen options={{ title: "Edit Transaksi" }} />
      <KeyboardAwareScrollView
        className="flex-1 bg-neutral-50"
        contentContainerClassName="p-4 pb-12"
        bottomOffset={20}
      >
        {defaultValues && (
          <>
            <TransactionForm
              ref={formRef}
              defaultValues={defaultValues}
              onSubmit={handleSubmit}
              isPending={isPending}
              submitLabel="Simpan Perubahan"
              onDelete={handleDelete}
              transactionId={mainId}
            />
            <AttachmentUploader transactionId={mainId} />
          </>
        )}
      </KeyboardAwareScrollView>
    </>
  );
}
