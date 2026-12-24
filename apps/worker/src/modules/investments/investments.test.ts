import { beforeEach, describe, expect, it } from "vitest";
import { createTestEnv, MCP_TOKEN, PC_TOKEN } from "../../../test/d1";
import app from "../../index";

// Transaksi investasi lewat route sungguhan, pemanggil MCP kecuali disebut lain.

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

const DATE = "2026-12-24T12:00";
const LATER = "2099-01-01 00:00:00";

const trx = (overrides: Record<string, unknown> = {}) => ({
  id: "beli",
  type: "transfer",
  amount: 1_000_000,
  note: "uji",
  date: DATE,
  accountId: "kas",
  transferAccountId: "saham",
  ...overrides,
});

// 100 unit @ 10.000 dari kas, sudah settled.
const settledBuy = (overrides: Record<string, unknown> = {}) =>
  trx({ unit: 100, pricePerUnit: 10_000, investmentStatus: "settled", ...overrides });

const sell = (overrides: Record<string, unknown> = {}) =>
  trx({ id: "jual", amount: 1, accountId: "saham", transferAccountId: "kas", unit: 40, pricePerUnit: 12_000, ...overrides });

function rows(sql: string) {
  return db.prepare(sql).all() as Record<string, unknown>[];
}

const transactions = () =>
  rows("SELECT id, type, amount, account_id, transfer_account_id FROM transactions WHERE deleted_at IS NULL ORDER BY rowid");
const purchases = () =>
  rows("SELECT * FROM investment_purchases WHERE deleted_at IS NULL ORDER BY rowid");
const sales = () => rows("SELECT * FROM investment_sales WHERE deleted_at IS NULL ORDER BY rowid");

function balance(accountId: string) {
  const [row] = rows(`
    SELECT initial_balance
      + COALESCE((SELECT SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END) FROM transactions
                  WHERE account_id = accounts.id AND deleted_at IS NULL), 0)
      + COALESCE((SELECT SUM(amount) FROM transactions
                  WHERE transfer_account_id = accounts.id AND type = 'transfer' AND deleted_at IS NULL), 0) AS balance
    FROM accounts WHERE id = '${accountId}'`);
  return row.balance;
}

async function ok(response: Response) {
  expect(response.status, await response.clone().text()).toBeLessThan(300);
  return (await response.json()) as Record<string, unknown>;
}

async function rejected(response: Response, message: RegExp) {
  expect(response.status).toBe(422);
  expect(((await response.json()) as { error: string }).error).toMatch(message);
}

// Jual pending tidak punya route sendiri untuk MCP: barisnya datang dari push PC.
const pendingSale = (overrides: Record<string, unknown> = {}) =>
  send(
    "POST",
    "/investments/sales/push",
    {
      id: "s1",
      accountId: "saham",
      transactionId: null,
      adjustmentTransactionId: null,
      unit: 40,
      pricePerUnit: 12_000,
      averageCostPerUnit: null,
      realizedPl: null,
      date: DATE,
      status: "pending",
      ...overrides,
    },
    PC_TOKEN
  );

beforeEach(() => {
  ({ env, db } = createTestEnv());
  const now = "'2026-12-01 00:00:00'";
  const account = (id: string, type: string, initial = 0) =>
    `INSERT INTO accounts (id, name, account_type, initial_balance, created_at) VALUES ('${id}', '${id}', '${type}', ${initial}, ${now});`;
  db.exec(`
    ${account("kas", "cash", 5_000_000)}
    ${account("saham", "investment")}
    INSERT INTO investment_accounts (account_id, unit_label, created_at) VALUES ('saham', 'lembar', ${now});
  `);
});

