import { describe, expect, it } from "vitest";
import { newDebtSchema } from "./schema";

const valid = {
  debt_type: "receivable",
  contact_name: "Budi",
  amount: 50000,
  cash_account_id: "kas",
  debt_account_id: "piutang",
  date: "2026-12-01T06:00",
  note: "Pinjaman",
};

describe("newDebtSchema", () => {
  it("menerima input lengkap", () => {
    expect(newDebtSchema.safeParse(valid).success).toBe(true);
  });

  it.each([null, "", "   "])("menolak nama kontak %j", (contact_name) => {
    const result = newDebtSchema.safeParse({ ...valid, contact_name });
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual(["contact_name"]);
  });
});
