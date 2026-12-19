import { cleanup, screen, waitFor } from "@testing-library/react";
import type { ComponentType } from "react";
import { vi } from "vitest";
import { renderAs } from "@/test/renderAs";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/app/today", useSearchParams: () => new URLSearchParams(), useParams: () => ({ id: "1" }), redirect: vi.fn(), notFound: vi.fn(),
}));
HTMLCanvasElement.prototype.getContext = (() => new Proxy({}, { get: () => () => ({}), set: () => true })) as never;

const loaders = import.meta.glob("/src/app/app/**/page.tsx") as Record<string, () => Promise<{ default: ComponentType<Record<string, unknown>> }>>;
const ready = <T,>(v: T) => Object.assign(Promise.resolve(v), { status: "fulfilled", value: v });
const open = async (route: string, perms: string[], data: [RegExp, unknown][], roleKey?: string) => {
  const file = Object.keys(loaders).find((f) => f.replace("/src/app", "").replace("/page.tsx", "") === route)!;
  const Page = (await loaders[file]()).default;
  return renderAs(<Page params={ready({ id: "1" })} searchParams={ready({})} />, perms, { data, roleKey });
};
const text = () => document.body.textContent ?? "";
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const veh = { id: "v1", plate: "MH12AB1234", make: "Maruti", model: "Swift" };
const now = new Date().toISOString();

describe("jobs board: estimate amounts follow jobs.prices", () => {
  const data: [RegExp, unknown][] = [[/^\/jobs(\?|$)/, { jobs: [{ id: "j1", number: 7, status: "estimate_sent", complaint: "Brake noise", createdAt: now, customer: { id: "c1", name: "Ravi Kumar", phone: "98xxxxxx10" }, vehicle: veh, estimatePaise: 1234500 }] }]];
  it("a counter role without jobs.prices sees the job but no amount, even if the server sent one", async () => {
    await open("/app/jobs", ["jobs.view_all"], data);
    await waitFor(() => expect(text()).toContain("Brake noise"));
    expect(text()).not.toMatch(/12,345/);
  });
  it("a role with jobs.prices sees the amount", async () => {
    await open("/app/jobs", ["jobs.view_all", "jobs.prices"], data);
    await waitFor(() => expect(text()).toMatch(/12,345/));
  });
});

describe("stock: buy price and stock value follow stock.costs", () => {
  const part = { id: "p1", name: "Brake pad set", partNo: "BP-1", unit: "pcs", gstRate: 18, buyPaise: 777700, sellPaise: 999900, reorderLevel: 2, active: true, onHand: 3, low: false, negative: false, category: "Brakes" };
  const data: [RegExp, unknown][] = [[/^\/parts(\?|$)/, { parts: [part] }], [/^\/parts\/p1/, { part, movements: [], usedOnJobs: [], usedToday: false }]];
  it("stock.edit without stock.costs: no buy price on the list even if the server sent it", async () => {
    await open("/app/parts", ["stock.view", "stock.edit"], data);
    await waitFor(() => expect(text()).toContain("Brake pad set"));
    expect(text()).not.toMatch(/7,777/);
    expect(screen.queryAllByText("Buy price")).toHaveLength(0);
    expect(screen.queryAllByText("Stock value")).toHaveLength(0);
  });
  it("stock.costs shows buy price and stock value", async () => {
    await open("/app/parts", ["stock.view", "stock.edit", "stock.costs"], data);
    await waitFor(() => expect(text()).toMatch(/7,777/));
    expect(screen.queryAllByText("Stock value").length).toBeGreaterThan(0);
  });
  it("part page: no buy price box and no buy price text without stock.costs", async () => {
    await open("/app/parts/[id]", ["stock.view", "stock.edit"], [[/^\/parts\/1/, { part, movements: [], usedOnJobs: [], usedToday: false }]]);
    await waitFor(() => expect(screen.queryAllByLabelText("Name").length).toBeGreaterThan(0));
    expect(screen.queryAllByLabelText("Buy price (₹)")).toHaveLength(0);
    expect(text()).not.toMatch(/7,777|7777/);
  });
});

