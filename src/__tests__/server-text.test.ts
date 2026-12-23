import { describe, expect, it } from "vitest";
import { ARTICLES, VIDEOS } from "@/components/help/articles";
import { HI } from "@/lib/hi";
import { translate } from "@/lib/i18n";
import { ApiError } from "@/lib/api";
import { HI_ERRORS } from "@/lib/hiErrors";
import { errorText, SERVER_PATTERNS, serverLine, serverText } from "@/lib/serverText";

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

describe("Refusals from the server", () => {
  const known = "This phone number is already registered";
  it("shows a known refusal in Hindi and leaves English alone", () => {
    expect(errorText(hi, new Error(known))).toBe(HI_ERRORS[known]);
    expect(errorText(en, new Error(known))).toBe(known);
  });
  it("fills the gaps of a sentence that carries a name or a number", () => {
    const out = errorText(hi, new Error("Job not found"));
    expect(out).toMatch(/[\u0900-\u097F]/);
    expect(out).not.toContain("{");
  });
  it("drops the field name in front of a known sentence, in both languages", () => {
    const e = new Error(`body.phone: ${known}; name: ${known}`);
    expect(errorText(en, e)).toBe(`${known}; ${known}`);
    expect(errorText(hi, e)).toBe(`${HI_ERRORS[known]}; ${HI_ERRORS[known]}`);
  });
  it("keeps the field name when the sentence is not one we know", () => {
    expect(errorText(en, new Error("name: Required"))).toBe("name: Required");
  });
  it("reads a missing permission as an access message", () => {
    for (const m of ["Forbidden", "Missing permission: jobs.create"]) expect(errorText(en, new ApiError("FORBIDDEN", m, 403))).toMatch(/^Your role does not allow this/);
  });
  it("every Hindi refusal keeps the same gaps as its English", () => {
    const gaps = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();
    const lost = Object.entries(HI_ERRORS).filter(([k, v]) => gaps(v).split(",").some((g) => g && !k.includes(g)));
    expect(lost).toEqual([]);
  });
});
