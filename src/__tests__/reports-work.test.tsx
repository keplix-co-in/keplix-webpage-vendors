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
const mocks = vi.hoisted(() => ({ jobsReport: vi.fn(), stockReport: vi.fn(), salesReport: vi.fn(), ageingReport: vi.fn() }));
vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), api: mocks }));

import Home from "@/app/app/reports/page";
import Jobs from "@/app/app/reports/jobs/page";
import Stock from "@/app/app/reports/stock/page";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const kind = { full: 2, quick: 1, avgFullDays: 1.5, avgFullMins: 2160, avgQuickMins: 30, longestFullDays: 2, longestFullMins: 2880, longestQuickMins: 30 };

describe("reports home", () => {
  beforeEach(() => { localStorage.clear(); });
  it("owner: profit per job is first, parts sales and expense report are gone", () => {
    perms.list = ["reports.view", "money.view", "jobs.view_all", "stock.edit", "attendance.manage"];
    wrap(<Home />);
    const names = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(names[0]).toBe("Profit per job");
    expect(names).toEqual(expect.arrayContaining(["Jobs & mechanics", "Stock report", "Sales & GST"]));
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
  it("stock report hides every value when the server sent none", async () => {
    perms.list = ["stock.edit"];
    mocks.stockReport.mockResolvedValue({ from: "a", to: "b", asOf: "b", partCount: 2, lowCount: 1, outCount: 0, groups: [{ group: "Brakes" }], low: [{ id: "p1", name: "Brake pad", onHand: 2, min: 6, group: "Brakes", supplier: "Bharat" }], fast: [], slow: [] });
    wrap(<Stock />);
    expect(await screen.findByText("Brake pad")).toBeInTheDocument();
    expect(screen.queryByText("Stock value")).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/₹/);
  });
});

describe("reports audit fixes (2026-12-19)", () => {
  it("home: only the six reports, no favourites and no Coming soon", () => {
    perms.list = ["reports.view", "money.view", "jobs.view_all", "stock.edit", "udhaar.view"];
    wrap(<Home />);
    const names = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(names).toEqual(["Profit per job", "Jobs & mechanics", "Sales & GST", "Udhaar report", "Export for CA / Tally", "Stock report", "Customers report"]);
    expect(document.body.textContent).not.toMatch(/Coming soon|favourite|Staff report|Mechanic report|Business summary/i);
  });
  it("jobs & mechanics: shows days present, hours for a short full job, and a Not assigned row", async () => {
    perms.list = ["jobs.view_all"];
    const row = { full: 1, quick: 0, avgFullDays: 0, avgFullMins: 45, avgQuickMins: 0, longestFullDays: 0, longestFullMins: 45, longestQuickMins: 0 };
    mocks.jobsReport.mockResolvedValue({ from: "a", to: "b", done: 2, prevDone: 1, open: 0, openByStatus: [], ...row, full: 2, weeks: [{ label: "01-07", jobs: 2 }], bestWeek: { label: "01-07", jobs: 2 },
      mechanics: [{ membershipId: "m1", name: "Imran", total: 1, daysPresent: 9, daysMarked: 10, ...row }, { membershipId: "none", name: "Not assigned", total: 1, daysPresent: 0, daysMarked: 0, ...row }] });
    wrap(<Jobs />);
    expect(await screen.findByText("Not assigned")).toBeInTheDocument();
    expect(screen.getByText("9 of 10")).toBeInTheDocument();
    expect(screen.queryByText("0 min")).not.toBeInTheDocument();
    expect(screen.getAllByText("45 min").length).toBeGreaterThan(0);
  });
});
