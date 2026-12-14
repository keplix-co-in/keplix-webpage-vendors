import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
const perms = vi.hoisted(() => ({ list: [] as string[] }));
vi.mock("@/hooks/useMe", () => ({ useCan: () => (p: string | string[]) => (Array.isArray(p) ? p : [p]).some((x) => perms.list.includes(x)), useIsOwner: () => false, useMe: () => ({ data: { permissions: perms.list, user: { name: "Test" }, role: { name: "Mechanic", key: "mechanic" }, garage: { name: "Test garage" } } }) }));
const mocks = vi.hoisted(() => ({ parts: vi.fn(), part: vi.fn(), purchases: vi.fn(), purchase: vi.fn(), suppliers: vi.fn(), supplier: vi.fn(), supplierSummary: vi.fn(), partsReport: vi.fn(), salesReport: vi.fn(), daybook: vi.fn(), bill: vi.fn() }));
vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), api: mocks }));

import Parts from "@/app/app/parts/page";
import BuyParts from "@/app/app/purchases/new/page";
import Suppliers from "@/app/app/suppliers/page";
import PartsReport from "@/app/app/reports/parts/page";
import { TaxRows } from "@/components/ui";
import { groupedNav } from "@/lib/permissions";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const mechanic = ["stock.view", "appointments.view", "attendance.view", "jobs.view_own"];
const manager = ["stock.view", "stock.edit", "suppliers.view", "purchases.manage"];

describe("cost-stripped responses (manager: no stock.costs)", () => {
  beforeEach(() => { perms.list = manager; });
  it("parts list shows stock and sell price but no buy price and does not crash", async () => {
    mocks.parts.mockResolvedValue([{ id: "p1", name: "Brake pad", unit: "set", gstRate: 28, sellPaise: 120000, reorderLevel: 2, active: true, onHand: 1, low: true, negative: false }]);
    wrap(<Parts />);
    expect((await screen.findAllByText("Brake pad")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("₹1,200").length).toBeGreaterThan(0);
    expect(screen.queryByText(/Buy price/)).not.toBeInTheDocument();
    expect(screen.getAllByText("Low").length).toBeGreaterThan(0); // desktop table + phone list both render
    expect(screen.queryByText("Stock value")).not.toBeInTheDocument();
  });
  it("a mechanic gets the no-access page on Stock", async () => {
    perms.list = mechanic;
    mocks.parts.mockResolvedValue([]);
    wrap(<Parts />);
    expect((await screen.findAllByText(/View stock/)).length).toBeGreaterThan(0);
  });
  it("buy parts and suppliers without amounts show no money", async () => {
    perms.list = ["suppliers.view"];
    mocks.purchases.mockResolvedValue([{ id: "pb1", supplierId: "s1", billNo: "22", billDate: "2026-12-09T00:00:00.000Z", status: "unpaid", supplier: { id: "s1", name: "Auto Spares" } }]);
    mocks.suppliers.mockResolvedValue([{ id: "s1", name: "Auto Spares", active: true }]);
    mocks.parts.mockResolvedValue([]);
    const a = wrap(<BuyParts />);
    expect((await screen.findAllByText("Auto Spares")).length).toBeGreaterThan(0);
    expect(screen.queryByText("Due")).not.toBeInTheDocument(); // the recent list carries no amount or Due tag
    a.unmount();
    wrap(<Suppliers />);
    expect((await screen.findAllByText("Auto Spares")).length).toBeGreaterThan(0);
    // No payable figure is invented for a cost-stripped supplier.
    expect(screen.queryByText("You owe")).not.toBeInTheDocument();
  });
  it("parts report hides cost and margin when absent", async () => {
    perms.list = [...mechanic, "reports.view"];
    mocks.salesReport.mockResolvedValue({ from: "a", to: "b", billedPaise: 0, collectedPaise: 0, jobs: 0, billCount: 0, avgBillPaise: 0, labourPaise: 0, partsPaise: 0, byMode: [], perDay: [] });
    mocks.partsReport.mockResolvedValue({ from: "a", to: "b", parts: [{ partId: "p1", name: "Brake pad", unit: "set", qty: 2, revenuePaise: 240000 }], revenuePaise: 240000 });
    wrap(<PartsReport />);
    expect(await screen.findByText("Brake pad")).toBeInTheDocument();
    expect(screen.queryByText("Margin")).not.toBeInTheDocument();
    expect(screen.queryByText("Cost")).not.toBeInTheDocument();
  });
});
describe("bill tax rows", () => {
  it("shows CGST and SGST when the split is non-zero", () => {
    render(<dl><TaxRows taxPaise={361} cgstPaise={180} sgstPaise={181} /></dl>);
    expect(screen.getByText("CGST")).toBeInTheDocument(); expect(screen.getByText("SGST")).toBeInTheDocument();
    expect(screen.getByText("₹1.80")).toBeInTheDocument(); expect(screen.queryByText("Tax")).not.toBeInTheDocument();
  });
  it("falls back to one Tax row for zero or absent split", () => {
    const { rerender } = render(<dl><TaxRows taxPaise={0} cgstPaise={0} sgstPaise={0} /></dl>);
    expect(screen.getByText("Tax")).toBeInTheDocument(); expect(screen.queryByText("CGST")).not.toBeInTheDocument();
    rerender(<dl><TaxRows taxPaise={undefined} /></dl>);
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
describe("sidebar groups", () => {
  it("follows the canvas side menu: groups, order, and hides what the role lacks", () => {
    const g = groupedNav(["jobs.view_all", "appointments.view", "expenses.view", "stock.view", "stock.costs", "suppliers.view", "reports.view", "attendance.view"]);
    expect(g.map((x) => x.group)).toEqual(["Work", "Finance", "Stock", "Reports", "Team"]);
    expect(g.find((x) => x.group === "Work")!.items.map((i) => i.label)).toEqual(["Today", "Jobs board", "Appointments"]);
    expect(g.find((x) => x.group === "Finance")!.items.map((i) => i.label)).toEqual(["Daily hisab", "Export for CA / Tally"]);
    expect(g.find((x) => x.group === "Stock")!.items.map((i) => i.label)).toEqual(["Stock", "Buy parts", "Suppliers"]);
  });
  it("hides an item whose module is switched off, and shows all when modules are unknown", () => {
    const owner = ["jobs.view_all", "appointments.view", "appointments.manage", "customers.view", "customers.edit", "customers.phone"];
    const off = groupedNav(owner, { appointments: false, reminders: false, reviews: false }).flatMap((x) => x.items.map((i) => i.label));
    expect(off).toEqual(["Today", "Jobs board", "Customers", "Complaints"]);
    const unknown = groupedNav(owner).flatMap((x) => x.items.map((i) => i.label));
    expect(unknown).toEqual(expect.arrayContaining(["Appointments", "Service reminders", "Reviews"]));
  });
  it("mechanic sees appointments and attendance but no stock pages, money or reports", () => {
    const labels = groupedNav(mechanic).flatMap((x) => x.items.map((i) => i.label));
    expect(labels).toEqual(expect.arrayContaining(["Today", "Jobs board", "Appointments", "Team & attendance"]));
    for (const hidden of ["Expenses", "Daily hisab", "Stock", "Buy parts", "Suppliers", "Services & prices", "Reports"]) expect(labels).not.toContain(hidden);
  });
});
