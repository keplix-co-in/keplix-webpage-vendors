import { formatPlate, normalizePlate } from "@/lib/plate";

describe("plates", () => {
  it("normalizes", () => { expect(normalizePlate("mh 12-ab 1234")).toBe("MH12AB1234"); });
  it("formats standard plates", () => {
    expect(formatPlate("mh12ab1234")).toBe("MH 12 AB 1234");
    expect(formatPlate("KA01M4521")).toBe("KA 01 M 4521");
  });
  it("falls back for odd plates and empty", () => {
    expect(formatPlate("22BH1234AA")).toBe("22BH1234AA");
    expect(formatPlate(null)).toBe("—");
  });
});