describe("beli", () => {
  it("tanpa status: tercatat pending, unit dan harga boleh kosong", async () => {
    await ok(await send("POST", "/transactions", trx()));

    expect(purchases()).toMatchObject([
      { account_id: "saham", transaction_id: "beli", unit: null, price_per_unit: null, status: "pending" },
    ]);
    expect(balance("saham")).toBe(1_000_000);
    expect(balance("kas")).toBe(4_000_000);
  });

  it("pembelian pending tidak bisa dijual", async () => {
    await ok(await send("POST", "/transactions", trx({ unit: 100, pricePerUnit: 10_000 })));

    await rejected(await send("POST", "/transactions", sell({ unit: 1 })), /melebihi/);
    expect(sales()).toHaveLength(0);
    expect(transactions()).toHaveLength(1);
  });

  it("hibah tanpa nilai: income 0 di akun investasi, unit bisa dijual", async () => {
    const body = { id: "p-hibah", accountId: "saham", amount: 0, unit: 10, pricePerUnit: 500, date: DATE, note: "uji" };
    await ok(await send("POST", "/investments/purchases/direct", body));

    expect(transactions()).toMatchObject([{ type: "income", amount: 0, account_id: "saham" }]);
    expect(purchases()).toMatchObject([{ id: "p-hibah", unit: 10, price_per_unit: 500, status: "settled" }]);
    expect(balance("kas")).toBe(5_000_000);
    await ok(await send("POST", "/transactions", sell({ unit: 10 })));
  });

  it("pembelian langsung yang dikirim ulang tidak dobel", async () => {
    const body = { id: "p1", accountId: "saham", amount: 5_000, unit: 10, pricePerUnit: 500, date: DATE, note: "uji" };
    const first = await ok(await send("POST", "/investments/purchases/direct", body));
    const second = await ok(await send("POST", "/investments/purchases/direct", { ...body, updatedAt: LATER }));

    expect(second.transactionId).toBe(first.transactionId);
    expect(transactions()).toHaveLength(1);
    expect(purchases()).toHaveLength(1);
  });

  it("pembelian langsung ke akun kas ditolak", async () => {
    const body = { id: "p1", accountId: "kas", amount: 0, unit: 10, pricePerUnit: 500, date: DATE, note: "uji" };

    await rejected(await send("POST", "/investments/purchases/direct", body), /investment/);
    expect(transactions()).toHaveLength(0);
  });
});

describe("jual", () => {
  beforeEach(async () => {
    await ok(await send("POST", "/transactions", settledBuy()));
  });

  it("untung: nominal dihitung dari average cost, selisihnya jadi pemasukan di kas", async () => {
    await ok(await send("POST", "/transactions", sell()));

    const [, transfer, adjustment] = transactions();
    expect(transfer).toMatchObject({ id: "jual", amount: 400_000 });
    expect(adjustment).toMatchObject({ type: "income", amount: 80_000, account_id: "kas" });
    expect(sales()).toMatchObject([
      { transaction_id: "jual", average_cost_per_unit: 10_000, realized_pl: 80_000, status: "settled" },
    ]);
    expect(balance("saham")).toBe(600_000);
    expect(balance("kas")).toBe(4_480_000);
  });

  it("rugi: selisihnya jadi pengeluaran di kas", async () => {
    await ok(await send("POST", "/transactions", sell({ pricePerUnit: 7_000 })));

    expect(transactions()[2]).toMatchObject({ type: "expense", amount: 120_000, account_id: "kas" });
    expect(sales()).toMatchObject([{ realized_pl: -120_000 }]);
    expect(balance("kas")).toBe(4_280_000);
  });

  it("harga sama dengan average cost: tanpa transaksi penyesuaian", async () => {
    await ok(await send("POST", "/transactions", sell({ pricePerUnit: 10_000 })));

    expect(transactions()).toHaveLength(2);
    expect(sales()).toMatchObject([{ realized_pl: 0, adjustment_transaction_id: null }]);
  });

  it("melebihi sisa unit ditolak tanpa menulis apa pun", async () => {
    await rejected(await send("POST", "/transactions", sell({ unit: 101 })), /melebihi/);
    expect(transactions()).toHaveLength(1);
    expect(sales()).toHaveLength(0);
  });

  it("ubah: penjualan dan penyesuaian lama diganti yang baru", async () => {
    await ok(await send("POST", "/transactions", sell()));

    await ok(await send("PATCH", "/transactions/jual", sell({ unit: 100, pricePerUnit: 11_000, updatedAt: LATER })));

    expect(sales()).toMatchObject([{ unit: 100, realized_pl: 100_000 }]);
    expect(transactions()).toHaveLength(3);
    expect(balance("saham")).toBe(0);
    expect(balance("kas")).toBe(5_100_000);
  });

  it("ubah melebihi sisa ditolak, penjualan lama tetap", async () => {
    await ok(await send("POST", "/transactions", sell()));

    await rejected(await send("PATCH", "/transactions/jual", sell({ unit: 101, updatedAt: LATER })), /melebihi/);
    expect(sales()).toMatchObject([{ unit: 40 }]);
    expect(balance("kas")).toBe(4_480_000);
  });

  it("hapus: saldo dan unit kembali", async () => {
    await ok(await send("POST", "/transactions", sell()));

    await ok(await send("DELETE", "/transactions/jual"));

    expect(sales()).toHaveLength(0);
    expect(transactions()).toHaveLength(1);
    expect(balance("saham")).toBe(1_000_000);
    expect(balance("kas")).toBe(4_000_000);
  });
});

