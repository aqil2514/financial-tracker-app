import { useState } from "react";
import { Stack, useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { generateId, useDatabase } from "@/lib/database";
import { AccountForm } from "@/features/accounts/form/account-form";
import { emptyAccountValues } from "@/features/accounts/form/values";
import { upsertInvestmentAccount } from "@/features/accounts/upsert-investment-account";
import { upsertForexAccount } from "@/features/accounts/upsert-forex-account";
import type { AccountFormOutput } from "@/features/accounts/form/schema";
import { applyEntityLabels } from "@/features/labels/entity-labels";

export default function NewAccountPage() {
  const router = useRouter();
  const db = useDatabase();
  const [isPending, setIsPending] = useState(false);
  const [defaultValues] = useState(emptyAccountValues);

  async function handleSubmit(values: AccountFormOutput) {
    setIsPending(true);
    try {
      if (values.kind === "group") {
        await db.runAsync(`INSERT INTO account_groups (id, name) VALUES (?, ?)`, [
          generateId(),
          values.name,
        ]);
      } else {
        const id = generateId();
        await db.runAsync(
          `INSERT INTO accounts (id, name, icon, color, group_id, initial_balance, description, is_active, account_type)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            values.name,
            values.icon,
            values.color,
            values.group_id,
            values.initial_balance,
            values.description,
            values.is_active === "true" ? 1 : 0,
            values.account_type,
          ]
        );

        await applyEntityLabels(db, "account", id, values.label_names);

        if (values.account_type === "debt" && values.direction) {
          await db.runAsync(`INSERT INTO debt_accounts (account_id, direction) VALUES (?, ?)`, [
            id,
            values.direction,
          ]);
        }

        if (values.account_type === "investment" && values.unit_label) {
          await upsertInvestmentAccount(db, id, values.unit_label, values.current_market_value);
        }

        if (values.account_type === "forex") {
          await upsertForexAccount(db, id, values.forex_country ?? "", values.forex_currency ?? "", values.forex_current_rate);
        }
      }

      router.back();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: "Tambah Akun" }} />
      <KeyboardAwareScrollView
        className="flex-1 bg-neutral-50"
        contentContainerClassName="p-4 pb-12"
        bottomOffset={20}
      >
        <AccountForm
          defaultValues={defaultValues}
          onSubmit={handleSubmit}
          isPending={isPending}
          submitLabel="Tambah"
        />
      </KeyboardAwareScrollView>
    </>
  );
}
