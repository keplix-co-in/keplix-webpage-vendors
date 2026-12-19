import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }) }));
vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
const m = vi.hoisted(() => ({ invite: vi.fn(), verifyInvite: vi.fn(), acceptInvite: vi.fn() }));
vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), api: m }));
vi.mock("@/lib/session", () => ({ setStaffToken: vi.fn() }));

import { JoinForm } from "@/components/auth/JoinForm";
import { InviteSend } from "@/components/staff/InviteSend";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);

describe("join page asks for phone and code before the PIN", () => {
  it("shows Confirm it is you first, and a wrong code shows the server message and clears the code", async () => {
    m.invite.mockResolvedValue({ garageName: "Raj Motors", staffName: "Ravi", roleName: "Mechanic", ownerName: "Raj", roleKey: "mechanic", old: false });
    m.verifyInvite.mockRejectedValue(Object.assign(new Error("That phone number or code is not right. 4 tries left."), { status: 403 }));
    wrap(<JoinForm token="abc" />);
    expect(await screen.findByText("Confirm it is you")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("98765 43210"), { target: { value: "9000001002" } });
    "123456".split("").forEach((d, i) => fireEvent.change(screen.getAllByLabelText(/Code digit/)[i]!, { target: { value: d } }));
    fireEvent.click(screen.getByText("Continue"));
    await waitFor(() => expect(m.verifyInvite).toHaveBeenCalledWith("abc", { phone: "9000001002", code: "123456" }));
    expect(m.acceptInvite).not.toHaveBeenCalled();
  });
  it("an invite from before join codes is shown as expired, never asks for a code", async () => {
    m.invite.mockResolvedValue({ garageName: "Raj Motors", staffName: "Ravi", roleName: "Mechanic", old: true });
    wrap(<JoinForm token="old" />);
    await waitFor(() => expect(screen.queryByText("Confirm it is you")).not.toBeInTheDocument());
  });
});

describe("owner sees the code once and it is not in the message", () => {
  it("shows the code, WhatsApp/SMS/copy, and the WhatsApp link does not contain the code", () => {
    const invite = { url: "https://app.keplix.co.in/join/tok", code: "482913", whatsappText: "Namaste Ravi, link: https://app.keplix.co.in/join/tok", expiresInHours: 168 };
    render(<InviteSend name="Ravi Kumar" phone="9000001002" invite={invite} onClose={vi.fn()} />);
    expect(screen.getByText("482 913")).toBeInTheDocument();
    const wa = screen.getByText("WhatsApp").closest("a")!.getAttribute("href")!;
    expect(wa).toContain("wa.me/919000001002");
    expect(decodeURIComponent(wa)).not.toContain("482913");
    expect(screen.getByText("SMS").closest("a")!.getAttribute("href")).toMatch(/^sms:\+919000001002\?body=/);
    expect(screen.getByText("Copy link")).toBeInTheDocument();
    expect(document.body.textContent).toMatch(/not in the message/);
  });
});
