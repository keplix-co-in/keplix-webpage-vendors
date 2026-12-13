import { render, screen, fireEvent, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
const perms = vi.hoisted(() => ({ list: [] as string[] }));
vi.mock("@/hooks/useMe", () => ({ useCan: () => (p: string | string[]) => (Array.isArray(p) ? p : [p]).some((x) => perms.list.includes(x)), useIsOwner: () => false, useMe: () => ({ data: { permissions: perms.list, user: { name: "Test" }, role: { name: "Role" } } }) }));
const mocks = vi.hoisted(() => ({ parts: vi.fn(), part: vi.fn(), suppliers: vi.fn(), supplier: vi.fn(), supplierSummary: vi.fn(), purchases: vi.fn(), catalogue: vi.fn(), service: vi.fn(), saveService: vi.fn(), createReturn: vi.fn() }));
vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), api: mocks }));

import Parts from "@/app/app/parts/page";
import Suppliers from "@/app/app/suppliers/page";
import Catalogue from "@/app/app/catalogue/page";
import BuyParts from "@/app/app/purchases/new/page";
import { PartPage } from "@/components/stock/PartPage";
import { groupedNav } from "@/lib/permissions";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const owner = ["stock.view", "stock.edit", "stock.costs", "purchases.manage", "suppliers.view", "suppliers.pay", "jobs.prices", "bills.view"];
const manager = ["stock.view", "stock.edit", "purchases.manage", "suppliers.view", "jobs.prices", "bills.view"];
const accountant = ["stock.view", "stock.costs", "suppliers.view", "suppliers.pay", "bills.view"];
const base = { id: "p1", name: "Brake fluid DOT 4, 1 L", partNo: "BF-DOT4-1L", unit: "pcs", gstRate: 18, sellPaise: 45000, reorderLevel: 4, active: true, onHand: 0, low: true, negative: false, category: "Oil and fluids", rack: "B2", hsn: "3819" };
const withBuy = { ...base, buyPaise: 31000 };

describe("Stock page", () => {
  it("owner sees buy price and the stock value tile", async () => {
    perms.list = owner; mocks.parts.mockResolvedValue([{ ...withBuy, onHand: 3, low: true }, { ...withBuy, id: "p2", name: "Oil filter", onHand: 10, low: false }]);
    wrap(<Parts />);
    expect((await screen.findAllByText("Brake fluid DOT 4, 1 L")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Stock value").length).toBeGreaterThan(0);
    expect(screen.getAllByText("₹4,030").length).toBeGreaterThan(0); // 3 x 310 + 10 x 310
    expect(screen.getAllByText("Buy price").length).toBeGreaterThan(0);
  });
  it("manager sees parts and counts but no buy price and no stock value", async () => {
    perms.list = manager; mocks.parts.mockResolvedValue([base]);
    wrap(<Parts />);
    expect((await screen.findAllByText("Brake fluid DOT 4, 1 L")).length).toBeGreaterThan(0);
    expect(screen.queryByText("Buy price")).not.toBeInTheDocument();
    expect(screen.queryByText("Stock value")).not.toBeInTheDocument();
    expect(screen.getAllByText("Out of stock").length).toBeGreaterThan(0);
  });
  it("the Low stock chip narrows the list", async () => {
    perms.list = owner; mocks.parts.mockResolvedValue([{ ...withBuy, onHand: 1 }, { ...withBuy, id: "p2", name: "Oil filter", onHand: 10, low: false }]);
    wrap(<Parts />);
    await screen.findAllByText("Oil filter");
    fireEvent.click(screen.getAllByRole("button", { name: "Low stock" })[0]);
    expect(within(screen.getByRole("table", { name: "Stock" })).queryByText("Oil filter")).not.toBeInTheDocument();
  });
});

describe("Part page", () => {
  const detail = (p: object) => ({ part: p, movements: [{ id: "m1", partId: "p1", type: "in", qty: 6, refType: "purchase", balanceAfter: 6, negative: false, createdAt: "2026-11-28T10:00:00Z", by: "Rakesh", refLabel: "PB-0229", refDetail: "Gupta Auto Parts, GAP/2188" }], usedOnJobs: [], usedToday: false });
  it("manager: no buy price box; owner: has one", async () => {
    perms.list = manager; mocks.part.mockResolvedValue(detail(base));
    const a = wrap(<PartPage id="p1" />);
    expect(await screen.findByLabelText("Sell price (₹)")).toBeInTheDocument();
    expect(screen.queryByLabelText("Buy price (₹)")).not.toBeInTheDocument();
    expect(screen.getByText(/Bought on PB-0229/)).toBeInTheDocument();
    a.unmount();
    perms.list = owner; mocks.part.mockResolvedValue(detail(withBuy));
    wrap(<PartPage id="p1" />);
    expect(await screen.findByLabelText("Buy price (₹)")).toBeInTheDocument();
  });
  it("accountant only looks: boxes and Save are disabled, no correction buttons work", async () => {
    perms.list = accountant; mocks.part.mockResolvedValue(detail(withBuy));
    wrap(<PartPage id="p1" />);
    expect(await screen.findByLabelText("Name")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save part" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add one" })).toBeDisabled();
    expect(screen.getAllByText("View only").length).toBeGreaterThan(0);
  });
  it("Add part opens with empty boxes and no correction panel", async () => {
    perms.list = owner;
    wrap(<PartPage id={null} />);
    expect(await screen.findByLabelText("Name")).toHaveValue("");
    expect(screen.queryByText("Correct stock")).not.toBeInTheDocument();
  });
});

