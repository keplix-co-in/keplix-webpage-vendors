import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
const perms = vi.hoisted(() => ({ list: [] as string[] }));
vi.mock("@/hooks/useMe", () => ({
  useCan: () => (p: string | string[]) => (Array.isArray(p) ? p : [p]).some((x) => perms.list.includes(x)),
  useIsOwner: () => false,
  useMe: () => ({ isLoading: false, data: { user: { name: "Asha" }, role: { key: "x", name: "Role" }, permissions: perms.list } }),
}));
const t = vi.hoisted(() => ({ garage: vi.fn(), patch: vi.fn() }));
vi.mock("@/lib/team", async (orig) => { const o = await orig<typeof import("@/lib/team")>(); return { ...o, teamApi: { ...o.teamApi, garage: t.garage, patchGarage: t.patch } }; });
const s = vi.hoisted(() => ({ section: vi.fn() }));
vi.mock("@/lib/team2", async (orig) => { const o = await orig<typeof import("@/lib/team2")>(); return { ...o, team2: { ...o.team2, section: s.section } }; });

import GarageSettings from "@/app/app/settings/garage/page";
import { MoneySplit } from "@/components/jobflow/MoneySplit";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const profile = { id: "g1", name: "Test Motors", phone: "9876543210", city: "Pune", address: "Plot 1", gstType: "regular", gstin: "27ABCDE1234F1Z5", upiId: "tm@okicici", upiName: "Test Motors", bankAccountNo: "•••• •••• 9012", bankName: "HDFC", invoicePrefix: "INV/", nextBillNumber: 5, lastBill: null, vehicleType: "both" };
beforeEach(() => {
  t.garage.mockResolvedValue(profile);
  s.section.mockImplementation(async (name: string) => (name === "payment" ? { section: name, canEdit: false, values: { modes: { upi: true, cash: true, card: false, udhaar: true } } } : { section: name, canEdit: false, values: { list: [{ id: "main", name: "Test Motors", phone: "", address: "", manager: "", gstin: "", prefix: "", nextBill: 1, jobPrefix: "J-", stockLocation: "Shelf", lowStockTo: "owner", allowMove: false, active: true, main: true }] } }));
});

describe("Garage profile by role", () => {
  it("owner can edit every block: details, tax, UPI and bank, ways of paying, branches", async () => {
    perms.list = ["garage.view", "garage.edit", "garage.payments"];
    wrap(<GarageSettings />);
    expect(await screen.findByLabelText("Garage name")).not.toBeDisabled();
    expect(screen.getByLabelText("UPI ID")).not.toBeDisabled();
    expect(screen.getByLabelText("Account number")).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "Add a branch" })).toBeInTheDocument();
    expect(screen.getByText("Ways of paying you accept")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();
  });
  it("manager or accountant (garage.view only) sees everything read-only and the bank number masked", async () => {
    perms.list = ["garage.view"];
    wrap(<GarageSettings />);
    expect(await screen.findByLabelText("Garage name")).toBeDisabled();
    expect(screen.getByLabelText("UPI ID")).toBeDisabled();
    expect(screen.getByDisplayValue("•••• •••• 9012")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add a branch" })).toBeNull();
    expect(screen.queryByText(/Still needed before you bill/)).toBeNull();
  });
  it("a role with garage.edit but not garage.payments can change details but not UPI or bank", async () => {
    perms.list = ["garage.view", "garage.edit"];
    wrap(<GarageSettings />);
    expect(await screen.findByLabelText("Garage name")).not.toBeDisabled();
    expect(screen.getByLabelText("UPI ID")).toBeDisabled();
  });
  it("a role without garage.view gets the no-access screen", async () => {
    perms.list = ["jobs.view_own"];
    wrap(<GarageSettings />);
    expect(await screen.findByText(/don.t have access|no access|Ask the owner/i)).toBeInTheDocument();
  });
  it("tells the owner what is still missing before the first bill", async () => {
    perms.list = ["garage.view", "garage.edit", "garage.payments"];
    t.garage.mockResolvedValue({ ...profile, address: null, gstin: null, upiId: null });
    wrap(<GarageSettings />);
    expect(await screen.findByText(/Still needed before you bill customers: your address, your GSTIN, a UPI ID/)).toBeInTheDocument();
  });
});

describe("Ways of paying", () => {
  it("a way switched off in the garage profile is not offered when taking payment", () => {
    render(<MoneySplit text={{ cash: "", upi: "", card: "", udhaar: "" }} onChange={() => undefined} total={1000_00} dueDate="" onDue={() => undefined} modes={{ upi: true, cash: true, card: false, udhaar: true }} />);
    expect(screen.getByLabelText("Cash (₹)")).toBeInTheDocument();
    expect(screen.queryByLabelText("Card (₹)")).toBeNull();
  });
});

describe("Garage profile: bills, reviews, staff rules", () => {
  it("owner sees HSN/SAC, bill terms, review link, discount limit and the show-bank switch", async () => {
    perms.list = ["garage.view", "garage.edit", "garage.payments", "staff.manage"];
    wrap(<GarageSettings />);
    expect(await screen.findByLabelText(/Bill terms/)).not.toBeDisabled();
    expect(screen.getByLabelText(/Parts, default HSN/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Google review link/)).not.toBeDisabled();
    expect(screen.getByLabelText(/Highest discount staff can give/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show bank details on bills: off" })).not.toBeDisabled();
  });
  it("a manager sees the review link and terms read-only and never the staff rules", async () => {
    perms.list = ["garage.view"];
    wrap(<GarageSettings />);
    expect(await screen.findByLabelText(/Bill terms/)).toBeDisabled();
    expect(screen.getByLabelText(/Google review link/)).toBeDisabled();
    expect(screen.queryByLabelText(/Highest discount staff can give/)).toBeNull();
    expect(screen.getByRole("button", { name: "Show bank details on bills: off" })).toBeDisabled();
  });
});

describe("Garage letterhead on printouts", () => {
  it("shows name, address, phone and GSTIN for a registered garage, and no GSTIN otherwise", async () => {
    const { GarageHead } = await import("@/components/print/GarageHead");
    const { rerender } = render(<GarageHead g={{ id: "g", name: "Test Motors", city: "Pune", address: "Plot 1", phone: "9876543210", gstType: "regular", gstin: "27ABCDE1234F1Z5" }} title="Statement of account" />);
    expect(screen.getByText("Test Motors")).toBeInTheDocument();
    expect(screen.getByText("Plot 1, Pune")).toBeInTheDocument();
    expect(screen.getByText(/Phone 9876543210 · GSTIN 27ABCDE1234F1Z5/)).toBeInTheDocument();
    rerender(<GarageHead g={{ id: "g", name: "Test Motors", phone: "9876543210", gstType: "unregistered", gstin: "27ABCDE1234F1Z5" }} />);
    expect(screen.queryByText(/GSTIN/)).toBeNull();
  });
});
