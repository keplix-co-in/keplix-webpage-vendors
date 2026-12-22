import { cleanup, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { vi } from "vitest";
import { renderAs } from "@/test/renderAs";
import { ALL_PERMISSIONS, NAV, groupedNav, visibleNav } from "@/lib/permissions";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/app/today", useSearchParams: () => new URLSearchParams(), useParams: () => ({ id: "1" }), redirect: vi.fn(), notFound: vi.fn(),
}));
HTMLCanvasElement.prototype.getContext = (() => new Proxy({}, { get: () => () => ({}), set: () => true })) as never;

const loaders = import.meta.glob("/src/app/app/**/page.tsx") as Record<string, () => Promise<{ default: ComponentType<Record<string, unknown>> }>>;
const routeOf = (f: string) => f.replace("/src/app", "").replace("/page.tsx", "") || "/app";
const fileOf = (route: string) => Object.keys(loaders).find((f) => routeOf(f) === route)!;
/** Pages that mount a phone and a desktop variant side by side (CSS hides one), each with its own guard. */
const PHONE_SPLIT = new Set(["/app/customers", "/app/jobs/new", "/app/jobs", "/app/notifications", "/app/parts", "/app/search", "/app/udhaar"]);
const REDIRECT_ONLY = new Set(["/app", "/app/vehicles/new"]);
const ready = <T,>(v: T) => Object.assign(Promise.resolve(v), { status: "fulfilled", value: v });

async function mount(route: string, perms: string[], roleKey?: string) {
  const Page = (await loaders[fileOf(route)]()).default;
  return renderAs(<Page params={ready({ id: "1" })} searchParams={ready({})} />, perms, { roleKey });
}
const denied = () => screen.queryAllByRole("heading", { name: /not part of your role/i }).length > 0;

/** The five system roles, copied from garage-os-backend/src/rbac/presets.ts (keep in step; the owner holds everything). */
const without = (...x: string[]) => ALL_PERMISSIONS.filter((p) => !x.includes(p));
const PRESETS: Record<string, string[]> = {
  owner: [...ALL_PERMISSIONS],
  manager: without("roles.manage", "staff.manage", "garage.edit", "garage.payments", "bills.cancel", "audit.view", "money.view", "stock.costs", "suppliers.pay", "cash.close", "reports.view"),
  mechanic: ["jobs.view_own", "jobs.edit", "jobs.create", "appointments.create", "customers.view", "stock.view", "appointments.view", "attendance.view"],
  accountant: ["garage.view", "customers.view", "customers.phone", "bills.view", "payments.view", "payments.record", "payments.confirm", "udhaar.view", "udhaar.manage", "money.view", "audit.view", "stock.view", "stock.costs", "suppliers.view", "suppliers.pay", "expenses.view", "expenses.create", "cash.close", "reports.view", "attendance.view"],
  receptionist: ["customers.view", "customers.edit", "customers.phone", "jobs.view_all", "jobs.create", "jobs.edit", "appointments.view", "appointments.manage", "stock.view", "attendance.view"],
};

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("sidebar and More menu follow the permissions", () => {
  it("a role with nothing sees only Today", () => {
    expect(visibleNav([]).map((n) => n.href)).toEqual(["/app/today"]);
    expect(groupedNav([]).map((g) => g.group)).toEqual(["Work"]);
  });
  it("null / undefined permissions (before /me loads) show only Today, never throw", () => {
    expect(visibleNav(null).map((n) => n.href)).toEqual(["/app/today"]);
    expect(visibleNav(undefined).map((n) => n.href)).toEqual(["/app/today"]);
  });
  it("every nav entry is reachable by at least one permission and points to a real page", () => {
    for (const n of NAV) {
      expect(fileOf(n.href), `${n.href} has no page`).toBeTruthy();
      expect(n.any.length === 0 || n.any.every((p) => (ALL_PERMISSIONS as readonly string[]).includes(p)), `${n.href} names an unknown permission`).toBe(true);
    }
  });
  it.each(ALL_PERMISSIONS)("a role holding only %s: every menu entry it sees opens a page that does not say 'not part of your role'", async (key) => {
    const hrefs = visibleNav([key]).map((n) => n.href);
    for (const href of hrefs) {
      if (REDIRECT_ONLY.has(href)) continue;
      const { unmount, calls } = await mount(href, [key]);
      await new Promise((r) => setTimeout(r, 5));
      expect(denied(), `menu shows ${href} to a role with only ${key}, but the page refuses it`).toBe(false);
      void calls; unmount(); vi.unstubAllGlobals();
    }
  }, 60_000);
  it.each(Object.keys(PRESETS))("system role %s: every menu entry opens its page", async (role) => {
    for (const n of visibleNav(PRESETS[role], role === "owner")) {
      const { unmount } = await mount(n.href, PRESETS[role], role);
      await new Promise((r) => setTimeout(r, 5));
      expect(denied(), `${role}: menu shows ${n.href} but the page refuses it`).toBe(false);
      unmount(); vi.unstubAllGlobals();
    }
  }, 60_000);
  it("system roles: documented menu per role", () => {
    const m = (r: string) => visibleNav(PRESETS[r], r === "owner").map((n) => n.label);
    expect(m("mechanic")).toEqual(["Today", "Jobs board", "Appointments"]);
    expect(m("receptionist")).toEqual(["Today", "Jobs board", "Appointments", "Customers", "Service reminders", "Reviews", "Complaints", "Team & attendance", "Settings"]);
    expect(m("accountant")).toEqual(expect.arrayContaining(["Bills & payments", "Udhaar", "Daily hisab", "Export for CA / Tally", "Salary", "All reports", "Stock"]));
    expect(m("accountant")).not.toContain("Profit per job"); // owner-only page
    expect(m("manager")).not.toContain("Salary");
    expect(m("manager")).not.toContain("Profit per job");
    expect(m("owner")).toContain("Profit per job");
  });
});

describe("a role holding exactly one permission: pages that refuse it never call the server and never crash", () => {
  const routes = Object.keys(loaders).map(routeOf).filter((r) => !REDIRECT_ONLY.has(r)).sort();
  it.each(ALL_PERMISSIONS)("only %s", async (key) => {
    for (const route of routes) {
      const { unmount, calls } = await mount(route, [key]);
      await new Promise((r) => setTimeout(r, 0));
      // phone-split pages mount a phone variant that has its own (looser) rule and may fetch while the desktop half shows NoAccess
      if (denied() && !PHONE_SPLIT.has(route)) expect(calls, `${route} refuses ${key} but still called ${calls.join(", ")}`).toEqual([]);
      unmount(); vi.unstubAllGlobals();
    }
  }, 120_000);
});
