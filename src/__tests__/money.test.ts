import { formatPaise, rupeesToPaise } from "@/lib/money";

describe("formatPaise", () => {
  it("uses Indian grouping", () => {
    expect(formatPaise(0)).toBe("₹0");
    expect(formatPaise(99900)).toBe("₹999");
    expect(formatPaise(123456700)).toBe("₹12,34,567");
    expect(formatPaise(10000000)).toBe("₹1,00,000");
  });
  it("shows paise only when non-zero", () => {
    expect(formatPaise(50050)).toBe("₹500.50");
    expect(formatPaise(100, { decimals: true })).toBe("₹1.00");
  });
  it("shows a dash for missing values", () => {
    expect(formatPaise(undefined)).toBe("—");
    expect(formatPaise(null)).toBe("—");
  });
  it("handles negatives", () => { expect(formatPaise(-150000)).toBe("-₹1,500"); });
  it("parses rupees to paise", () => {
    expect(rupeesToPaise("₹1,250.50")).toBe(125050);
    expect(rupeesToPaise("abc")).toBeNull();
  });
});
