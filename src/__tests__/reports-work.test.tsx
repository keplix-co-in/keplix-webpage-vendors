import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
const perms = vi.hoisted(() => ({ list: [] as string[], role: "owner" }));
vi.mock("@/hooks/useMe", () => ({
  useCan: () => (p: string | string[]) => (Array.isArray(p) ? p : [p]).some((x) => perms.list.includes(x)),
  useMe: () => ({ data: { permissions: perms.list, user: { name: "T" }, role: { name: "R", key: perms.role }, garage: { name: "G" } } }),
}));
const mocks = vi.hoisted(() => ({ jobsReport: vi.fn(), staffReport: vi.fn(), stockReport: vi.fn(), salesReport: vi.fn(), ageingReport: vi.fn() }));
vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), api: mocks }));

import Home from "@/app/app/reports/page";
import Jobs from "@/app/app/reports/jobs/page";
import Staff from "@/app/app/reports/staff/page";
import Stock from "@/app/app/reports/stock/page";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const kind = { full: 2, quick: 1, avgFullDays: 1.5, avgQuickMins: 30, longestFullDays: 2, longestQuickMins: 30 };

describe("reports home", () => {
  beforeEach(() => { localStorage.clear(); });
  it("owner: profit per job is first, parts sales and expense report are gone", () => {
    perms.list = ["reports.view", "money.view", "jobs.view_all", "stock.edit", "attendance.manage"];
    wrap(<Home />);
    const names = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(names[0]).toBe("Profit per job");
    expect(names).toEqual(expect.arrayContaining(["Jobs report", "Stock report", "Staff report", "Sales & GST"]));
    expect(names.join()).not.toMatch(/Parts sales|Expense|Day book/);
  });
  it("manager: profit per job is shown as not available", () => {
    perms.list = ["jobs.view_all", "stock.edit", "attendance.manage", "udhaar.view"];
    wrap(<Home />);
    expect(screen.getAllByText("Not available for your role").length).toBeGreaterThan(0);
    expect(screen.queryAllByRole("link", { name: "Open report" }).map((a) => a.getAttribute("href"))).not.toContain("/app/reports/profit");
  });
});

describe("work reports", () => {
  it("jobs report shows the split and per mechanic table", async () => {
    perms.list = ["jobs.view_all"];
    mocks.jobsReport.mockResolvedValue({ from: "a", to: "b", done: 3, prevDone: 1, open: 2, openByStatus: [{ status: "in_progress", jobs: 2 }], ...kind, weeks: [{ label: "01-07", jobs: 3 }], bestWeek: { label: "01-07", jobs: 3 }, mechanics: [{ membershipId: "m1", name: "Imran", total: 3, ...kind }] });
    wrap(<Jobs />);
    expect(await screen.findByText("Imran")).toBeInTheDocument();
    expect(screen.getByText("Quick jobs")).toBeInTheDocument();
  });
  it("jobs report is refused without access", () => {
    perms.list = ["stock.view"];
    mocks.jobsReport.mockClear();
    wrap(<Jobs />);
    expect(screen.getByText(/Jobs report/)).toBeInTheDocument();
    expect(mocks.jobsReport).not.toHaveBeenCalled();
  });
  it("staff report has no money and links to attendance", async () => {
    perms.list = ["attendance.manage"];
    mocks.staffReport.mockResolvedValue({ from: "a", to: "b", rows: [{ membershipId: "m1", name: "Imran", total: 3, daysPresent: 25, daysMarked: 26, ...kind }], totals: { done: 3, mechanics: 1, perMechanic: 3, ...kind, daysPresent: 25, daysMarked: 26, attendancePct: 96 } });
    wrap(<Staff />);
    expect((await screen.findAllByText("Imran")).length).toBeGreaterThan(0);
    expect(screen.getByText("Open attendance").closest("a")).toHaveAttribute("href", "/app/team");
    expect(document.body.textContent).not.toMatch(/₹/);
  });
  it("stock report hides every value when the server sent none", async () => {
    perms.list = ["stock.edit"];
    mocks.stockReport.mockResolvedValue({ from: "a", to: "b", asOf: "b", partCount: 2, lowCount: 1, outCount: 0, groups: [{ group: "Brakes" }], low: [{ id: "p1", name: "Brake pad", onHand: 2, min: 6, group: "Brakes", supplier: "Bharat" }], fast: [], slow: [] });
    wrap(<Stock />);
    expect(await screen.findByText("Brake pad")).toBeInTheDocument();
    expect(screen.queryByText("Stock value")).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/₹/);
  });
});
