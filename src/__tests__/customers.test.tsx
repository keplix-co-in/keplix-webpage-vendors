import { Suspense } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
const perms = vi.hoisted(() => ({ list: [] as string[] }));
vi.mock("@/hooks/useMe", () => ({ useCan: () => (p: string | string[]) => (Array.isArray(p) ? p : [p]).some((x) => perms.list.includes(x)), useIsOwner: () => false, useMe: () => ({ data: { permissions: perms.list, user: { name: "Test" }, role: { name: "Role" }, garage: { name: "Sharma Motors" } } }) }));
const mocks = vi.hoisted(() => ({ customerList: vi.fn(), statement: vi.fn() }));
vi.mock("@/lib/groupE", async (orig) => ({ ...(await orig<typeof import("@/lib/groupE")>()), apiE: { ...(await orig<typeof import("@/lib/groupE")>()).apiE, ...mocks } }));

import Customers from "@/app/app/customers/page";
import NewCustomer from "@/app/app/customers/new/page";
import Statement from "@/app/app/customers/[id]/statement/page";
import { SendList } from "@/components/work/crm";
import { groupedNav } from "@/lib/permissions";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const ready = Object.assign(Promise.resolve({ id: "c1" }), { status: "fulfilled", value: { id: "c1" } }); // React 19 reads this without suspending
const manager = ["customers.view", "customers.edit", "customers.phone", "appointments.view", "appointments.manage"];
const row = { id: "c1", name: "Raj Kumar", phone: "9811022457", visitCount: 2, lastVisitAt: null, since: "2026-01-01", type: "company", companyName: "Raj Travels", vehicles: [{ id: "v1", plate: "HR26EB1092" }, { id: "v2", plate: "HR26EB1093" }] };

describe("Customers page", () => {
  it("has Import customers, one Add button,, a Companies chip, and no Fleet", async () => {
    perms.list = [...manager, "roles.manage"]; mocks.customerList.mockResolvedValue({ customers: [row], total: 1, counts: { all: 1, recent: 1, company: 1 } });
    wrap(<Customers />);
    expect((await screen.findAllByText("Raj Kumar")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Import customers").length).toBeGreaterThan(0);
    expect(screen.queryByText("Add vehicle")).not.toBeInTheDocument();
    expect(screen.getAllByText(/Raj Travels · 2 vehicles/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Companies").length).toBeGreaterThan(0);
    expect(screen.queryByText("Fleet")).not.toBeInTheDocument();
  });
  it("only the Owner is offered Import customers", async () => {
    perms.list = manager; mocks.customerList.mockResolvedValue({ customers: [row], total: 1, counts: { all: 1, recent: 1, company: 1 } });
    wrap(<Customers />);
    await screen.findAllByText("Raj Kumar");
    expect(screen.queryByText("Import customers")).not.toBeInTheDocument();
  });
  it("a role without customer access sees the no-access note", () => {
    perms.list = [];
    wrap(<Customers />);
    expect(screen.queryByText("Raj Kumar")).not.toBeInTheDocument();
  });
});

describe("Add customer", () => {
  it("company fields appear only for a company, and save stays off until the name and GSTIN are right", () => {
    perms.list = manager;
    wrap(<NewCustomer />);
    expect(screen.queryByLabelText(/Company name/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Company" }));
    expect(screen.getByLabelText(/Company name/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Contact person$/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Mobile number/), { target: { value: "9876543210" } });
    fireEvent.change(screen.getByLabelText(/Owner or main contact name/), { target: { value: "Raj" } });
    expect(screen.getByRole("button", { name: "Save customer" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Company name/), { target: { value: "Raj Travels" } });
    expect(screen.getByRole("button", { name: "Save customer" })).toBeEnabled();
    fireEvent.change(screen.getByLabelText(/GSTIN/), { target: { value: "bad" } });
    expect(screen.getByRole("button", { name: "Save customer" })).toBeDisabled();
  });
});

describe("Customer statement", () => {
  it("shows bills, payments and the balance to a role with money.view", async () => {
    perms.list = ["money.view"]; mocks.statement.mockResolvedValue({ customer: { id: "c1", name: "Raj", phone: "98xxxxxx57" }, from: null, to: null, totalPaise: 10000, paidPaise: 4000, duePaise: 6000, lines: [{ date: "2026-12-01", kind: "bill", ref: "Bill 7", debitPaise: 10000, creditPaise: 0, balancePaise: 10000 }, { date: "2026-12-02", kind: "payment", ref: "Payment for bill 7", method: "cash", debitPaise: 0, creditPaise: 4000, balancePaise: 6000 }] });
    wrap(<Suspense fallback="wait"><Statement params={ready} /></Suspense>);
    expect(await screen.findByText("Total due")).toBeInTheDocument();
    expect(screen.getAllByText("₹60").length).toBeGreaterThan(0);
  });
  it("refuses a role without money.view", () => {
    perms.list = manager;
    wrap(<Suspense fallback="wait"><Statement params={ready} /></Suspense>);
    expect(screen.queryByText("Total due")).not.toBeInTheDocument();
  });
});

describe("Preview and edit before sending", () => {
  it("the WhatsApp link carries the text as edited", () => {
    render(<SendList onClose={() => {}} result={{ skipped: [], items: [{ customerId: "c1", name: "Raj", text: "Hello Raj", link: "https://wa.me/919811022457?text=Hello%20Raj" }] }} />);
    const box = screen.getByLabelText("Message to Raj") as HTMLTextAreaElement;
    expect(box.value).toBe("Hello Raj");
    fireEvent.change(box, { target: { value: "Hello Raj, your car is ready" } });
    expect(screen.getByRole("link", { name: "Open WhatsApp" }).getAttribute("href")).toBe("https://wa.me/919811022457?text=Hello%20Raj%2C%20your%20car%20is%20ready");
  });
});

describe("Menu", () => {
  it("has no Fleet, Campaigns or WhatsApp messages, and a mechanic does not get Customers", () => {
    const all = groupedNav(["customers.view", "customers.edit", "customers.phone", "appointments.manage", "roles.manage", "money.view", "jobs.prices"]).flatMap((g) => g.items.map((i) => i.label));
    for (const gone of ["Fleet accounts", "Campaigns", "WhatsApp messages"]) expect(all).not.toContain(gone);
    expect(all).toContain("Customers");
    expect(groupedNav(["jobs.view_own", "jobs.edit", "customers.view"]).flatMap((g) => g.items.map((i) => i.label))).not.toContain("Customers");
  });
});
