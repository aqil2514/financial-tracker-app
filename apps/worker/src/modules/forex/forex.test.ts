import { beforeEach, describe, expect, it } from "vitest";
import { createTestEnv, MCP_TOKEN, PC_TOKEN } from "../../../test/d1";
import app from "../../index";
import { getForexRemainingUnit } from "./service";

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

beforeEach(() => {
  ({ env, db } = createTestEnv());
  db.exec(`
    INSERT INTO accounts (id, name, account_type, initial_balance, created_at, updated_at) VALUES
      ('kas', 'Kas', 'cash', 1000000, '2026-01-01', '2026-01-01'),
      ('usd', 'USD', 'forex', 0, '2026-01-01', '2026-01-01');
  `);
});

async function buy(id: string, unit: number, rate: number, day: number) {
  const response = await send("POST", "/forex/purchases", {
    id,
    forexAccountId: "usd",
    cashAccountId: "kas",
    unit,
    rate,
    date: `2026-12-0${day} 12:00:00`,
  });
  return ((await response.json()) as { transactionId: string }).transactionId;
}

async function sell(id: string, unit: number, rate: number, day: number) {
  const response = await send("POST", "/forex/sales", {
    id,
    forexAccountId: "usd",
    cashAccountId: "kas",
    unit,
    rate,
    date: `2026-12-0${day} 12:00:00`,
  });
  return { response, body: (await response.json()) as { transactionId: string } };
}

function balance(accountId: string): number {
  return (
    db
      .prepare(
        `SELECT a.initial_balance + COALESCE((SELECT SUM(
           CASE WHEN t.type = 'income' AND t.account_id = a.id THEN t.amount
                WHEN t.type = 'expense' AND t.account_id = a.id THEN -t.amount
                WHEN t.type = 'transfer' AND t.account_id = a.id THEN -t.amount
                WHEN t.type = 'transfer' AND t.transfer_account_id = a.id THEN t.amount ELSE 0 END)
           FROM transactions t WHERE t.deleted_at IS NULL), 0) AS balance
         FROM accounts a WHERE a.id = ?`
      )
      .get(accountId) as { balance: number }
  ).balance;
}

const sales = () =>
  db
    .prepare(
      "SELECT unit, average_cost_per_unit AS avg, realized_pl AS pl FROM forex_sales WHERE deleted_at IS NULL ORDER BY date"
    )
    .all();

describe("hapus transaksi valas", () => {
  async function scenario() {
    const first = await buy("p1", 10, 16000, 1);
    await sell("s1", 10, 17000, 2);
    await buy("p2", 10, 18000, 3);
    return first;
  }

  it("lewat MCP: penjualan dihitung ulang sehingga tidak ada saldo sisa", async () => {
    const first = await scenario();

    expect((await send("DELETE", `/transactions/${first}`)).status).toBe(200);

    expect(await getForexRemainingUnit(env, "usd")).toBe(0);
    expect(balance("usd")).toBe(0);
    expect(balance("kas")).toBe(990000);
    expect(sales()).toEqual([{ unit: 10, avg: 18000, pl: -10000 }]);
  });

  it("kiriman PC/HP tidak dihitung ulang (aplikasi mengirim hasilnya sendiri)", async () => {
    const first = await scenario();

    await send("DELETE", `/transactions/${first}`, undefined, PC_TOKEN);

    expect(sales()).toEqual([{ unit: 10, avg: 16000, pl: 10000 }]);
  });

  it("menghapus penjualan menghitung ulang penjualan sesudahnya", async () => {
    await buy("p1", 10, 16000, 1);
    const first = await sell("s1", 10, 17000, 2);
    await buy("p2", 10, 18000, 3);
    await sell("s2", 5, 19000, 4);

    await send("DELETE", `/transactions/${first.body.transactionId}`);

    expect(sales()).toEqual([{ unit: 5, avg: 17000, pl: 10000 }]);
  });
});

describe("valas lewat /transactions dari MCP", () => {
  it("transaksi beli valas tidak bisa diubah jadi transaksi biasa", async () => {
    const id = await buy("p1", 10, 16000, 1);

    const response = await send("PATCH", `/transactions/${id}`, {
      type: "expense",
      amount: 5,
      accountId: "kas",
      note: "ubah",
      updatedAt: "2099-01-01 00:00:00",
      date: "2026-12-01 12:00:00",
    });

    expect(response.status).toBe(422);
    expect(balance("usd")).toBe(160000);
  });
});

describe("pembulatan desimal", () => {
  it("jual semua diterima walau jumlah unit desimal tidak pas di biner", async () => {
    await buy("p1", 0.7, 16000, 1);
    await buy("p2", 0.1, 16000, 1);

    const { response } = await sell("s1", 0.8, 16000, 2);

    expect(response.status).toBeLessThan(300);
    expect(await getForexRemainingUnit(env, "usd")).toBe(0);
  });
});
