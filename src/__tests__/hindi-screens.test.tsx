import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { HI } from "@/lib/hi";
import { StatusPill, NoAccess, ErrorNote } from "@/components/ui";
import { TimeNeeded } from "@/components/jobflow/TimeNeeded";
import { setLang, translate } from "@/lib/i18n";
import { DataTable, ErrorState } from "@/components/ui";
import { Chip } from "@/components/work";
import { PhFilters } from "@/components/phone";
import { JobSteps } from "@/components/steps";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), useSearchParams: () => new URLSearchParams() }));

const walk = (d: string, o: string[] = []) => { for (const f of readdirSync(d)) { const p = `${d}/${f}`; if (statSync(p).isDirectory()) walk(p, o); else if (/\.tsx?$/.test(p) && !/test|hi[A-Z]?\w*\.ts$/.test(p)) o.push(p); } return o; };
/** Text that is deliberately not translated: customer-facing WhatsApp text and print CSS. */
const KEEP_ENGLISH = (k: string) => k.startsWith("@") || k.startsWith("Hi {a}, your bill");
/** Names that Indian garages say and write the same way in both languages. */
const SAME_IN_HINDI = new Set(["UPI", "CGST", "SGST", "IGST", "GSTIN", "PIN", "PUC"]);
/** English plural endings such as "car{b}" are glued to a word; Hindi has no such ending, so those slots may be dropped. */
const slots = (s: string, skipGlued = false) => [...s.matchAll(/(?<![a-z])\{(\w+)\}|(?<=[a-z])\{(\w+)\}/g)].filter((m) => !(skipGlued && m[2])).map((m) => m[1] ?? m[2]).sort().join(",");

describe("Hindi coverage of the app screens", () => {
  it("every English text passed to tr() on the app screens has a Hindi version", () => {
    const missing = new Set<string>();
    for (const f of [...walk("src/app/app"), ...walk("src/components"), ...walk("src/lib")]) {
      for (const m of readFileSync(f, "utf8").matchAll(/\b(?:tr|tx)\(\s*("(?:[^"\\\n]|\\.)*")/g)) {
        const k = JSON.parse(m[1]!) as string;
        if (!HI[k] && !KEEP_ENGLISH(k)) missing.add(k);
      }
    }
    expect([...missing]).toEqual([]);
  });
  // tr(variable) cannot be seen by the scan above, so lists mark their words with tk(), and table headers and
  // "Could not load {a}" words are read straight from the props that hold them.
  it("every word kept in a list (tk), table header and error subject has a Hindi version", () => {
    const missing = new Set<string>(); let found = 0;
    for (const f of [...walk("src/app/app"), ...walk("src/components"), ...walk("src/lib")]) {
      for (const m of readFileSync(f, "utf8").matchAll(/(?:\btk\(\s*|\bheader:\s*|<ErrorState what=)("(?:[^"\\\n]|\\.)*")/g)) {
        const k = JSON.parse(m[1]!) as string; found++;
        if (k && /[A-Za-z]{2}/.test(k) && !HI[k] && !SAME_IN_HINDI.has(k) && !k.startsWith("text-")) missing.add(k);
      }
    }
    expect(found).toBeGreaterThan(200);
    expect([...missing]).toEqual([]);
  });
  it("each Hindi line keeps the same {placeholders} as its English key", () => {
    // The server fills these gaps with an internal English code (a status, a field or a permission name), so the Hindi leaves it out.
    const codeOnly = ["A {a} appointment cannot be started", "You cannot grant permissions you do not have: {a}", "Cannot move a job from {a} to {b}", "You cannot edit: {a}",
      "This garage does not accept {a} payments. The owner can turn it on under Garage profile.", "Payment is already {a}", '"{a}" is not a valid value for {b}', "{a} not found"];
    expect(Object.entries(HI).filter(([k, v]) => slots(k, true) !== slots(v)).map(([k]) => k).sort()).toEqual(codeOnly.sort());
  });
});

describe("Screens render in Hindi when the language is hi", () => {
  beforeEach(() => setLang("hi"));
  afterEach(() => setLang("en"));
  const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
  it("status chips and access messages", () => {
    wrap(<><StatusPill status="estimate_sent" /><StatusPill status="ready" /><NoAccess need="Create bills" /></>);
    expect(screen.getByText("एस्टीमेट भेजा")).toBeInTheDocument();
    expect(screen.getByText("तैयार")).toBeInTheDocument();
    expect(screen.getByText("यह पेज आपके रोल में नहीं है")).toBeInTheDocument();
  });
  it("error note", () => {
    wrap(<ErrorNote error={new Error("Something went wrong")} />);
    expect(screen.getByText("कुछ गड़बड़ हुई")).toBeInTheDocument();
  });
  it("time needed card on a job", () => {
    wrap(<TimeNeeded jobId="j1" value={null} canEdit />);
    expect(screen.getByText("लगने वाला समय")).toBeInTheDocument();
    expect(screen.getByText("पूरा दिन")).toBeInTheDocument();
  });
  it("stays English by default", () => {
    setLang("en");
    wrap(<StatusPill status="ready" />);
    expect(screen.getByText("Ready")).toBeInTheDocument();
  });
});

describe("Lists render in Hindi, values stay English", () => {
  beforeEach(() => setLang("hi"));
  afterEach(() => setLang("en"));
  it("table headers and error subject", () => {
    render(<><DataTable<{ id: string }> label="t" rows={[]} rowKey={(r) => r.id} cols={[{ header: "Net pay", cell: () => null }]} /><ErrorState what="attendance" /></>);
    expect(screen.getByText("हाथ में वेतन")).toBeInTheDocument();
    expect(screen.getByText(/हाज़िरी/)).toBeInTheDocument();
  });
  it("filter pills show Hindi but hand back the English value", () => {
    const pick = vi.fn();
    render(<PhFilters label="f" options={["All", "Waiting"]} value="All" onChange={pick} />);
    fireEvent.click(screen.getByRole("button", { name: translate("hi", "Waiting") }));
    expect(pick).toHaveBeenCalledWith("Waiting");
  });
  it("job status chip and step strip", () => {
    render(<><Chip status="ready" /><JobSteps active="bill" /></>);
    expect(screen.getByText("तैयार")).toBeInTheDocument();
    expect(screen.getByText("नया जॉब और चेक-इन")).toBeInTheDocument();
  });
  it("audit and permission words are translated", () => {
    for (const k of ["All actions", "Gave a discount", "See the audit log", "{a} days ago"]) expect(translate("hi", k)).not.toBe(k);
  });
});
