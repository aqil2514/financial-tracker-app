import { afterEach, describe, expect, it, vi } from "vitest";
import { decideLww, isValidUpdatedAt, nowText, resolveIncomingUpdatedAt } from "./lww";

afterEach(() => {
  vi.useRealTimers();
});

describe("isValidUpdatedAt", () => {
  it("hanya menerima format YYYY-MM-DD HH:mm:ss", () => {
    expect(isValidUpdatedAt("2026-12-24 10:00:00")).toBe(true);
    expect(isValidUpdatedAt("2026-12-24T10:00:00")).toBe(false);
    expect(isValidUpdatedAt("2026-12-24")).toBe(false);
    expect(isValidUpdatedAt(undefined)).toBe(false);
  });
});

describe("resolveIncomingUpdatedAt", () => {
  it("memakai nilai dari klien, atau waktu sekarang (UTC) kalau kosong", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-24T10:11:12.345Z"));
    expect(nowText()).toBe("2026-12-24 10:11:12");
    expect(resolveIncomingUpdatedAt(undefined)).toBe("2026-12-24 10:11:12");
    expect(resolveIncomingUpdatedAt("2026-01-01 00:00:00")).toBe("2026-01-01 00:00:00");
  });
});

describe("decideLww", () => {
  const existing = "2026-12-24 10:00:00";

  it("selalu lanjut kalau baris belum ada", () => {
    expect(decideLww(existing, null)).toEqual({ outcome: "proceed", updatedAt: existing });
  });

  it("lanjut hanya kalau kiriman lebih baru", () => {
    expect(decideLww("2026-12-24 10:00:01", existing).outcome).toBe("proceed");
    expect(decideLww("2026-12-24 09:59:59", existing).outcome).toBe("stale");
    expect(decideLww(existing, existing).outcome).toBe("stale");
  });
});
