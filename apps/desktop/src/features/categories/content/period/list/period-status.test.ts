import { describe, expect, it } from "vitest";
import { periodDays, periodStatus } from "./period-status";

describe("periodStatus", () => {
  it("membedakan akan datang, berlangsung, dan selesai", () => {
    expect(periodStatus("2026-12-10", "2026-12-20", "2026-12-09")).toBe("upcoming");
    expect(periodStatus("2026-12-10", "2026-12-20", "2026-12-10")).toBe("ongoing");
    expect(periodStatus("2026-12-10", "2026-12-20", "2026-12-20")).toBe("ongoing");
    expect(periodStatus("2026-12-10", "2026-12-20", "2026-12-21")).toBe("done");
  });

  it("menghitung hari secara inklusif", () => {
    expect(periodDays("2026-06-12", "2026-06-20")).toBe(9);
  });
});
