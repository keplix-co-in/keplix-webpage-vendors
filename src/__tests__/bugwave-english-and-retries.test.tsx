import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderAs } from "@/test/renderAs";
import { request } from "@/lib/api";
import { idemKey, IDEM_TTL_MS } from "@/lib/idem";
import { setLang, translate, useT, usePrintInEnglish } from "@/lib/i18n";
import { BodyMarks } from "@/components/jobflow/CheckIn";

// One test per fix: what is stored or sent stays English while the screen is Hindi, and retries cannot double things.
vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/app/today", useSearchParams: () => new URLSearchParams(), useParams: () => ({ id: "1" }), redirect: vi.fn(), notFound: vi.fn(),
}));

const loaders = import.meta.glob("/src/app/app/**/page.tsx") as Record<string, () => Promise<{ default: ComponentType<Record<string, unknown>> }>>;
const ready = <T,>(v: T) => Object.assign(Promise.resolve(v), { status: "fulfilled", value: v });
const open = async (route: string, perms: string[], data: [RegExp, unknown][] = [], fail?: [RegExp, number][]) => {
  const Page = (await loaders[`/src/app${route}/page.tsx`]!()).default;
  return renderAs(<Page params={ready({ id: "1" })} searchParams={ready({})} />, perms, { data, fail });
};
const text = () => document.body.textContent ?? "";
const HINDI = /[ऀ-ॿ]/;
beforeEach(() => setLang("hi"));
afterEach(() => { cleanup(); setLang("en"); vi.unstubAllGlobals(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("values sent to the server stay English on a Hindi screen", () => {
  it("message language options", async () => {
    await open("/app/customers/new", ["customers.edit"]);
    const options = [...document.querySelectorAll<HTMLOptionElement>("#c-lang option")];
    expect(options.map((o) => o.value)).toEqual(["Hindi", "English"]);
    expect(options[0]!.textContent).toMatch(HINDI);
  });
  it("damage kinds Broken and Other", () => {
    const onChange = vi.fn();
    render(<BodyMarks marks={[]} onChange={onChange} />);
    for (const kind of ["Broken", "Other"]) {
      fireEvent.click(document.querySelector("svg[role=img]")!, { clientX: 1, clientY: 1 });
      fireEvent.click(screen.getByRole("button", { name: translate("hi", kind) }));
      expect(onChange.mock.lastCall![0][0]).toMatchObject({ kind, note: kind });
    }
  });
  it("attendance CSV headers", async () => {
    let blob: Blob | undefined;
    URL.createObjectURL = (b) => { blob = b as Blob; return "blob:x"; }; URL.revokeObjectURL = () => {};
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await open("/app/attendance", ["attendance.view"], [[/^\/attendance/, { month: "2026-12", staff: [{ membershipId: "m1", name: "Ravi", role: "mechanic" }], entries: [], summary: {}, overtime: {} }]]);
    const exportBtn = await screen.findByRole("button", { name: translate("hi", "Export register") });
    await waitFor(() => expect(exportBtn).toBeEnabled());
    fireEvent.click(exportBtn);
    const csv = await blob!.text();
    expect(csv.split("\n")[0]).toMatch(/^"Staff","Role",/);
  });
});

it("job bill: empty Labour, Parts and Discount rows stay hidden after the bill is made, in Hindi too", async () => {
  const bill = { id: "b1", number: 4, subtotalPaise: 10000, totalPaise: 10000, paidPaise: 10000, balancePaise: 0 };
  await open("/app/jobs/[id]/bill", ["bills.create"], [
    [/\/estimate$/, { estimate: null }],
    [/^\/jobs\/1$/, { job: { id: "1", number: 7, status: "ready", complaint: "x", lines: [], bill: { id: "b1" }, customer: { name: "Ravi" }, vehicle: { plate: "MH12AB1234" } } }],
    [/^\/bills\/b1$/, { bill }],
  ]);
  await screen.findByText(translate("hi", "Bill #{a} is generated", { a: 4 }));
  const rail = screen.getByText(translate("hi", "Taxable value")).parentElement!.parentElement!.textContent!;
  for (const k of ["Labour", "Parts", "Discount"]) expect(rail).not.toContain(`${translate("hi", k)}₹`);
});

it("buy parts: a retry after a failed bill does not add the new supplier again", async () => {
  const part = { id: "p1", name: "Pad", gstRate: 18, buyPaise: 10000, active: true, onHand: 1 };
  const supplier = { id: "s9", name: "New Shop", active: true };
  const view = await open("/app/purchases/new", ["purchases.manage", "suppliers.view", "stock.view"],
    [[/^POST \/suppliers$/, { supplier }], [/^\/suppliers$/, { suppliers: [] }], [/^\/parts/, { parts: [part] }], [/^\/purchases/, { purchases: [] }]],
    [[/^POST \/purchases$/, 500]]);
  fireEvent.click(await screen.findByRole("button", { name: translate("hi", "+ New supplier") }));
  fireEvent.change(screen.getByLabelText(translate("hi", "New supplier name")), { target: { value: "New Shop" } });
  fireEvent.change(document.querySelector("#pe-bill")!, { target: { value: "A1" } });
  fireEvent.click(await screen.findByRole("button", { name: "+ Pad" }));
  const save = screen.getByRole("button", { name: translate("hi", "Save bill and add stock") });
  const posts = (path: string) => view.reqs.filter((r) => r.method === "POST" && r.path === path);
  fireEvent.click(save);
  await waitFor(() => expect(posts("/purchases")).toHaveLength(1));
  await waitFor(() => expect(save).toBeEnabled());
  fireEvent.click(save);
  await waitFor(() => expect(posts("/purchases")).toHaveLength(2));
  expect(posts("/suppliers")).toHaveLength(1);
  expect(posts("/purchases")[1]!.body).toMatchObject({ supplierId: "s9" });
});

describe("offline and retry keys", () => {
  it("never claims nothing was saved; a read only says there is no connection", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const message = (method: string) => request("/x", { method, auth: false }).catch((e: Error) => e.message);
    const get = (await message("GET")) as string, post = (await message("POST")) as string;
    expect(get).not.toMatch(/saved/);
    expect(post).toMatch(/could not confirm/);
    for (const m of [get, post]) expect(translate("hi", m)).toMatch(HINDI);
  });
  it("a pending key is reused for a retry but not hours later", () => {
    vi.useFakeTimers();
    const first = idemKey("/expenses", "tea");
    vi.advanceTimersByTime(IDEM_TTL_MS - 1);
    expect(idemKey("/expenses", "tea")).toBe(first);
    vi.advanceTimersByTime(IDEM_TTL_MS);
    expect(idemKey("/expenses", "tea")).not.toBe(first);
  });
});

describe("customer paper and messages are English on a Hindi screen", () => {
  it("gate pass: the slip is English, the button stays Hindi", async () => {
    await open("/app/jobs/[id]/gatepass", ["bills.view"], [[/\/handover$/, { handover: { gatePassNo: "GP-1" }, bill: { status: "issued", number: 4 }, closed: true, job: { number: 7, customer: { name: "Ravi" }, vehicle: { plate: "MH12AB1234" } } }]]);
    await waitFor(() => expect(document.querySelector("article")).not.toBeNull());
    expect(document.querySelector("article")!.textContent).not.toMatch(HINDI);
    expect(screen.getByRole("button", { name: translate("hi", "Print") })).toBeInTheDocument();
  });
  it.each(["app/app/bills/[id]/print", "app/app/bills/[id]/receipt", "app/app/customers/[id]/statement", "app/app/jobs/[id]/gatepass"])("%s: nothing inside the paper is translated", (route) => {
    const src = readFileSync(`src/${route}/page.tsx`, "utf8");
    expect(src.slice(src.indexOf("<article"), src.indexOf("</article>"))).not.toMatch(/\btr\(/);
  });
  it("job card print and letterhead use English", () => {
    const src = readFileSync("src/app/app/jobs/[id]/print/page.tsx", "utf8");
    expect(src.slice(src.indexOf("function EstimateSummary"))).not.toMatch(/useT\(\)/);
    expect(readFileSync("src/components/print/GarageHead.tsx", "utf8")).not.toMatch(/useT/);
  });
  it("a screen that is printed directly switches to English for the print only", () => {
    function Paper() { const tr = useT(); usePrintInEnglish(); return <p>{tr("Print")}</p>; }
    render(<Paper />);
    expect(text()).toMatch(HINDI);
    act(() => { window.dispatchEvent(new Event("beforeprint")); });
    expect(text()).toBe("Print");
    act(() => { window.dispatchEvent(new Event("afterprint")); });
    expect(text()).toMatch(HINDI);
  });
  it("udhaar WhatsApp reminder", async () => {
    await open("/app/udhaar/[id]", ["money.view", "udhaar.view", "udhaar.manage"], [[/^\/udhaar/, { customer: { id: "1", name: "Ravi", phone: "9876543210" }, balancePaise: 50000, bills: [], entries: [], reminders: [], payments: [] }]]);
    const link = await screen.findByRole("link", { name: new RegExp(translate("hi", "Send statement on WhatsApp")) });
    const body = decodeURIComponent(link.getAttribute("href")!);
    expect(body).toMatch(/your statement from/);
    expect(body).not.toMatch(HINDI);
  });
  it.each(["udhaar/page", "udhaar/[id]/page", "reports/udhaar/page", "complaints/page", "jobs/new/page", "appointments/new/page", "appointments/[id]/page"])("%s: no translated text inside a message", (f) => {
    const lines = readFileSync(`src/app/app/${f}.tsx`, "utf8").split("\n").filter((l) => /`Namaste /.test(l));
    expect(lines.length).toBeGreaterThan(0);
    // the message itself is the template literal; screen text around it may still be translated
    for (const l of lines) for (const m of l.match(/`Namaste [^\n]*?(?:Thank you\.|shortly\.|call you today\.[^`]*|changes\.)`/g) ?? [l]) expect(m).not.toMatch(/\btr\(/);
  });
});

it("small photo x buttons keep their size and get a larger invisible tap area", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  expect(css).toMatch(/button:not\([^)]*\.kx-x[^)]*\)\s*\{ min-width: 44px/);
  expect(css).toMatch(/\.kx-x::after \{[^}]*inset: -10px/);
  for (const f of ["CheckIn", "JobPhotos"]) expect(readFileSync(`src/components/jobflow/${f}.tsx`, "utf8")).toContain("kx-x absolute");
});
