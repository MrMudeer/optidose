import { describe, expect, it } from "vitest";
import { looksLikeDecimalComma, parseNumber } from "./parse";

describe("parseNumber", () => {
  it("accepts plain numbers, decimals and grouped thousands", () => {
    expect(parseNumber("200")).toBe(200);
    expect(parseNumber("0.12")).toBe(0.12);
    expect(parseNumber(".5")).toBe(0.5);
    expect(parseNumber("35,000")).toBe(35000);
    expect(parseNumber("1,234,567.5")).toBe(1234567.5);
  });

  it("rejects decimal commas and junk instead of guessing", () => {
    for (const bad of ["0,12", "2,2", "35,00", "abc", "", "1e3", "12a"]) {
      expect(Number.isNaN(parseNumber(bad))).toBe(true);
    }
    expect(looksLikeDecimalComma("0,12")).toBe(true);
    expect(looksLikeDecimalComma("35,000")).toBe(false);
  });
});
