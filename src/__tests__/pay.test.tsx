import { yearlyPaise } from "@/components/marketing/PricingTable";
import { validUtr } from "@/components/PayView";

vi.mock("next/link", () => ({ default: () => null }));
it("yearly gives 2 months free", () => { expect(yearlyPaise(49900)).toBe(499000); });
it("validates UTR as 12 digits", () => { expect(validUtr("123456789012")).toBe(true); expect(validUtr("12345")).toBe(false); });
