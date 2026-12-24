import { describe, expect, it } from "vitest";

import { summarizeBalance } from "./summarize-balance";

describe("summarizeBalance", () => {
  it("mengeluarkan dana titipan dari total dan porsi", () => {
    const { total, parts } = summarizeBalance([
      { account_type: "cash", total: 1000 },
      { account_type: "third_party", total: 700 },
      { account_type: "investment", total: 500 },
      { account_type: "debt", total: -200 },
    ]);

    expect(total).toBe(1300);
    expect(parts.map((part) => part.account_type)).toEqual(["cash", "investment"]);
  });
});
