import type { McpServer } from "@modelcontextprotocol/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registerCreateTransaction } from "./create-transaction";
import { registerDeleteTransaction } from "./delete-transaction";
import { registerUpdateTransaction } from "./update-transaction";

// Tool hanya meneruskan ke Worker; aturan transaksinya diuji di apps/worker.

type Handler = (args: Record<string, unknown>, ctx: unknown) => Promise<unknown>;
const tools = new Map<string, Handler>();
const server = {
  registerTool: (name: string, _config: unknown, handler: Handler) => tools.set(name, handler),
} as unknown as McpServer;

registerCreateTransaction(server);
registerUpdateTransaction(server);
registerDeleteTransaction(server);

const ctx = { http: { authInfo: { token: "tok", scopes: [], clientId: "c" } } };
const fetchMock = vi.fn<typeof fetch>();
const input = { type: "expense", amount: 1000, note: "uji", date: "2026-12-24", accountId: "kas" };

const sent = () => {
  const [url, init] = fetchMock.mock.calls[0];
  return { url, method: init?.method, body: init?.body ? JSON.parse(init.body as string) : undefined };
};

beforeEach(() => {
  vi.stubEnv("WORKER_URL", "https://worker.test");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockResolvedValue(Response.json({ status: "ok" }));
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("tool transaksi", () => {
  it("create_transaction mengirim POST dengan id baru", async () => {
    await tools.get("create_transaction")!(input, ctx);

    expect(sent()).toMatchObject({ url: "https://worker.test/transactions", method: "POST", body: input });
    expect(sent().body.id).toEqual(expect.any(String));
  });

  it("update_transaction mengirim PATCH tanpa transactionId di body", async () => {
    await tools.get("update_transaction")!({ transactionId: "t1", ...input }, ctx);

    expect(sent()).toEqual({ url: "https://worker.test/transactions/t1", method: "PATCH", body: input });
  });

  it("delete_transaction mengirim DELETE", async () => {
    await tools.get("delete_transaction")!({ transactionId: "t1" }, ctx);

    expect(sent()).toMatchObject({ url: "https://worker.test/transactions/t1", method: "DELETE" });
  });

  it("penolakan aturan dari Worker sampai ke pemanggil", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: "Nominal harus lebih dari 0" }, { status: 422 }));

    await expect(tools.get("create_transaction")!(input, ctx)).rejects.toThrow("Nominal harus lebih dari 0");
  });
});