describe("customers: phone numbers stay masked as the server sent them", () => {
  const row = { id: "c1", name: "Ravi Kumar", phone: "98xxxxxx10", vehicles: [veh], udhaarPaise: 555500, jobCount: 2, lastVisit: now };
  it("list shows the masked phone and never an unmasked one", async () => {
    await open("/app/customers", ["customers.view", "customers.edit"], [[/^\/customers(\?|$)/, { customers: [row], total: 1, counts: { all: 1, recent: 1, company: 0 } }]]);
    await waitFor(() => expect(text()).toContain("Ravi Kumar"));
    expect(text()).not.toMatch(/9876543210/);
  });
  it("list: udhaar amount only with money.view", async () => {
    const data: [RegExp, unknown][] = [[/^\/customers(\?|$)/, { customers: [row], total: 1, counts: { all: 1, recent: 1, company: 0 } }]];
    await open("/app/customers", ["customers.view", "customers.edit"], data);
    await waitFor(() => expect(text()).toContain("Ravi Kumar"));
    expect(text()).not.toMatch(/5,555/);
  });
});

describe("staff pages: salary and phone are owner-only", () => {
  const s = { id: "m2", userId: "u2", name: "Suresh Mechanic", phone: "9812345678", email: null, active: true, hasPin: true, role: { id: "r2", key: "mechanic", name: "Mechanic" }, createdAt: now, salaryPaise: 2500000, salaryType: "monthly", title: "Senior" };
  it("a manager (staff.view, not owner) sees the person but no salary and no phone, even if the server sent them", async () => {
    await open("/app/staff/[id]", ["staff.view"], [[/^\/staff\/1/, { staff: s, jobs: [], openJobs: [], attendance: [], month: "2026-12" }]], "manager");
    await waitFor(() => expect(text()).toContain("Suresh Mechanic"));
    expect(text()).not.toMatch(/25,000/);
    expect(text()).not.toContain("9812345678");
    expect(screen.queryAllByText("Salary and details")).toHaveLength(0);
  });
  it("the owner sees salary and phone", async () => {
    await open("/app/staff/[id]", ["staff.view", "staff.manage"], [[/^\/staff\/1/, { staff: s, jobs: [], openJobs: [], attendance: [], month: "2026-12" }]], "owner");
    await waitFor(() => expect(text()).toMatch(/25,000/));
    expect(text()).toContain("9812345678");
  });
  it("the staff list hides phone numbers from a non-owner", async () => {
    await open("/app/staff", ["staff.view"], [[/^\/staff(\?|$)/, { staff: [s] }]], "manager");
    await waitFor(() => expect(text()).toContain("Suresh Mechanic"));
    expect(text()).not.toContain("9812345678");
  });
});

describe("job card: prices follow jobs.prices", () => {
  const job = { id: "1", number: 12, status: "in_progress", complaint: "Clutch slipping", createdAt: now, customer: { id: "c1", name: "Ravi Kumar", phone: "98xxxxxx10" }, vehicle: veh, estimatePaise: 4567800,
    lines: [{ id: "l1", kind: "part", name: "Clutch plate", qty: 1, unitPaise: 4567800, totalPaise: 4567800, approved: true, approval: "whatsapp" }] };
  const data: [RegExp, unknown][] = [[/^\/jobs\/1$/, { job }], [/^\/jobs\/1\/steps/, { steps: [] }], [/^\/jobs\/1\/estimate/, { estimate: null }], [/^\/jobs\/1\/photos/, { photos: [] }]];
  it("a mechanic-like role (jobs.view_all + jobs.edit, no jobs.prices) sees the work but no price even if the server sent one", async () => {
    await open("/app/jobs/[id]", ["jobs.view_all", "jobs.edit"], data);
    await waitFor(() => expect(text()).toContain("Clutch"));
    expect(text()).not.toMatch(/45,678/);
  });
  it("jobs.prices shows the price", async () => {
    await open("/app/jobs/[id]", ["jobs.view_all", "jobs.edit", "jobs.prices"], data);
    await waitFor(() => expect(text()).toMatch(/45,678/));
  });
});
