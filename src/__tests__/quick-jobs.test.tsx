import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
vi.mock("@/hooks/useMe", () => ({ useMe: () => ({ isLoading: false, data: { user: { name: "T" }, role: { key: "owner", name: "Owner" } } }), useCan: () => () => true, useIsOwner: () => true }));
const t = vi.hoisted(() => ({ team: vi.fn(), mechanics: vi.fn() }));
vi.mock("@/lib/team2", async (orig) => { const o = await orig<typeof import("@/lib/team2")>(); return { ...o, team2: { ...o.team2, team: t.team, mechanics: t.mechanics } }; });

import Team from "@/app/app/team/page";
import MechanicReport from "@/app/app/reports/mechanics/page";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);

describe("Quick jobs", () => {
  it("Team page shows the Quick jobs tile and column, not comebacks", async () => {
    t.team.mockResolvedValue({ from: "2026-12-14", to: "2026-12-14", days: ["2026-12-14"], advances: null, rows: [{ membershipId: "m1", name: "Imran", role: "Mechanic", jobs: 5, hours: 8, quick: 2, now: null, attendance: ["present"] }] });
    wrap(<Team />);
    expect((await screen.findAllByText("Quick jobs")).length).toBe(2);
    expect(screen.getByText("2 quick")).toBeInTheDocument();
    expect(screen.queryByText(/Comebacks/)).not.toBeInTheDocument();
  });
  it("Mechanic report shows quick jobs per mechanic and the share", async () => {
    t.mechanics.mockResolvedValue({ month: "2026-12", rows: [{ membershipId: "m1", name: "Imran", jobs: 4, presentHours: 90, billedHours: 40, efficiencyPct: 44, quick: 1, revenuePaise: 100000, avgRating: null }], totals: { jobs: 4, quick: 1, quickPct: 25, avgEfficiencyPct: 44, revenuePaise: 100000 } });
    wrap(<MechanicReport />);
    expect(await screen.findByText("1 quick")).toBeInTheDocument();
    expect(screen.getByText(/Of 4 jobs, 25%/)).toBeInTheDocument();
    expect(screen.queryByText(/Comebacks/)).not.toBeInTheDocument();
  });
});
