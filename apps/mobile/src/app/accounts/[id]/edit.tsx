import { useEffect, useRef, useState } from "react";
import { Alert, Text, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useDatabase } from "@/lib/database";
import { AccountForm } from "@/features/accounts/form/account-form";
import type { AccountFormOutput, AccountFormValues } from "@/features/accounts/form/schema";
import { OptionPicker, type OptionPickerRef } from "@/components/query/shared/option-picker";
import { CurrentBalanceField } from "@/features/accounts/content/current-balance-field";
import { correctAccountBalance } from "@/features/accounts/correct-account-balance";
import { upsertInvestmentAccount } from "@/features/accounts/upsert-investment-account";
import { upsertForexAccount } from "@/features/accounts/upsert-forex-account";
import { applyEntityLabels, loadEntityLabelNames } from "@/features/labels/entity-labels";

const CURRENT_BALANCE_SQL = `
  SELECT
    accounts.initial_balance
    + COALESCE((SELECT SUM(CASE
          WHEN t.type = 'income' THEN t.amount
          WHEN t.type = 'expense' THEN -t.amount
          WHEN t.type = 'transfer' THEN -t.amount
          ELSE 0 END)
        FROM transactions t WHERE t.account_id = accounts.id), 0)
    + COALESCE((SELECT SUM(t.amount) FROM transactions t
        WHERE t.type = 'transfer' AND t.transfer_account_id = accounts.id), 0)
    AS balance
  FROM accounts
  WHERE accounts.id = ?
`;

interface AccountRow {
  name: string;
  icon: string | null;
  color: string | null;
  group_id: string | null;
  initial_balance: number;
  description: string | null;
  is_active: number;
  account_type: "cash" | "debt" | "investment" | "third_party" | "forex";
  direction: "receivable" | "payable" | null;
  unit_label: string | null;
  current_market_value: number | null;
  forex_country: string | null;
  forex_currency: string | null;
  forex_current_rate: number | null;
}

function toFormValues(row: AccountRow, labelNames: string[]): AccountFormValues {
  return {
    kind: "account",
    name: row.name,
    icon: row.icon,
    color: row.color,
    group_id: row.group_id,
    initial_balance: row.initial_balance,
    description: row.description,
    is_active: row.is_active === 1 ? "true" : "false",
    account_type: row.account_type,
    direction: row.direction,
    unit_label: row.unit_label,
    current_market_value: row.current_market_value ?? 0,
    forex_country: row.forex_country,
    forex_currency: row.forex_currency,
    forex_current_rate: row.forex_current_rate ?? 0,
    label_names: labelNames,
  };
}

