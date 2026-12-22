import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderAs, type RenderOpts } from "@/test/renderAs";
import { SendEstimate } from "@/components/jobflow/SendEstimate";
import { AskPart } from "@/components/jobflow/AskPart";
import { csvCell } from "@/lib/exportFiles";
import Customers from "@/app/app/customers/page";
import Appointments from "@/app/app/appointments/page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/app", useSearchParams: () => new URLSearchParams() }));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const estimate = (status: string, send: boolean): [RegExp, unknown] => [/^GET \/jobs\/1\/estimate$/, { estimate: { version: 1, status, shareToken: "tok1", discountPaise: 0 }, can: { send } }];
const open = (data: RenderOpts["data"], hasNew = true) => {
  const win = { location: { href: "" }, close: vi.fn() };
  const r = renderAs(<SendEstimate jobId="1" hasNew={hasNew} label="Send estimate" phone="9811022457" text="Namaste." onSent={vi.fn()} />, ["jobs.edit"], { data });
  vi.stubGlobal("open", vi.fn(() => win));
  return { ...r, win };
};
const posts = (r: { reqs: { method: string; path: string }[] }) => r.reqs.filter((q) => q.method === "POST").map((q) => q.path);

describe("send estimate on WhatsApp", () => {
  it("manager: marks a draft sent, then opens WhatsApp with the approval link", async () => {
    const r = open([[/^POST \/jobs\/1\/estimate\/send$/, { estimate: { shareToken: "tok9" } }], estimate("draft", true)]);
    fireEvent.click(await screen.findByRole("button", { name: "Send estimate" }));
    await waitFor(() => expect(decodeURIComponent(r.win.location.href)).toContain("/e/tok9"));
    expect(posts(r)).toEqual(["/jobs/1/estimate/send"]);
  });
  it("already sent: sends the same link again without a new version", async () => {
    const r = open([estimate("sent", true)], false);
    fireEvent.click(await screen.findByRole("button", { name: "Send the link again" }));
    await waitFor(() => expect(decodeURIComponent(r.win.location.href)).toContain("/e/tok1"));
    expect(posts(r)).toEqual([]);
    expect(screen.getByRole("button", { name: "Change the estimate" })).toBeTruthy();
  });
  it("answered estimate with new lines: makes a new version first", async () => {
    const r = open([[/^POST \/jobs\/1\/estimate\/new-version$/, {}], [/^POST \/jobs\/1\/estimate\/send$/, { estimate: { shareToken: "tok2" } }], estimate("approved", true)]);
    fireEvent.click(await screen.findByRole("button", { name: "Send estimate" }));
    await waitFor(() => expect(r.win.location.href).not.toBe(""));
    expect(posts(r)).toEqual(["/jobs/1/estimate/new-version", "/jobs/1/estimate/send"]);
  });
  it("server refuses: the blank window is closed", async () => {
    const r = open([estimate("draft", true)]);
    const fetch = globalThis.fetch;
    vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => init?.method === "POST"
      ? Promise.resolve({ ok: false, status: 400, statusText: "400", text: () => Promise.resolve(JSON.stringify({ error: { code: "X", message: "No priced lines" } })) })
      : fetch(url, init)));
    fireEvent.click(await screen.findByRole("button", { name: "Send estimate" }));
    await waitFor(() => expect(r.win.close).toHaveBeenCalled());
  });
  it("someone who cannot send gets a plain YES message, no link", async () => {
    open([estimate("draft", false)]);
    const a = await screen.findByRole("link", { name: "Send estimate" });
    expect(decodeURIComponent(a.getAttribute("href")!)).toContain("reply YES");
    expect(a.getAttribute("href")).not.toContain("%2Fe%2F");
  });
});

describe("ask for a part on the desktop job card", () => {
  it("sends the trimmed part name and says so", async () => {
    const r = renderAs(<AskPart jobId="1" onSent={vi.fn()} />, ["jobs.edit"], { data: [[/^POST \/jobs\/1\/part-ask$/, {}]] });
    const button = screen.getByRole("button", { name: "Send to counter" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Which part?"), { target: { value: "  Brake fluid " } });
    fireEvent.click(button);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Sent to the counter"));
    expect(r.reqs.find((q) => q.method === "POST")?.body).toEqual({ part: "Brake fluid" });
  });
});

describe("CSV export", () => {
  it("does not let a cell start a spreadsheet formula", () => {
    expect(csvCell('=HYPERLINK("x")')).not.toMatch(/^"?=/);
    expect(csvCell("Ravi")).toContain("Ravi");
  });
});

const links = () => screen.queryAllByRole("link").map((a) => a.getAttribute("href"));

describe("no links to pages the role cannot open", () => {
  const customers: RenderOpts["data"] = [[/^\/customers(\?|$)/, { customers: [], total: 0, counts: { all: 0, recent: 0, company: 0 } }]];
  it("duplicate customers only with roles.manage", async () => {
    renderAs(<Customers />, ["customers.view", "customers.edit"], { data: customers });
    await screen.findAllByRole("link", { name: /Add customer/ });
    expect(links()).not.toContain("/app/customers/duplicates");
    cleanup();
    renderAs(<Customers />, ["customers.view", "customers.edit", "roles.manage"], { data: customers });
    await waitFor(() => expect(links()).toContain("/app/customers/duplicates"));
  });
  it("calendar rows open only with appointments.manage", async () => {
    const data: RenderOpts["data"] = [[/^\/appointments/, { appointments: [{ id: "a1", startsAt: new Date().toISOString(), status: "booked", kind: "drop_in", serviceNote: "Service", customer: { id: "c1", name: "Ravi Kumar" }, vehicle: null }] }]];
    renderAs(<Appointments />, ["appointments.view"], { data });
    await screen.findAllByText("Ravi Kumar");
    expect(links()).not.toContain("/app/appointments/a1");
    cleanup();
    renderAs(<Appointments />, ["appointments.view", "appointments.manage"], { data });
    await waitFor(() => expect(links()).toContain("/app/appointments/a1"));
  });
});