describe("jual pending: settle dan hapus", () => {
  beforeEach(async () => {
    await ok(await send("POST", "/transactions", settledBuy()));
    await ok(await pendingSale());
  });

  it("belum menyentuh kas, tapi unitnya sudah terpotong", async () => {
    expect(transactions()).toHaveLength(1);
    await rejected(await send("POST", "/transactions", sell({ unit: 61 })), /melebihi/);
  });

  it("settle membuat transfer dan penyesuaian dengan average cost saat itu", async () => {
    await ok(await send("POST", "/transactions", settledBuy({ id: "beli2", amount: 2_000_000, pricePerUnit: 20_000 })));

    await ok(await send("POST", "/investments/sales/s1/settle", { transferAccountId: "kas" }));

    expect(sales()).toMatchObject([{ status: "settled", average_cost_per_unit: 15_000, realized_pl: -120_000 }]);
    expect(balance("saham")).toBe(2_400_000);
    expect(balance("kas")).toBe(2_480_000);
    await rejected(await send("POST", "/investments/sales/s1/settle", { transferAccountId: "kas" }), /sudah settled/);
    await rejected(await send("DELETE", "/investments/sales/s1"), /hapus transaksinya/);
  });

  it("hapus pending: unit bisa dijual lagi", async () => {
    await ok(await send("DELETE", "/investments/sales/s1"));

    expect(sales()).toHaveLength(0);
    await ok(await send("POST", "/transactions", sell({ unit: 100 })));
  });

  it("baris yang tidak ada: 404", async () => {
    expect((await send("POST", "/investments/sales/tidak-ada/settle", { transferAccountId: "kas" })).status).toBe(404);
    expect((await send("DELETE", "/investments/sales/tidak-ada")).status).toBe(404);
  });
});

describe("ubah dan hapus pembelian", () => {
  it("isi ulang unit dan harga menjadikan baris baru settled", async () => {
    await ok(await send("POST", "/transactions", trx()));

    await ok(await send("PATCH", "/transactions/beli", settledBuy({ updatedAt: LATER })));

    expect(purchases()).toMatchObject([{ unit: 100, price_per_unit: 10_000, status: "settled" }]);
  });

  it("mengurangi unit di bawah yang sudah terjual ditolak", async () => {
    await ok(await send("POST", "/transactions", settledBuy()));
    await ok(await send("POST", "/transactions", sell()));

    await rejected(await send("PATCH", "/transactions/beli", settledBuy({ unit: 39, updatedAt: LATER })), /sisa unit/);
    expect(purchases()).toMatchObject([{ unit: 100 }]);
  });

  it("hapus transaksi beli menghapus baris pembeliannya", async () => {
    await ok(await send("POST", "/transactions", settledBuy()));

    await ok(await send("DELETE", "/transactions/beli"));

    expect(purchases()).toHaveLength(0);
    expect(balance("saham")).toBe(0);
    expect(balance("kas")).toBe(5_000_000);
  });

  it("ganti catatan saja: unit, harga, dan status tetap", async () => {
    await ok(await send("POST", "/transactions", settledBuy()));

    await ok(await send("PATCH", "/transactions/beli", trx({ note: "ganti", updatedAt: LATER })));

    expect(purchases()).toMatchObject([{ unit: 100, price_per_unit: 10_000, status: "settled" }]);
  });

  it("ganti catatan saja pada pembelian yang sebagian sudah terjual tidak ditolak", async () => {
    await ok(await send("POST", "/transactions", settledBuy()));
    await ok(await send("POST", "/transactions", sell()));

    await ok(await send("PATCH", "/transactions/beli", trx({ note: "ganti", updatedAt: LATER })));

    expect(purchases()).toMatchObject([{ unit: 100, status: "settled" }]);
  });

  it("pembelian langsung tanpa catatan diberi catatan bawaan", async () => {
    const body = { id: "p1", accountId: "saham", amount: 0, unit: 10, pricePerUnit: 500, date: DATE };

    await ok(await send("POST", "/investments/purchases/direct", body));

    expect(rows("SELECT note FROM transactions")).toEqual([{ note: "Pembelian investasi langsung" }]);
  });

  it("ubah pembelian langsung tetap menyimpan unit dan harganya", async () => {
    const body = { id: "p1", accountId: "saham", amount: 5_000, unit: 10, pricePerUnit: 500, date: DATE, note: "uji" };
    const { transactionId } = await ok(await send("POST", "/investments/purchases/direct", body));

    const patch = { type: "income", amount: 6_000, note: "revisi", date: DATE, accountId: "saham", updatedAt: LATER };
    await ok(await send("PATCH", `/transactions/${transactionId}`, patch));

    expect(purchases()).toMatchObject([{ id: "p1", unit: 10, price_per_unit: 500, status: "settled" }]);
  });
});

