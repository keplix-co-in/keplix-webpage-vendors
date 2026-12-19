import { describe, expect, it } from "vitest";
import { rupeesToPaise } from "./money";
import { waLink } from "./moneyUi";
import { waLink as teamWa } from "./team";
import { mobile10 } from "./phone";

describe("rupeesToPaise", () => {
  it("accepts plain typed amounts", () => {
    expect(rupeesToPaise("18,000")).toBe(1800000);
    expect(rupeesToPaise("₹18,000/-")).toBe(1800000);
    expect(rupeesToPaise("500.5")).toBe(50050);
    expect(rupeesToPaise("0.05")).toBe(5);
    expect(rupeesToPaise(" 700 ")).toBe(70000);
  });
  it("rejects anything else", () => {
    for (const bad of ["", "abc", "1e3", "-5", "12abc", "1.005", "1.", ".5", "100000001"]) expect(rupeesToPaise(bad)).toBeNull();
  });
  it("uses integer math (1.10 and 1.15 stay exact) and caps at 10 crore", () => {
    expect(rupeesToPaise("1.1")).toBe(110);
    expect(rupeesToPaise("1.15")).toBe(115);
    expect(rupeesToPaise("100000000")).toBe(10_000_000_000);
  });
});

describe("waLink phone normalisation", () => {
  it.each(["+91 98765 43210", "09876543210", "919876543210", "9876543210"])("%s -> 919876543210", (p) => {
    expect(waLink(p, "hi")).toContain("wa.me/919876543210?");
    expect(mobile10(p)).toBe("9876543210");
  });
  it("gives no recipient for masked or placeholder numbers", () => {
    for (const p of ["98xxxxxx10", "0000123456", "", null, "12345"]) expect(waLink(p, "hi")).toContain("wa.me/?");
  });
  it("team re-exports the same helper", () => { expect(teamWa).toBe(waLink); });
});
