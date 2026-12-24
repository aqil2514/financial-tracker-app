import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { verifyWorkerToken, workerFetch, WorkerRequestError } from "./worker-client";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("WORKER_URL", "https://worker.test/");
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("workerFetch", () => {
  it("meneruskan token dan membuang slash di ujung WORKER_URL", async () => {
    fetchMock.mockResolvedValue(Response.json({ ok: true }));

    await expect(workerFetch("abc", "/sync")).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith("https://worker.test/sync", {
      headers: { Authorization: "Bearer abc" },
    });
  });

  it("melempar pesan error dari Worker", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: "Akun belum ada" }, { status: 422 }));

    await expect(workerFetch("abc", "/transactions")).rejects.toEqual(new WorkerRequestError(422, "Akun belum ada"));
  });
});

describe("verifyWorkerToken", () => {
  it("true kalau diterima Worker, false kalau ditolak", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ ok: true }));
    fetchMock.mockResolvedValueOnce(Response.json({ error: "Unauthorized" }, { status: 401 }));

    await expect(verifyWorkerToken("benar")).resolves.toBe(true);
    await expect(verifyWorkerToken("salah")).resolves.toBe(false);
  });
});