export default function EditAccountPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const db = useDatabase();
  const [defaultValues, setDefaultValues] = useState<AccountFormValues | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [otherAccounts, setOtherAccounts] = useState<{ value: string; label: string }[]>([]);
  const reassignPickerRef = useRef<OptionPickerRef>(null);
  const [originalBalance, setOriginalBalance] = useState<number | null>(null);
  const [currentBalanceInput, setCurrentBalanceInput] = useState("");

  useEffect(() => {
    db.getFirstAsync<AccountRow>(
      `SELECT accounts.name, accounts.icon, accounts.color, accounts.group_id,
              accounts.initial_balance, accounts.description, accounts.is_active,
              accounts.account_type, debt_accounts.direction,
              investment_accounts.unit_label, investment_accounts.current_market_value,
              forex_accounts.country AS forex_country, forex_accounts.currency AS forex_currency,
              forex_accounts.current_rate AS forex_current_rate
       FROM accounts
       LEFT JOIN debt_accounts ON debt_accounts.account_id = accounts.id
       LEFT JOIN investment_accounts ON investment_accounts.account_id = accounts.id
       LEFT JOIN forex_accounts ON forex_accounts.account_id = accounts.id
       WHERE accounts.id = ?`,
      [id]
    ).then(async (row) => {
      if (row) setDefaultValues(toFormValues(row, await loadEntityLabelNames(db, "account", id)));
    });

    db.getFirstAsync<{ balance: number }>(CURRENT_BALANCE_SQL, [id]).then((row) => {
      const balance = row?.balance ?? 0;
      setOriginalBalance(balance);
      setCurrentBalanceInput(String(Math.round(balance)));
    });
  }, [db, id]);

  async function saveAccountFields(values: AccountFormOutput) {
    await db.runAsync(
      `UPDATE accounts
       SET name = ?, icon = ?, color = ?, group_id = ?, initial_balance = ?, description = ?, is_active = ?
       WHERE id = ?`,
      [
        values.name,
        values.icon,
        values.color,
        values.group_id,
        values.initial_balance,
        values.description,
        values.is_active === "true" ? 1 : 0,
        id,
      ]
    );

    await applyEntityLabels(db, "account", id, values.label_names);

    if (values.account_type === "debt" && values.direction) {
      await db.runAsync(
        `INSERT INTO debt_accounts (account_id, direction) VALUES (?, ?)
         ON CONFLICT(account_id) DO UPDATE SET direction = excluded.direction`,
        [id, values.direction]
      );
    }

    if (values.account_type === "investment" && values.unit_label) {
      await upsertInvestmentAccount(db, id, values.unit_label, values.current_market_value);
    }

    if (values.account_type === "forex") {
      await upsertForexAccount(db, id, values.forex_country ?? "", values.forex_currency ?? "", values.forex_current_rate);
    }
  }

  async function handleSubmit(values: AccountFormOutput) {
    setIsPending(true);
    try {
      await saveAccountFields(values);

      if (values.account_type !== "cash") {
        router.back();
        return;
      }

      const targetBalance = Number(currentBalanceInput || "0");
      if (originalBalance == null || targetBalance === originalBalance) {
        router.back();
        return;
      }

      Alert.alert(
        "Hitung sebagai kas riil?",
        "Centang Ya kalau ini memang selisih kas fisik riil (mis. ketahuan uangnya lebih/kurang) — akan ikut dihitung di laporan cashflow. Pilih Tidak kalau cuma membenarkan salah catat administratif.",
        [
          {
            text: "Tidak",
            onPress: async () => {
              await correctAccountBalance({
                db,
                accountId: id,
                targetBalance,
                currentBalance: originalBalance,
                countAsCash: false,
              });
              router.back();
            },
          },
          {
            text: "Ya",
            onPress: async () => {
              await correctAccountBalance({
                db,
                accountId: id,
                targetBalance,
                currentBalance: originalBalance,
                countAsCash: true,
              });
              router.back();
            },
          },
        ]
      );
    } finally {
      setIsPending(false);
    }
  }

  async function deleteAccount() {
    await db.runAsync("DELETE FROM accounts WHERE id = ?", [id]);
    router.back();
  }

  async function unassignAndDelete() {
    await db.runAsync(
      "UPDATE transactions SET account_id = NULL WHERE account_id = ?",
      [id]
    );
    await db.runAsync(
      "UPDATE transactions SET transfer_account_id = NULL WHERE transfer_account_id = ?",
      [id]
    );
    await deleteAccount();
  }

  async function reassignAndDelete(targetAccountId: string) {
    await db.runAsync(
      "UPDATE transactions SET account_id = ? WHERE account_id = ?",
      [targetAccountId, id]
    );
    await db.runAsync(
      "UPDATE transactions SET transfer_account_id = ? WHERE transfer_account_id = ?",
      [targetAccountId, id]
    );
    await deleteAccount();
  }

  async function openReassignPicker() {
    const rows = await db.getAllAsync<{ id: string; name: string }>(
      "SELECT id, name FROM accounts WHERE id != ? AND account_type NOT IN ('investment', 'third_party', 'forex') ORDER BY name ASC",
      [id]
    );

    if (rows.length === 0) {
      Alert.alert("Tidak ada akun lain", "Tidak ada akun lain untuk dipindahkan transaksinya.");
      return;
    }

    setOtherAccounts(rows.map((row) => ({ value: row.id, label: row.name })));
    reassignPickerRef.current?.present();
  }

  async function handleDelete() {
    // FK third_party_funds.account_id CASCADE akan menghapus riwayat diam-diam, dan reassign tidak memindahkannya.
    const funds = await db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM third_party_funds WHERE account_id = ?",
      [id]
    );
    if ((funds?.count ?? 0) > 0) {
      Alert.alert(
        "Akun tidak bisa dihapus",
        `Akun ini masih punya ${funds?.count} riwayat titip/ambil/pindah. Hapus semua riwayatnya dulu lewat layar Dana Pihak Ketiga.`
      );
      return;
    }

    // FK forex_purchases/forex_sales.account_id CASCADE menghapus riwayat diam-diam, dan reassign tidak memindahkannya.
    const forexHistory = await db.getFirstAsync<{ count: number }>(
      `SELECT (SELECT COUNT(*) FROM forex_purchases WHERE account_id = ?)
            + (SELECT COUNT(*) FROM forex_sales WHERE account_id = ?) AS count`,
      [id, id]
    );
    if ((forexHistory?.count ?? 0) > 0) {
      Alert.alert(
        "Akun tidak bisa dihapus",
        `Akun ini masih punya ${forexHistory?.count} riwayat beli/jual valas. Hapus transaksi beli/jual-nya dulu lewat halaman Transaksi.`
      );
      return;
    }

    const row = await db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM transactions WHERE account_id = ? OR transfer_account_id = ?",
      [id, id]
    );
    const usageCount = row?.count ?? 0;

    if (usageCount === 0) {
      Alert.alert("Hapus akun ini?", "Tindakan ini tidak bisa dibatalkan.", [
        { text: "Batal", style: "cancel" },
        { text: "Hapus", style: "destructive", onPress: deleteAccount },
      ]);
      return;
    }

    Alert.alert(
      "Hapus akun ini?",
      `Akun ini masih dipakai di ${usageCount} transaksi. Pilih apa yang terjadi pada transaksi itu.`,
      [
        { text: "Batal", style: "cancel" },
        { text: "Lepas Saja & Hapus", style: "destructive", onPress: unassignAndDelete },
        { text: "Pindahkan Transaksi Dulu", onPress: openReassignPicker },
      ]
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: "Edit Akun" }} />
      <KeyboardAwareScrollView
        className="flex-1 bg-neutral-50"
        contentContainerClassName="p-4 pb-12"
        bottomOffset={20}
      >
        {defaultValues && (
          <>
            <View className="mb-4">
              {defaultValues.account_type === "debt" ? (
                <Text className="text-sm text-neutral-500">
                  Saldo akun bertipe Utang Piutang tidak bisa dikoreksi langsung di sini — saldo
                  akun ini mengikuti riwayat piutang/utang yang tersimpan. Perbaiki lewat transaksi
                  transfer atau betulkan transaksi akar penyebabnya.
                </Text>
              ) : defaultValues.account_type === "investment" ? (
                <Text className="text-sm text-neutral-500">
                  Saldo (modal) akun bertipe Investasi tidak bisa dikoreksi langsung di sini —
                  saldo akun ini mengikuti riwayat pembelian/penjualan unit. Untuk unit yang
                  kurang, pakai Catat Pembelian dengan sumber “Tanpa kas”; untuk unit yang
                  berlebih, pakai Write-off, keduanya dari layar Investasi.
                </Text>
              ) : defaultValues.account_type === "third_party" ? (
                <Text className="text-sm text-neutral-500">
                  Saldo akun bertipe Dana Pihak Ketiga tidak bisa dikoreksi langsung di sini —
                  saldo akun ini mengikuti riwayat titip/ambil/pindah yang tersimpan. Perbaiki
                  lewat layar Dana Pihak Ketiga.
                </Text>
              ) : defaultValues.account_type === "forex" ? (
                <Text className="text-sm text-neutral-500">
                  Saldo (modal) akun bertipe Valas tidak bisa dikoreksi langsung di sini — saldo
                  akun ini mengikuti riwayat beli/jual valas. Catat lewat layar Valas.
                </Text>
              ) : (
                <CurrentBalanceField value={currentBalanceInput} onChangeText={setCurrentBalanceInput} />
              )}
            </View>
            <AccountForm
              defaultValues={defaultValues}
              onSubmit={handleSubmit}
              isPending={isPending}
              submitLabel="Simpan Perubahan"
              hideKindToggle
              hideAccountTypeToggle
              onDelete={handleDelete}
            />
          </>
        )}
      </KeyboardAwareScrollView>

      <OptionPicker
        ref={reassignPickerRef}
        title="Pindahkan transaksi ke akun"
        options={otherAccounts}
        value={null}
        onSelect={reassignAndDelete}
      />
    </>
  );
}