describe("Suppliers page", () => {
  const sup = { id: "s1", name: "Gupta Auto Parts", phone: "98100 00001", active: true, about: "Oils, filters" };
  it("owner sees what is owed and Pay; manager sees the supplier and bills with no money", async () => {
    perms.list = owner; mocks.suppliers.mockResolvedValue([{ ...sup, payablePaise: 900000 }]); mocks.supplierSummary.mockResolvedValue({ month: "2026-12", payablePaise: 900000, billedMonthPaise: 1, billsMonth: 1, paidMonthPaise: 0 });
    mocks.supplier.mockResolvedValue({ supplier: sup, payablePaise: 900000, bills: [], payments: [], partsSupplied: [], ledger: [{ at: "2026-12-02T00:00:00Z", type: "bill", id: "b1", label: "Bill G1", billNo: "GAP/2211", debitPaise: 900000, creditPaise: 0, balancePaise: 900000 }] });
    const a = wrap(<Suppliers />);
    expect((await screen.findAllByText("You owe")).length).toBeGreaterThan(0);
    expect(await screen.findByRole("button", { name: "Pay" })).toBeInTheDocument();
    a.unmount();
    perms.list = manager; mocks.suppliers.mockResolvedValue([sup]); mocks.supplierSummary.mockResolvedValue({ month: "2026-12" });
    mocks.supplier.mockResolvedValue({ supplier: sup, bills: [], payments: [], partsSupplied: [], ledger: [{ at: "2026-12-02T00:00:00Z", type: "bill", id: "b1", label: "Bill G1", billNo: "GAP/2211" }] });
    wrap(<Suppliers />);
    expect(await screen.findByText("GAP/2211")).toBeInTheDocument();
    expect(screen.queryByText("You owe")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pay" })).not.toBeInTheDocument();
  });
});

describe("Buy parts page", () => {
  it("manager can switch to Return to supplier and the saving button changes", async () => {
    perms.list = manager; mocks.suppliers.mockResolvedValue([{ id: "s1", name: "Gupta Auto Parts", active: true }]); mocks.parts.mockResolvedValue([base]); mocks.purchases.mockResolvedValue([]);
    wrap(<BuyParts />);
    expect(await screen.findByRole("button", { name: "Save bill and add stock" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Return to supplier" }));
    expect(screen.getByRole("button", { name: "Save return and take stock out" })).toBeInTheDocument();
    expect(screen.queryByText("Payment")).not.toBeInTheDocument(); // the manager cannot pay a supplier
  });
});

describe("Services & prices", () => {
  it("lists services with price and time; Edit fills the panel; the accountant cannot save", async () => {
    mocks.catalogue.mockResolvedValue({ services: [{ id: "s1", name: "Wheel alignment", note: "Four wheels", code: null, gstRate: 18, pricePaise: 70000, used: 2, groupName: "Tyres", hours: 1 }], parts: [] });
    perms.list = manager;
    const a = wrap(<Catalogue />);
    expect(await screen.findByText("Wheel alignment")).toBeInTheDocument();
    expect(screen.getByText("1 hour")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByLabelText("Service name")).toHaveValue("Wheel alignment");
    expect(screen.getByLabelText("Price (₹)")).toHaveValue("700");
    a.unmount();
    perms.list = accountant;
    wrap(<Catalogue />);
    await screen.findByText("Wheel alignment");
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("button", { name: "Save service" })).toBeDisabled();
  });
});

describe("Stock menu", () => {
  const stock = (p: string[]) => groupedNav(p).find((g) => g.group === "Stock")?.items.map((i) => i.label);
  it("Stock, Buy parts, Suppliers, Services & prices; manager sees Suppliers; mechanic sees none", () => {
    expect(stock(owner)).toEqual(["Stock", "Buy parts", "Suppliers", "Services & prices"]);
    expect(stock(manager)).toEqual(["Stock", "Buy parts", "Suppliers", "Services & prices"]);
    expect(stock(accountant)).toEqual(["Stock", "Buy parts", "Suppliers", "Services & prices"]);
    expect(stock(["stock.view", "jobs.view_own"])).toBeUndefined();
  });
});