describe("write-off", () => {
  const writeOff = (overrides: Record<string, unknown> = {}) => ({
    id: "wo1",
    accountId: "saham",
    unit: 30,
    note: "uji",
    date: DATE,
    ...overrides,
  });

  beforeEach(async () => {
    await ok(await send("POST", "/transactions", settledBuy()));
  });

  it("mengurangi saldo sebesar average cost tanpa menyentuh kas", async () => {
    await ok(await send("POST", "/investments/write-off", writeOff()));

    expect(transactions()[1]).toMatchObject({ type: "expense", amount: 300_000, account_id: "saham" });
    expect(sales()).toMatchObject([{ price_per_unit: 0, realized_pl: -300_000, status: "settled" }]);
    expect(balance("saham")).toBe(700_000);
    expect(balance("kas")).toBe(4_000_000);
  });

  it("tanpa catatan diberi catatan bawaan dan tidak dihitung sebagai arus kas", async () => {
    await ok(await send("POST", "/investments/write-off", writeOff({ note: undefined })));

    expect(rows("SELECT note, is_cash_neutral FROM transactions WHERE type = 'expense'")).toEqual([
      { note: "Write-off unit investasi", is_cash_neutral: 1 },
    ]);
  });

  it("hapus transaksinya mengembalikan unit dan saldo", async () => {
    const { transactionId } = await ok(await send("POST", "/investments/write-off", writeOff()));

    await ok(await send("DELETE", `/transactions/${transactionId}`));

    expect(sales()).toHaveLength(0);
    expect(balance("saham")).toBe(1_000_000);
    await ok(await send("POST", "/transactions", sell({ unit: 100 })));
  });

  it("dipindah ke akun kas: jadi pengeluaran biasa, unit kembali", async () => {
    const { transactionId } = await ok(await send("POST", "/investments/write-off", writeOff()));

    const patch = { type: "expense", amount: 5_000, note: "salah akun", date: DATE, accountId: "kas", updatedAt: LATER };
    await ok(await send("PATCH", `/transactions/${transactionId}`, patch));

    expect(sales()).toHaveLength(0);
    expect(transactions()[1]).toMatchObject({ amount: 5_000, account_id: "kas" });
  });

  it.each<[string, Record<string, unknown>, RegExp]>([
    ["melebihi sisa unit", { unit: 101 }, /melebihi/],
    ["bukan akun investasi", { accountId: "kas" }, /investment/],
    ["akun tidak ada", { accountId: "hilang" }, /tidak ditemukan/],
  ])("ditolak: %s", async (_name, overrides, message) => {
    await rejected(await send("POST", "/investments/write-off", writeOff(overrides)), message);
    expect(transactions()).toHaveLength(1);
  });

  it("dikirim ulang dengan id sama ditolak, tidak dobel", async () => {
    await ok(await send("POST", "/investments/write-off", writeOff()));

    await rejected(await send("POST", "/investments/write-off", writeOff({ updatedAt: LATER })), /sudah pernah/);
    expect(sales()).toHaveLength(1);
  });

  it("ubah transaksinya: nominal tetap dari average cost, bukan dari kiriman", async () => {
    const { transactionId } = await ok(await send("POST", "/investments/write-off", writeOff()));

    const patch = { type: "expense", amount: 1, note: "revisi", date: DATE, accountId: "saham", updatedAt: LATER };
    await ok(await send("PATCH", `/transactions/${transactionId}`, patch));

    expect(transactions()[1]).toMatchObject({ amount: 300_000 });
    expect(sales()).toMatchObject([{ unit: 30, price_per_unit: 0 }]);
  });
});

describe("koreksi saldo investasi", () => {
  const correct = (unit: number, pricePerUnit: number) =>
    send("POST", "/investments/saham/correct-balance", { unit, pricePerUnit, date: DATE, note: "koreksi" });

  beforeEach(async () => {
    await ok(await send("POST", "/transactions", settledBuy()));
  });

  it("unit lebih banyak: pembelian baru sebesar selisihnya", async () => {
    await ok(await correct(110, 11_000));

    expect(transactions()[1]).toMatchObject({ type: "income", amount: 110_000, account_id: "saham" });
    expect(purchases()[1]).toMatchObject({ unit: 10, price_per_unit: 11_000, status: "settled" });
    expect(rows("SELECT is_cash_neutral FROM transactions WHERE type = 'income'")).toEqual([{ is_cash_neutral: 1 }]);
  });

  it("unit lebih sedikit: penjualan tanpa kas dengan P/L dari harga manual", async () => {
    await ok(await correct(90, 9_000));

    expect(transactions()[1]).toMatchObject({ type: "expense", amount: 90_000, account_id: "saham" });
    expect(sales()).toMatchObject([{ unit: 10, realized_pl: -10_000, adjustment_transaction_id: null }]);
    expect(balance("kas")).toBe(4_000_000);
    expect(rows("SELECT is_cash_neutral FROM transactions WHERE type = 'expense'")).toEqual([{ is_cash_neutral: 1 }]);
  });

  it("unit sama: tidak ada yang ditulis", async () => {
    await ok(await correct(100, 1));

    expect(transactions()).toHaveLength(1);
  });
});
