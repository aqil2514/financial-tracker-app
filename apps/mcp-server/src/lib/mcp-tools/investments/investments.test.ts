import type { McpServer } from "@modelcontextprotocol/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registerInvestmentsMcpTools } from "./index";

// Tool tulis hanya meneruskan ke Worker; aturannya diuji di apps/worker.

type Handler = (args: Record<string, unknown>, ctx: unknown) => Promise<unknown>;
const tools = new Map<string, Handler>();
registerInvestmentsMcpTools({
  registerTool: (name: string, _config: unknown, handler: Handler) => tools.set(name, handler),
} as unknown as McpServer);

const ctx = { http: { authInfo: { token: "tok", scopes: [], clientId: "c" } } };
const fetchMock = vi.fn<typeof fetch>();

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

const lot = { accountId: "saham", unit: 10, date: "2026-12-24" };

describe("tool investasi", () => {
  it.each<[string, Record<string, unknown>, string]>([
    ["create_investment_purchase_direct", { ...lot, amount: 0, pricePerUnit: 500 }, "/investments/purchases/direct"],
    ["write_off_investment", lot, "/investments/write-off"],
  ])("%s mengirim POST dengan id baru", async (name, input, path) => {
    await tools.get(name)!(input, ctx);

    expect(sent()).toMatchObject({ url: `https://worker.test${path}`, method: "POST", body: input });
    expect(sent().body.id).toEqual(expect.any(String));
  });

  it("settle_investment_sale mengirim akun kas tujuan", async () => {
    await tools.get("settle_investment_sale")!({ saleId: "s1", transferAccountId: "kas" }, ctx);

    expect(sent()).toEqual({
      url: "https://worker.test/investments/sales/s1/settle",
      method: "POST",
      body: { transferAccountId: "kas" },
    });
  });

  it("delete_pending_investment_sale mengirim DELETE", async () => {
    await tools.get("delete_pending_investment_sale")!({ saleId: "s1", confirm: true }, ctx);

    expect(sent()).toMatchObject({ url: "https://worker.test/investments/sales/s1", method: "DELETE" });
  });

  it("correct_investment_balance menaruh akun di URL, bukan di body", async () => {
    const body = { unit: 90, pricePerUnit: 9_000, date: "2026-12-24", note: "koreksi" };
    await tools.get("correct_investment_balance")!({ accountId: "saham", ...body }, ctx);

    expect(sent()).toEqual({ url: "https://worker.test/investments/saham/correct-balance", method: "POST", body });
  });

  it("penolakan Worker sampai ke pemanggil", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: "melebihi sisa unit" }, { status: 422 }));

    await expect(tools.get("write_off_investment")!(lot, ctx)).rejects.toThrow("melebihi sisa unit");
  });
});
