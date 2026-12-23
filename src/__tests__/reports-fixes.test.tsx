import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/hooks/useMe", () => ({
  useCan: () => () => true,
  useMe: () => ({ data: { permissions: ["reports.view", "money.view"], user: { name: "T" }, role: { name: "Owner", key: "owner" }, garage: { name: "G", upiId: "g@upi" } } }),
}));
const m = vi.hoisted(() => ({ salesReport: vi.fn(), profit: vi.fn(), monthly: vi.fn() }));
vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), api: { salesReport: m.salesReport } }));
vi.mock("@/lib/team2", async (orig) => { const o = await orig<typeof import("@/lib/team2")>(); return { ...o, team2: { ...o.team2, profit: m.profit, monthly: m.monthly } }; });

import Sales from "@/app/app/reports/sales/page";
import Profit from "@/app/app/reports/profit/page";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);

describe("Sales & GST settles what it shows", () => {
  it("how-it-was-paid and labour/parts slices include the unrecorded and no-breakdown money, and dues/expenses are on the page", async () => {
    m.salesReport.mockResolvedValue({ from: "2026-12-01", to: "2026-12-19", billedPaise: 100000, collectedPaise: 10000, jobs: 1, billCount: 2, avgBillPaise: 50000, labourPaise: 40000, partsPaise: 30000, taxPaise: 10000, otherPaise: 20000, unpaidPaise: 30000,
      paidByMode: [{ method: "cash", amountPaise: 50000 }], paidUnrecordedPaise: 20000, topServices: [], byMode: [], perDay: [], prev: { from: "2026-11-01", to: "2026-11-19", billedPaise: 1, collectedPaise: 0, jobs: 0, avgBillPaise: 0 } });
    m.monthly.mockResolvedValue({ udhaar: { openingPaise: 1000, newPaise: 2000, recoveredPaise: 500, closingPaise: 2500, waitingForCheckPaise: 0 }, expenses: [{ categoryId: "c", name: "Rent", amountPaise: 90000 }], expensesTotalPaise: 90000, expensesGstClaimedPaise: 1000, expensesNetPaise: 89000 });
    wrap(<Sales />);
    expect(await screen.findByText(/Paid, way of paying not recorded/)).toBeInTheDocument();
    expect(screen.getByText(/Other, no breakdown/)).toBeInTheDocument();
    expect(await screen.findByText("Owed at month end")).toBeInTheDocument();
    expect(screen.getByText("Rent")).toBeInTheDocument();
    expect(screen.getByText(/after the .* GST you can claim back/)).toHaveTextContent("890");
  });
});

describe("Profit per job never shows a false 100%", () => {
  it("a job with a part that has no buying price says Cost missing and is left out of totals", async () => {
    m.profit.mockResolvedValue({ lowMarginPct: 15, insights: [{ title: "Cost missing", detail: "1 of these 2 jobs used a part with no buying price" }],
      totals: { billedPaise: 100000, profitPaise: 60000, marginPct: 60, lowCount: 0, missingCount: 1, knownCount: 1 },
      rows: [{ jobId: "a", number: 1, plate: "P1", car: "", type: "", billedPaise: 100000, partsCostPaise: 40000, mechanicTimePaise: 0, hours: 0, profitPaise: 60000, marginPct: 60, costMissing: false, low: false },
        { jobId: "b", number: 2, plate: "P2", car: "", type: "", billedPaise: 100000, partsCostPaise: 0, mechanicTimePaise: 0, hours: 0, profitPaise: 100000, marginPct: 100, costMissing: true, low: false }] });
    wrap(<Profit />);
    expect((await screen.findAllByText("Cost missing")).length).toBeGreaterThan(0);
    expect(screen.queryByText("100%")).not.toBeInTheDocument();
    expect(screen.getByText("60%")).toBeInTheDocument();
  });
});
