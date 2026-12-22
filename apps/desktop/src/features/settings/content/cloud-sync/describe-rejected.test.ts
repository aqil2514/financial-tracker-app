import { describe, expect, it } from "vitest";
import { describeRejected } from "./describe-rejected";

describe("describeRejected", () => {
  it("memakai nama ramah dan rincian baris", () => {
    expect(describeRejected("transactions", "x1", "Makan siang")).toEqual({
      title: "Transaksi · Makan siang",
      href: "/transactions",
    });
  });

  it("jatuh ke id dan nama tabel bila tidak dikenali", () => {
    expect(describeRejected("lainnya", "x1", undefined)).toEqual({ title: "lainnya · x1", href: undefined });
  });
});
