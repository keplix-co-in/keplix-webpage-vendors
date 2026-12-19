import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
const st = vi.hoisted(() => ({ perms: [] as string[], owner: false }));
vi.mock("@/hooks/useMe", () => ({
  useCan: () => (p: string | string[]) => st.owner || (Array.isArray(p) ? p : [p]).some((x) => st.perms.includes(x)),
  useIsOwner: () => st.owner,
  useMe: () => ({ isLoading: false, data: { user: { id: "u-me", name: "Meena" }, role: { key: "manager", name: "Manager" }, garage: { name: "Raj Motors", plan: "business" }, permissions: st.perms } }),
}));
const t = vi.hoisted(() => ({ list: vi.fn(), reset: vi.fn(), invite: vi.fn() }));
vi.mock("@/lib/team", async (orig) => { const o = await orig<typeof import("@/lib/team")>(); return { ...o, teamApi: { ...o.teamApi, staffList: t.list } }; });
vi.mock("@/lib/api", async (orig) => { const o = await orig<typeof import("@/lib/api")>(); return { ...o, api: { ...o.api, resetStaffPin: t.reset, inviteStaff: t.invite, roles: vi.fn() } }; });

import StaffPage from "@/app/app/staff/page";

const person = { id: "m2", userId: "u2", name: "Ravi Kumar", phone: "9000001002", email: null, active: true, hasPin: true, role: { id: "r2", key: "mechanic", name: "Mechanic" }, createdAt: "2026-01-01", title: null, joinedOn: null, lastActiveAt: null, invite: null };
const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
beforeEach(() => { t.list.mockResolvedValue([person]); t.reset.mockResolvedValue({ url: "https://x/join/abc", code: "123456", whatsappText: "hi", expiresInHours: 168 }); });

describe("Staff page", () => {
  it("owner: Invite someone goes straight to the full Add-staff form; no quick dialog", async () => {
    st.owner = true; st.perms = [];
    wrap(<StaffPage />);
    const a = screen.getByText("Invite someone").closest("a");
    expect(a?.getAttribute("href")).toBe("/app/staff/new");
    fireEvent.click(screen.getByText("Invite someone"));
    expect(screen.queryByText("Make invite")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    await screen.findByText("Ravi Kumar");
  });
  it("a holder of staff.reset_pin (not owner) sees Reset PIN, and it uses the reset-pin route and shows the link and code", async () => {
    st.owner = false; st.perms = ["staff.view", "staff.reset_pin"];
    wrap(<StaffPage />);
    expect(screen.queryByText("Invite someone")).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "Reset PIN" }));
    await waitFor(() => expect(t.reset).toHaveBeenCalledWith("m2"));
    expect(await screen.findByText(/123 456/)).toBeTruthy();
    expect(t.invite).not.toHaveBeenCalled();
  });
  it("without staff.reset_pin there is no Reset PIN button", async () => {
    st.owner = false; st.perms = ["staff.view"];
    wrap(<StaffPage />);
    await screen.findByText("Ravi Kumar");
    expect(screen.queryByRole("button", { name: "Reset PIN" })).toBeNull();
  });
});
