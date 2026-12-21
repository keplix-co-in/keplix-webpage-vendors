import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href, ...p }: { children: ReactNode; href: string }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
vi.mock("@/hooks/useMe", () => ({ useMe: () => ({ isLoading: false, data: { user: { name: "Test" }, garage: { name: "Sharma Auto" }, role: { key: "owner", name: "Owner" } } }), useCan: () => () => true, useIsOwner: () => true }));
const t = vi.hoisted(() => ({ today: vi.fn(), updateLine: vi.fn(), deleteLine: vi.fn(), approve: vi.fn(), part: vi.fn() }));
vi.mock("@/lib/api", async (orig) => { const o = await orig<typeof import("@/lib/api")>(); return { ...o, api: { ...o.api, todaySummary: t.today, updateLine: t.updateLine, deleteLine: t.deleteLine, part: t.part } }; });
vi.mock("@/lib/steps", async (orig) => { const o = await orig<typeof import("@/lib/steps")>(); return { ...o, steps: { ...o.steps, approveByCall: t.approve } }; });

import Today from "@/app/app/today/page";
import { PartAsks } from "@/components/jobflow/PartAsks";
import { WorkDoneActions } from "@/components/jobflow/Actions";
import { PartPage } from "@/components/stock/PartPage";
import { isPartAsk, workDoneBlocked } from "@/lib/jobflow";
import { canTakeJobs } from "@/lib/staff";
import { validMobile } from "@/lib/phone";
import type { Staff } from "@/lib/api";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const card = (over: object) => ({ id: "j1", number: 1, status: "ready", complaint: "Brake", createdAt: new Date().toISOString(), plate: "HR26AB1234", make: "Maruti", model: "Swift", customerName: "Neha", customerPhone: "9811022457", assignedTo: null, deliveredToday: false, tasks: [], partAsk: null, ...over });

beforeEach(() => { vi.clearAllMocks(); });

describe("small rules", () => {
  it("phone numbers: 10 digits starting 6 to 9", () => {
    expect(validMobile("+91 98110 22457")).toBe(true);
    expect(validMobile("98110")).toBe(false);
  });
  it("only mechanics can be picked for a job", () => {
    const s = (key: string, permissions: string[], active = true) => ({ active, role: { key, permissions } }) as unknown as Staff;
    expect(canTakeJobs(s("mechanic", ["jobs.view_own", "jobs.edit"]))).toBe(true);
    expect(canTakeJobs(s("accountant", ["bills.view"]))).toBe(false);
    expect(canTakeJobs(s("manager", ["jobs.view_all"]))).toBe(false);
    expect(canTakeJobs(s("mechanic", ["jobs.view_own"], false))).toBe(false);
  });
  it("work done is blocked only while nothing is approved and work has not started", () => {
    expect(workDoneBlocked("received", [])).toBe(true);
    expect(workDoneBlocked("received", [{ approved: true }])).toBe(false);
    expect(workDoneBlocked("in_progress", [])).toBe(false);
  });
  it("a part request is an unpriced, unapproved part", () => {
    expect(isPartAsk({ kind: "part", unitPaise: 0, approved: false })).toBe(true);
    expect(isPartAsk({ kind: "part", unitPaise: 100, approved: false })).toBe(false);
  });
  it("the work-done button is disabled with the reason", () => {
    render(<WorkDoneActions canBill isMech={false} onWorkDone={() => undefined} blocked="Nothing is approved yet." />);
    expect(screen.getByRole("button", { name: /go to bill/i })).toBeDisabled();
    expect(screen.getByText("Nothing is approved yet.")).toBeInTheDocument();
  });
});

describe("part asked by the mechanic", () => {
  const ask = { id: "l1", kind: "part" as const, name: "Brake fluid", qty: 1, unitPaise: 0, approved: false };
  it("approve prices the line, then records the yes", async () => {
    t.updateLine.mockResolvedValue({}); t.approve.mockResolvedValue({});
    vi.spyOn(window, "confirm").mockReturnValue(true);
    wrap(<PartAsks jobId="j1" asks={[ask]} onDone={() => undefined} />);
    fireEvent.change(screen.getByLabelText("Price for Brake fluid"), { target: { value: "450" } });
    fireEvent.click(screen.getByRole("button", { name: "Approve part" }));
    await waitFor(() => expect(t.approve).toHaveBeenCalledWith("j1", ["l1"]));
    expect(t.updateLine).toHaveBeenCalledWith("j1", "l1", { unitPaise: 45000 });
  });
  it("asks for a price first, and reject removes the line", async () => {
    t.deleteLine.mockResolvedValue(null);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    wrap(<PartAsks jobId="j1" asks={[ask]} onDone={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Approve part" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a price more than 0.");
    expect(t.updateLine).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    await waitFor(() => expect(t.deleteLine).toHaveBeenCalled());
  });
});

describe("Today", () => {
  it("messages each ready customer and links the estimate with its total; delivered cars leave the board", async () => {
    t.today.mockResolvedValue({ date: "2026-12-21", jobs: [
      card({}),
      card({ id: "j2", number: 2, status: "estimate_sent", customerName: "Ravi", estimateToken: "tok1", estimateTotalPaise: 59000 }),
      card({ id: "j3", number: 3, status: "delivered", complaint: "Puncture gone", billed: true }),
    ] });
    wrap(<Today />);
    await screen.findAllByText("Send WhatsApp");
    const links = screen.getAllByRole("link").map((a) => decodeURIComponent(a.getAttribute("href") ?? ""));
    expect(links.some((h) => h.startsWith("https://wa.me/919811022457") && h.includes("Neha") && h.includes("is ready at Sharma Auto"))).toBe(true);
    expect(links.some((h) => h.includes("₹590") && h.includes("/e/tok1"))).toBe(true);
    expect(screen.queryByText("Puncture gone")).not.toBeInTheDocument();
  });
});

describe("Part page", () => {
  it("warns on a loss, refuses GST above 40 and cannot take out more than there is", async () => {
    t.part.mockResolvedValue({ part: { id: "p1", name: "Pad", gstRate: 18, buyPaise: 20000, sellPaise: 10000, reorderLevel: 0, onHand: 1 }, movements: [] });
    wrap(<PartPage id="p1" />);
    expect(await screen.findByText(/Sell price is below buy price/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Take one out" }));
    expect(screen.getByRole("button", { name: "Take one out" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("GST %"), { target: { value: "41" } });
    expect(screen.getByRole("button", { name: "Save part" })).toBeDisabled();
  });
});
