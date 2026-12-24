import { describe, expect, it } from "vitest";
import { checkTransactionRules, type RuleTransaction } from "./transaction-rules";

const base: RuleTransaction = {
  type: "expense",
  amount: 1000,
  accountId: "a",
  transferAccountId: null,
  accountType: "cash",
  categoryType: null,
};

// Kasus yang sama diuji di desktop, mobile, dan worker.
describe("checkTransactionRules", () => {
  it.each<[string, Partial<RuleTransaction>]>([
    ["pengeluaran biasa", {}],
    ["kategori setipe", { categoryType: "expense" }],
    ["transfer ke akun lain", { type: "transfer", transferAccountId: "b" }],
    ["perolehan investasi tanpa kas senilai 0", { type: "income", accountType: "investment", amount: 0 }],
    ["kategori diabaikan untuk transfer", { type: "transfer", transferAccountId: "b", categoryType: "income" }],
  ])("menerima %s", (_name, overrides) => {
    expect(checkTransactionRules({ ...base, ...overrides })).toBeNull();
  });

  it.each<[string, Partial<RuleTransaction>, RegExp]>([
    ["nominal 0", { amount: 0 }, /Nominal/],
    ["nominal negatif", { amount: -1 }, /Nominal/],
    ["write-off senilai 0", { accountType: "investment", amount: 0 }, /Nominal/],
    ["transfer tanpa akun tujuan", { type: "transfer" }, /wajib/],
    ["transfer ke akun yang sama", { type: "transfer", transferAccountId: "a" }, /berbeda/],
    ["kategori beda tipe", { categoryType: "income" }, /kategori/i],
  ])("menolak %s", (_name, overrides, message) => {
    expect(checkTransactionRules({ ...base, ...overrides })).toMatch(message);
  });
});
