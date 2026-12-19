import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { groupedNav, visibleNav } from "@/lib/permissions";
import { RecordPaymentPanel } from "@/components/finance/RecordPaymentPanel";
import type { Bill } from "@/lib/api";

const perms = vi.hoisted(() => ({ list: [] as string[] }));
vi.mock("@/hooks/useMe", () => ({
  useCan: () => (p: string | string[]) => (Array.isArray(p) ? p : [p]).some((x) => perms.list.includes(x)),
  useMe: () => ({ data: { garage: { upiId: "garage@upi" }, role: { key: "accountant" }, user: { name: "Pooja" } } }),
}));

// Accountant preset from the backend (garage-os-backend/src/rbac/presets.ts)
const accountant = ["garage.view", "customers.view", "customers.phone", "bills.view", "payments.view", "payments.record", "payments.confirm", "udhaar.view", "udhaar.manage", "money.view", "audit.view", "stock.view", "stock.costs", "suppliers.view", "suppliers.pay", "expenses.view", "expenses.create", "cash.close", "reports.view", "attendance.view"];
const manager = ["bills.view", "bills.create", "payments.view", "payments.record", "payments.confirm", "udhaar.view", "udhaar.manage", "jobs.view_all", "jobs.prices"];
const owner = [...new Set([...accountant, ...manager, "roles.manage", "bills.cancel", "staff.view", "stock.edit", "purchases.manage"])];
const labels = (p: string[], g: string) => groupedNav(p).find((x) => x.group === g)?.items.map((i) => i.label);

describe("Finance menu (canvas page 7)", () => {
  it("is called Finance, never Money, with the four kept screens", () => {
    expect(groupedNav(owner).map((g) => g.group)).not.toContain("Money");
    expect(labels(owner, "Finance")).toEqual(["Bills & payments", "Udhaar", "Daily hisab", "Export for CA / Tally"]);
  });
  it("drops Payments, Expenses, Day book, Cash book, Daily closing, Insurance and Packages & AMC", () => {
    const all = visibleNav(owner).map((i) => i.label);
    for (const gone of ["Payments", "Expenses", "Day book", "Cash book", "Daily closing", "Insurance claims", "Packages & AMC", "Accountant export"]) expect(all).not.toContain(gone);
  });
  it("accountant sees all four; manager has no export", () => {
    expect(labels(accountant, "Finance")).toEqual(["Bills & payments", "Udhaar", "Daily hisab", "Export for CA / Tally"]);
    expect(labels(manager, "Finance")).toEqual(["Bills & payments", "Udhaar"]);
  });
  it("Profit per job needs money.view", () => {
    // the page and the server also need the owner role, so the menu entry shows only to the owner (visibleNav's second argument)
    const has = (p: string[], isOwner = false) => visibleNav(p, isOwner).some((i) => i.label === "Profit per job");
    expect(has(owner, true)).toBe(true);
    expect(has(owner)).toBe(false);
    expect(has(["money.view"])).toBe(false);
    expect(has(["reports.view"], true)).toBe(false);
  });
});

const bill = { id: "b1", number: 412, status: "issued", subtotalPaise: 380000, taxPaise: 68400, totalPaise: 448400, paidPaise: 0, balancePaise: 448400, customer: { id: "c1", name: "Neha Gupta" }, issuedAt: "2026-12-09T10:00:00Z", payments: [] } as unknown as Bill;
const wrap = (b: Bill) => render(<QueryClientProvider client={new QueryClient()}><RecordPaymentPanel bill={b} onClose={() => undefined} /></QueryClientProvider>);

describe("Record payment panel on the bill", () => {
  it("offers cash, UPI, card and udhaar to the accountant, with no delete or price controls", () => {
    perms.list = accountant;
    wrap(bill);
    expect(screen.getByRole("dialog", { name: "Record payment" })).toBeTruthy();
    for (const l of [/Cash/, /UPI \(/, /Card/, /Pay later \(Udhaar\)/]) expect(screen.getByLabelText(l)).toBeTruthy();
    expect(screen.queryByText(/delete/i)).toBeNull();
    expect(screen.queryByText(/discount|price/i)).toBeNull();
    expect((screen.getByRole("button", { name: "Confirm payment" }) as HTMLButtonElement).disabled).toBe(true);
  });
  it("shows a customer-typed UTR with Confirm and Reject to someone who can confirm", () => {
    perms.list = accountant;
    wrap({ ...bill, payments: [{ id: "p1", method: "upi", status: "pending", utr: "412345670281", amountPaise: 448400 }] } as unknown as Bill);
    expect(screen.getByText("412345670281")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reject, money not received" })).toBeTruthy();
  });
  it("hides Confirm and Reject from someone who cannot confirm", () => {
    perms.list = ["bills.view", "payments.record"];
    wrap({ ...bill, payments: [{ id: "p1", method: "upi", status: "pending", utr: "412345670281", amountPaise: 100 }] } as unknown as Bill);
    expect(screen.queryByRole("button", { name: "Reject, money not received" })).toBeNull();
  });
});
