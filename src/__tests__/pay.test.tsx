import { validUtr } from "@/components/PayView";

vi.mock("next/link", () => ({ default: () => null }));
it("validates UTR as 12 digits", () => { expect(validUtr("123456789012")).toBe(true); expect(validUtr("12345")).toBe(false); });
