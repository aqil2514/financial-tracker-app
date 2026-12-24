import { beforeEach, describe, expect, it } from "vitest";
import { createTestEnv, MCP_TOKEN, PC_TOKEN } from "../test/d1";
import app from "./index";

// Test lewat route sungguhan (Hono + SQLite in-memory dengan skema asli),
// jadi controller, validasi, service, dan SQL-nya ikut teruji.

let env: ReturnType<typeof createTestEnv>["env"];
let db: ReturnType<typeof createTestEnv>["db"];

beforeEach(() => {
  ({ env, db } = createTestEnv());
});

function send(method: string, path: string, body?: unknown, token: string = PC_TOKEN) {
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

const category = {
  id: "cat-1",
  name: "Makan",
  type: "expense",
  updatedAt: "2026-12-24 10:00:00",
};

describe("auth", () => {
  it("/health terbuka, endpoint lain wajib token", async () => {
    expect((await app.request("/health", {}, env)).status).toBe(200);
    expect((await app.request("/sync", {}, env)).status).toBe(401);
    expect((await send("GET", "/auth/verify", undefined, "salah")).status).toBe(401);
    expect((await send("GET", "/auth/verify")).status).toBe(200);
  });
});

describe("kategori", () => {
  it("menyimpan dengan sync_source dari token", async () => {
    expect((await send("POST", "/categories", category, MCP_TOKEN)).status).toBe(201);
    expect(db.prepare("SELECT name, sync_source FROM categories").get()).toMatchObject({
      name: "Makan",
      sync_source: "mcp",
    });
  });

  it("mengabaikan kiriman yang lebih lama (last-write-wins)", async () => {
    await send("POST", "/categories", category);
    const response = await send("POST", "/categories", {
      ...category,
      name: "Nama lama",
      updatedAt: "2026-12-24 09:00:00",
    });

    expect(await response.json()).toEqual({ status: "ignored", id: "cat-1" });
    expect(db.prepare("SELECT name FROM categories").get()).toMatchObject({ name: "Makan" });
  });

  it("menghapus secara soft delete", async () => {
    await send("POST", "/categories", category);
    expect((await send("DELETE", "/categories/cat-1")).status).toBe(200);
    expect(db.prepare("SELECT deleted_at FROM categories").get()).not.toMatchObject({ deleted_at: null });
    expect((await send("DELETE", "/categories/cat-1")).status).toBe(404);
  });

  it("menolak payload tidak valid", async () => {
    expect((await send("POST", "/categories", { ...category, name: "  " })).status).toBe(400);
  });
});

describe("transaksi", () => {
  const transaction = {
    id: "trx-1",
    type: "expense",
    amount: 15000,
    note: "Ketoprak",
    date: "2026-12-24T12:00",
    accountId: "acc-1",
  };

  it("menolak 422 kalau akun belum ada di cloud", async () => {
    const response = await send("POST", "/transactions", transaction);

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: expect.stringContaining("Akun belum ditemukan") });
    expect(db.prepare("SELECT COUNT(*) AS total FROM transactions").get()).toMatchObject({ total: 0 });
  });

  it("menolak 422 kalau akun tujuan transfer atau akun pada PATCH belum ada", async () => {
    await send("POST", "/accounts", { id: "acc-1", name: "Dompet", accountType: "cash", initialBalance: 0 });

    const transfer = { ...transaction, type: "transfer", transferAccountId: "acc-2" };
    expect((await send("POST", "/transactions", transfer)).status).toBe(422);

    expect((await send("POST", "/transactions", transaction)).status).toBe(201);
    const patch = await send("PATCH", "/transactions/trx-1", {
      ...transaction,
      accountId: "acc-2",
      updatedAt: "2099-01-01 00:00:00", // pasti lebih baru, supaya tidak diabaikan LWW
    });
    expect(patch.status).toBe(422);
    expect(db.prepare("SELECT account_id FROM transactions").get()).toMatchObject({ account_id: "acc-1" });
  });

  it("tersimpan dan muncul di /sync setelah akunnya ada", async () => {
    const account = { id: "acc-1", name: "Dompet", accountType: "cash", initialBalance: 100000 };
    expect((await send("POST", "/accounts", account)).status).toBe(201);
    expect((await send("POST", "/transactions", transaction)).status).toBe(201);

    const snapshot = (await (await send("GET", "/sync")).json()) as { transactions: unknown[] };
    expect(snapshot.transactions).toEqual([expect.objectContaining({ id: "trx-1", amount: 15000 })]);
  });
});

describe("/sync", () => {
  it("hanya mengembalikan baris yang berubah setelah `since`", async () => {
    await send("POST", "/categories", category);

    const changed = async (since: string) => {
      const response = await send("GET", `/sync?since=${encodeURIComponent(since)}`);
      return ((await response.json()) as { categories: unknown[] }).categories.length;
    };
    expect(await changed("2026-12-24 09:00:00")).toBe(1);
    expect(await changed("2026-12-24 10:00:00")).toBe(0);
  });

  it("menolak format `since` yang salah", async () => {
    expect((await send("GET", "/sync?since=2026-12-24")).status).toBe(400);
  });
});
