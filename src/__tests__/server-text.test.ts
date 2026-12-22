import { describe, expect, it } from "vitest";
import { ARTICLES, VIDEOS } from "@/components/help/articles";
import { HI } from "@/lib/hi";
import { translate } from "@/lib/i18n";
import { SERVER_PATTERNS, serverLine, serverText } from "@/lib/serverText";

const hi = (en: string, v?: Record<string, string | number | null | undefined>) => translate("hi", en, v);
const en = (s: string, v?: Record<string, string | number | null | undefined>) => translate("en", s, v);

describe("Text written by the server", () => {
  it("is shown in Hindi with the names left alone", () => {
    expect(serverText(hi, "Test marked J-3 Honda City as ready")).toBe("Test ने J-3 Honda City को तैयार बताया");
    expect(serverText(hi, "J-3 Honda City is given to you")).toContain("J-3 Honda City");
    expect(serverText(hi, "Due in 12 days")).not.toMatch(/Due|days/);
    expect(serverText(hi, "Open job")).toBe(HI["Open job"]);
  });
  it("translates a joined line piece by piece and keeps the customer's own words", () => {
    expect(serverLine(hi, "Brakes make noise · by Ravi")).toBe("Brakes make noise · Ravi ने");
    expect(serverLine(hi, "UTR 1234 · Honda City")).toBe("UTR 1234 · Honda City");
  });
  it("translates the stand-in for a hidden name inside a sentence", () => {
    expect(serverText(hi, "Someone marked J-1 Car as ready")).not.toMatch(/Someone/);
  });
  it("changes nothing on an English screen", () => {
    for (const s of ["Test marked J-3 Honda City as ready", "Asha has owed ₹1,200 for 45 days", "Every 6 months or 5,000 km · last 3 Dec 2026 · now 45,000 km", "Anything else"]) expect(serverLine(en, s)).toBe(s);
    expect(serverText(en, null)).toBe("");
  });
  it("has Hindi for every sentence with a gap in it", () => {
    expect(SERVER_PATTERNS.filter((p) => !(p in HI))).toEqual([]);
  });
  it("has Hindi for every help article and video", () => {
    expect([...ARTICLES.flatMap((a) => [a.t, a.body]), ...VIDEOS.map((v) => v.t)].filter((t) => !(t in HI))).toEqual([]);
  });
});
