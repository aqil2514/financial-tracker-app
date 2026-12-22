import { describe, expect, it } from "vitest";
import { groupByOwner, remainingFor, summarizeThirdParty } from "./summarize-third-party";

const row = (account_id: string, contact_id: string, contact_name: string, remaining: number) => ({
  account_id,
  account_name: account_id,
  contact_id,
  contact_name,
  remaining,
});

const rows = [row("bank", "k1", "Ibu", 900), row("bank", "k2", "Rina", 300), row("tunai", "k2", "Rina", 150)];

describe("summarize-third-party", () => {
  it("menghitung total, pemilik, dan tempat", () => {
    expect(summarizeThirdParty(rows)).toEqual({ total: 1350, ownerCount: 2, accountCount: 2 });
  });

  it("mengelompokkan per pemilik", () => {
    expect(groupByOwner(rows).map((group) => [group.contactName, group.total, group.rows.length])).toEqual([
      ["Ibu", 900, 1],
      ["Rina", 450, 2],
    ]);
  });

  it("mencari sisa berdasarkan akun dan nama", () => {
    expect(remainingFor(rows, "bank", " rina ")).toBe(300);
    expect(remainingFor(rows, "tunai", "Ibu")).toBe(0);
    expect(remainingFor(rows, "bank", null)).toBe(0);
  });
});
