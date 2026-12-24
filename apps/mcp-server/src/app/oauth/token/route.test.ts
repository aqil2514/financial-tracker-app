import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { issueAuthCode } from "@/lib/oauth-store";
import { POST } from "./route";

const verifier = "verifier-rahasia";
const challenge = createHash("sha256").update(verifier).digest("base64url");

function exchange(fields: Record<string, string>) {
  return POST(new Request("http://mcp.test/oauth/token", { method: "POST", body: new URLSearchParams(fields) }));
}

afterEach(() => {
  vi.useRealTimers();
});

describe("POST /oauth/token", () => {
  it("menukar code + verifier menjadi access token, sekali pakai", async () => {
    const code = issueAuthCode("token-sync", challenge);

    const first = await exchange({ code, code_verifier: verifier });
    expect(await first.json()).toMatchObject({ access_token: "token-sync", token_type: "bearer" });

    const second = await exchange({ code, code_verifier: verifier });
    expect(await second.json()).toMatchObject({ error: "invalid_grant" });
  });

  it("menolak verifier yang salah atau kosong", async () => {
    const wrong = await exchange({ code: issueAuthCode("t", challenge), code_verifier: "salah" });
    expect(wrong.status).toBe(400);

    const missing = await exchange({ code: issueAuthCode("t", challenge) });
    expect(await missing.json()).toMatchObject({ error: "invalid_request" });
  });

  it("menolak code yang sudah lewat 5 menit", async () => {
    vi.useFakeTimers();
    const code = issueAuthCode("t", challenge);
    vi.advanceTimersByTime(5 * 60 * 1000 + 1);

    expect((await exchange({ code, code_verifier: verifier })).status).toBe(400);
  });
});
