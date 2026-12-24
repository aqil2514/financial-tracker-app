import { describe, expect, it } from "vitest";
import { createTestEnv, MCP_TOKEN, PC_TOKEN } from "../../test/d1";
import { isAuthorized, resolveSyncSource } from "./auth";

const { env } = createTestEnv();

function request(authorization?: string): Request {
  return new Request("http://worker.test/", {
    headers: authorization ? { Authorization: authorization } : {},
  });
}

describe("resolveSyncSource", () => {
  it("menentukan sumber dari token", () => {
    expect(resolveSyncSource(request(`Bearer ${PC_TOKEN}`), env)).toBe("pc");
    expect(resolveSyncSource(request(`Bearer ${MCP_TOKEN}`), env)).toBe("mcp");
  });

  it("menolak header kosong, tanpa Bearer, atau token salah", () => {
    for (const header of [undefined, PC_TOKEN, "Bearer salah"]) {
      expect(resolveSyncSource(request(header), env)).toBeNull();
      expect(isAuthorized(request(header), env)).toBe(false);
    }
  });
});
