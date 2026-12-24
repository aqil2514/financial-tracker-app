import { beforeEach, describe, expect, it } from "vitest";
import { createTestEnv, MCP_TOKEN, PC_TOKEN } from "../../../test/d1";
import app from "../../index";

// Simpan, ubah, hapus lewat route sungguhan. Tanpa keterangan lain, pemanggilnya MCP.

let env: ReturnType<typeof createTestEnv>["env"];
let db: ReturnType<typeof createTestEnv>["db"];

function send(method: string, path: string, body?: unknown, token: string = MCP_TOKEN) {
  return app.request(
    path,
    {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    env
  );
}

const trx = (overrides: Record<string, unknown> = {}) => ({
  id: "t1",
  type: "expense",
  amount: 1000,
  note: "uji",
  date: "2026-12-24T12:00",
  accountId: "kas",
  ...overrides,
});

const LATER = "2099-01-01 00:00:00";

function rows(sql: string) {
  return db.prepare(sql).all() as Record<string, unknown>[];
}

async function expectRejected(response: Response, message: RegExp) {
  expect(response.status).toBe(422);
  expect(((await response.json()) as { error: string }).error).toMatch(message);
  expect(rows("SELECT id FROM transactions")).toHaveLength(0);
}

beforeEach(() => {
  ({ env, db } = createTestEnv());
  const now = "'2026-12-01 00:00:00'";
  const account = (id: string, type: string, initial = 0) =>
    `INSERT INTO accounts (id, name, account_type, initial_balance, created_at) VALUES ('${id}', '${id}', '${type}', ${initial}, ${now});`;
  db.exec(`
    ${account("kas", "cash", 100000)}
    ${account("bank", "cash")}
    ${account("piutang", "debt")}
    ${account("titip", "third_party")}
    ${account("saham", "investment")}
    INSERT INTO debt_accounts (account_id, direction, created_at) VALUES ('piutang', 'receivable', ${now});
    INSERT INTO investment_accounts (account_id, unit_label, created_at) VALUES ('saham', 'lot', ${now});
    INSERT INTO categories (id, name, type, created_at) VALUES ('gaji', 'Gaji', 'income', ${now}), ('makan', 'Makan', 'expense', ${now});
  `);
});

describe("simpan, ubah, hapus", () => {
  it("transaksi kas tersimpan, terubah, lalu terhapus (soft delete)", async () => {
    expect((await send("POST", "/transactions", trx({ categoryId: "makan" }))).status).toBe(201);

    const patch = await send("PATCH", "/transactions/t1", trx({ amount: 2500, note: "baru", updatedAt: LATER }));
    expect(patch.status).toBe(200);
    expect(rows("SELECT amount, note FROM transactions")).toEqual([{ amount: 2500, note: "baru" }]);

    expect((await send("DELETE", "/transactions/t1")).status).toBe(200);
    expect(rows("SELECT id FROM transactions WHERE deleted_at IS NULL")).toHaveLength(0);
    expect((await send("DELETE", "/transactions/t1")).status).toBe(404);
  });

  it("transfer antar kas", async () => {
    const response = await send("POST", "/transactions", trx({ type: "transfer", transferAccountId: "bank" }));
    expect(response.status).toBe(201);
  });

  it("meminjamkan membuat piutang; dibayar melunasi; hapus pelunasan membukanya lagi", async () => {
    const lend = trx({ type: "transfer", transferAccountId: "piutang", contactName: "Budi" });
    expect((await send("POST", "/transactions", lend)).status).toBe(201);
    const [debt] = rows("SELECT id, type, amount, status FROM debts");
    expect(debt).toMatchObject({ type: "receivable", amount: 1000, status: "ongoing" });

    const pay = trx({
      id: "t2",
      type: "transfer",
      accountId: "piutang",
      transferAccountId: "kas",
      contactName: "Budi",
      settleDebtIds: [debt.id],
    });
    expect((await send("POST", "/transactions", pay)).status).toBe(201);
    expect(rows("SELECT status FROM debts")).toEqual([{ status: "paid" }]);

    expect((await send("DELETE", "/transactions/t2")).status).toBe(200);
    expect(rows("SELECT status FROM debts")).toEqual([{ status: "ongoing" }]);
  });
});

describe("aturan yang ditegakkan", () => {
  it.each<[string, Record<string, unknown>, RegExp]>([
    ["nominal 0", { amount: 0 }, /Nominal/],
    ["nominal negatif", { amount: -5 }, /Nominal/],
    ["transfer ke akun yang sama", { type: "transfer", transferAccountId: "kas" }, /berbeda/],
    ["kategori beda tipe", { categoryId: "gaji" }, /Kategori/],
    ["titipan tanpa pemilik", { type: "income", accountId: "titip" }, /pemilik/],
    ["transfer antar titipan/kas", { type: "transfer", accountId: "titip", transferAccountId: "kas" }, /titipan|didukung/],
    ["piutang tanpa kontak", { type: "transfer", transferAccountId: "piutang" }, /Kontak/],
    ["pelunasan tanpa memilih piutang", { accountId: "piutang", contactName: "Budi" }, /Pilih minimal/],
    ["transaksi biasa di akun investasi", { accountId: "saham" }, /investasi/],
    ["jual investasi tanpa unit", { type: "transfer", accountId: "saham", transferAccountId: "kas" }, /unit/i],
    [
      "beli investasi settled tanpa unit",
      { type: "transfer", transferAccountId: "saham", investmentStatus: "settled" },
      /unit/i,
    ],
  ])("MCP ditolak: %s", async (_name, overrides, message) => {
    await expectRejected(await send("POST", "/transactions", trx(overrides)), message);
  });

  it("ubah juga diperiksa dan baris lama tidak berubah", async () => {
    await send("POST", "/transactions", trx());

    const patch = await send("PATCH", "/transactions/t1", trx({ amount: 0, updatedAt: LATER }));

    expect(patch.status).toBe(422);
    expect(rows("SELECT amount FROM transactions")).toEqual([{ amount: 1000 }]);
  });

  it("titipan dengan pemilik tetap tercatat", async () => {
    const response = await send("POST", "/transactions", trx({ type: "income", accountId: "titip", contactName: "Ani" }));

    expect(response.status).toBe(201);
    expect(rows("SELECT direction, amount FROM third_party_funds")).toEqual([{ direction: "in", amount: 1000 }]);
  });

  it("kiriman PC/HP tidak diperiksa ulang: diterima apa adanya supaya tidak tersangkut di antrean", async () => {
    const response = await send("POST", "/transactions", trx({ type: "income", accountId: "saham", amount: 0 }), PC_TOKEN);

    expect(response.status).toBe(201);
  });
});
