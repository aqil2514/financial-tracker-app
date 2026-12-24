import { describe, expect, it } from "vitest";
import { classifyAccountPair, UnsupportedAccountPairError } from "./classify-account-pair";

describe("classifyAccountPair", () => {
  it.each([
    ["cash", "cash", "cash-cash"],
    ["cash", "debt", "cash-debt"],
    ["debt", "cash", "debt-cash"],
    ["debt", "debt", "debt-debt"],
    ["cash", "investment", "cash-investment"],
    ["investment", "cash", "investment-cash"],
    ["third_party", "third_party", "third_party-third_party"],
    ["cash", "forex", "cash-forex"],
    ["forex", "cash", "forex-cash"],
  ])("%s -> %s = %s", (source, destination, kind) => {
    expect(classifyAccountPair(source, destination)).toBe(kind);
  });

  it.each([
    ["cash", "third_party"],
    ["third_party", "cash"],
    ["forex", "forex"],
    ["investment", "debt"],
  ])("menolak %s -> %s", (source, destination) => {
    expect(() => classifyAccountPair(source, destination)).toThrow(UnsupportedAccountPairError);
  });
});
