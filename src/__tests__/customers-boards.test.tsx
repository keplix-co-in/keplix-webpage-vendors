import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
const perms = vi.hoisted(() => ({ list: [] as string[] }));
vi.mock("@/hooks/useMe", () => ({ useCan: () => (p: string | string[]) => (Array.isArray(p) ? p : [p]).some((x) => perms.list.includes(x)), useIsOwner: () => false, useMe: () => ({ data: { permissions: perms.list, user: { name: "Test" }, role: { name: "Role" }, garage: { name: "Test Motors" } } }) }));
const m = vi.hoisted(() => ({ customerList: vi.fn(), customerFull: vi.fn(), segments: vi.fn(), previewSegment: vi.fn(), reminders: vi.fn(), complaints: vi.fn(), duplicates: vi.fn(), compare: vi.fn(), rules: vi.fn() }));
vi.mock("@/lib/groupE", async (orig) => { const o = await orig<typeof import("@/lib/groupE")>(); return { ...o, apiE: { ...o.apiE, customerList: m.customerList, customerFull: m.customerFull }, apiC: { ...o.apiC, segments: m.segments, previewSegment: m.previewSegment, reminders: m.reminders, complaints: m.complaints, duplicates: m.duplicates, compare: m.compare, rules: m.rules } }; });

import NewVehicle from "@/app/app/vehicles/new/page";
import NewCustomer from "@/app/app/customers/new/page";
import Groups from "@/app/app/customers/groups/page";
import Reminders from "@/app/app/reminders/page";
import Complaints from "@/app/app/complaints/page";
import Duplicates from "@/app/app/customers/duplicates/page";
import Import from "@/app/app/customers/import/page";
import CustomerPage from "@/app/app/customers/[id]/page";
import { Suspense } from "react";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const manager = ["customers.view", "customers.edit", "customers.phone", "appointments.manage", "jobs.create"];

describe("Add vehicle", () => {
  it("asks who owns the vehicle and keeps Save off until an owner is picked", async () => {
    perms.list = manager; m.customerList.mockResolvedValue({ customers: [{ id: "c1", name: "Yadav Travels", phone: "9896540031", type: "company", vehicles: [{ id: "v1" }] }], total: 1, counts: { all: 1, recent: 0, company: 1 } });
    wrap(<NewVehicle />);
    fireEvent.change(screen.getByLabelText(/Plate number/), { target: { value: "HR 26 EB 1092" } });
    expect(screen.getByRole("button", { name: "Save vehicle" })).toBeDisabled();
    fireEvent.click(await screen.findByRole("button", { name: /Yadav Travels/ }));
    expect(screen.getByRole("button", { name: "Save vehicle" })).toBeEnabled();
    expect(screen.getByText("Who owns this vehicle")).toBeInTheDocument();
  });
  it("has variant, year, gearbox, VIN and engine number; a short VIN shows an error", () => {
    perms.list = manager; wrap(<NewVehicle />);
    for (const l of [/Variant/, /Year/, /VIN or chassis/, /Engine number/]) expect(screen.getByLabelText(l)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Automatic" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/VIN or chassis/), { target: { value: "abc" } });
    expect(screen.getByText(/17 letters and numbers/)).toBeInTheDocument();
  });
  it("a mechanic cannot add a vehicle", () => {
    perms.list = ["customers.view"]; wrap(<NewVehicle />);
    expect(screen.queryByText("Who owns this vehicle")).not.toBeInTheDocument();
  });
});

describe("Add customer", () => {
  it("has street, city, state and pincode; a short pincode keeps Save off", () => {
    perms.list = manager; wrap(<NewCustomer />);
    for (const l of [/Street and area/, /City/, /State/, /Pincode/]) expect(screen.getByLabelText(l)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Mobile number/), { target: { value: "9876543210" } });
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "Asha Rao" } });
    expect(screen.getByRole("button", { name: "Save customer" })).toBeEnabled();
    fireEvent.change(screen.getByLabelText(/Pincode/), { target: { value: "122" } });
    expect(screen.getByRole("button", { name: "Save customer" })).toBeDisabled();
  });
  it("offers Save and open a job card and the full vehicle form", () => {
    perms.list = manager; wrap(<NewCustomer />);
    expect(screen.getByRole("button", { name: "Save and open a job card" })).toBeInTheDocument();
    expect(screen.getByText("Open full vehicle form")).toBeInTheDocument();
    expect(screen.getByText("Who can do this")).toBeInTheDocument();
  });
});

describe("Customer groups", () => {
  const data = (canEdit: boolean) => ({ canEdit, fields: [{ key: "type_is" }, { key: "has_udhaar" }, { key: "last_visit_days" }], groups: [{ key: "company", name: "Company customers", rule: "Type is Company", count: 24, builtin: true }] });
  it("shows built-in groups and, for the Owner, the form to make one", async () => {
    perms.list = manager; m.segments.mockResolvedValue(data(true)); m.previewSegment.mockResolvedValue({ count: 3 });
    wrap(<Groups />);
    expect(await screen.findByText("Company customers")).toBeInTheDocument();
    expect(screen.getByText("Built in · Open the list")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Type"), { target: { value: "company" } });
    expect(await screen.findByText("3")).toBeInTheDocument();
  });
  it("a Manager only views", async () => {
    perms.list = manager; m.segments.mockResolvedValue(data(false));
    wrap(<Groups />);
    expect(await screen.findByText("View only")).toBeInTheDocument();
    expect(screen.queryByText("Make a new group")).not.toBeInTheDocument();
  });
});

describe("Service reminders", () => {
  it("has the three lists, and sending opens a message preview", async () => {
    perms.list = manager;
    const row = { vehicleId: "v1", customerId: "c1", name: "Ramesh Yadav", phone: "98965 40031", plate: "HR55AL6612", car: "Ertiga", svc: "Periodic service", rule: "Every 10,000 km", over: false, week: true, dueText: "Due in 3 days", optedOut: false, sentToday: false };
    m.reminders.mockResolvedValue({ rows: [row], tiles: { overdue: 0, week: 1, notReminded: 1, booked: 0 }, results: { sent: 4, people: 4, booked: 1 }, rules: { daysBefore: 7 }, canEdit: false });
    m.rules.mockResolvedValue({ rules: [], canEdit: false, serviceMonths: 6, serviceKm: 5000, daysBefore: 7, repeatDays: 7 });
    wrap(<Reminders />);
    expect(await screen.findByText("Ramesh Yadav")).toBeInTheDocument();
    for (const t of ["Due this week", "Overdue", "Sent"]) expect(screen.getAllByRole("tab").map((x) => x.textContent)).toEqual(expect.arrayContaining([expect.stringContaining(t)]));
    expect(screen.getByText("Came in after a reminder")).toBeInTheDocument();
    expect(screen.getByText("Message preview")).toBeInTheDocument();
  });
});

describe("Complaints", () => {
  it("lists by status, and picking one shows status buttons and who to give it to", async () => {
    perms.list = manager;
    m.complaints.mockResolvedValue({ workTypes: ["AC", "Other"], staff: [{ id: "s1", name: "Imran" }], jobs: [], rows: [{ id: "k1", no: "CMP-001", customerId: "c1", customer: "Farhan Ali", phone: "99990 31876", text: "AC cooling is weak again.", workType: "AC", status: "Open", ownerId: "", owner: "", jobLabel: "J-399", createdAt: "2026-12-08T10:00:00Z" }] });
    wrap(<Complaints />);
    fireEvent.click(await screen.findByRole("row", { name: /Farhan Ali/ }));
    expect(screen.getByRole("button", { name: "In progress" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Imran" })).toBeInTheDocument();
    expect(screen.getByLabelText("Follow-up message")).toBeInTheDocument();
  });
});

describe("Duplicate customers", () => {
  it("shows the company fields when one record is a company", async () => {
    perms.list = [...manager, "roles.manage"];
    m.duplicates.mockResolvedValue({ groups: [{ a: "a", b: "b", title: "Ramesh / Yadav Travels", why: "Same phone" }] });
    const one = (id: string, co: string) => ({ id, name: "Ramesh", phone: "98965 40031", language: "", area: "", notes: "", companyName: co, gstin: co ? "06AAHFY4410K1ZP" : "", contactName: "", contactPhone: "", savedAt: "2026-03-14T00:00:00Z", vehicles: [], jobs: 1 });
    m.compare.mockResolvedValue({ a: one("a", ""), b: one("b", "Yadav Travels") });
    wrap(<Duplicates />);
    fireEvent.click(await screen.findByRole("button", { name: /Ramesh \/ Yadav Travels/ }));
    expect(await screen.findByText("Company name")).toBeInTheDocument();
    expect(screen.getByText("GSTIN")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Merge into one customer" })).toBeInTheDocument();
  });
});

describe("Import customers", () => {
  it("is for the Owner only", () => {
    perms.list = manager; wrap(<Import />);
    expect(screen.queryByText("Where is your list")).not.toBeInTheDocument();
    perms.list = [...manager, "roles.manage"]; wrap(<Import />);
    return waitFor(() => expect(screen.getByText("Where is your list")).toBeInTheDocument());
  });
});

describe("Customer page", () => {
  const ready = Object.assign(Promise.resolve({ id: "c1" }), { status: "fulfilled", value: { id: "c1" } });
  it("shows the company, its vehicles table and the history tabs", async () => {
    perms.list = [...manager, "money.view", "bills.view"];
    m.customerFull.mockResolvedValue({ id: "c1", name: "Ramesh Yadav", phone: "98965 40031", since: "2024-03-01", type: "company", companyName: "Yadav Travels", gstin: "06AAHFY4410K1ZP", udhaarPaise: 840000, whatsappOk: true, vehicles: [{ id: "v1", plate: "HR55AL6612", make: "Maruti", model: "Ertiga" }], jobs: [{ id: "j1", number: 4, status: "delivered", complaint: "Brake pads", vehicleId: "v1", createdAt: "2026-12-04T10:00:00Z" }], bills: [], complaints: [] });
    m.reminders.mockResolvedValue({ rows: [], tiles: {}, results: {} });
    wrap(<Suspense fallback="wait"><CustomerPage params={ready} /></Suspense>);
    expect(await screen.findByRole("heading", { name: "Yadav Travels" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Company", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Vehicles" })).toBeInTheDocument();
    for (const t of ["Jobs", "Bills & Udhaar", "Complaints", "Reminders"]) expect(screen.getByRole("tab", { name: t })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save details" })).toBeDisabled();
  });
  it("shows the saved address, and hides the address fields without customers.phone", async () => {
    m.customerFull.mockResolvedValue({ id: "c1", name: "Asha", phone: "98965 40031", since: "2024-03-01", street: "12 MG Road", city: "Gurugram", state: "Haryana", pincode: "122001", whatsappOk: true, vehicles: [], jobs: [], bills: [], complaints: [] });
    m.reminders.mockResolvedValue({ rows: [], tiles: {}, results: {} });
    perms.list = manager; const a = wrap(<Suspense fallback="wait"><CustomerPage params={ready} /></Suspense>);
    expect(await screen.findByDisplayValue("12 MG Road")).toBeInTheDocument();
    expect(screen.getByDisplayValue("122001")).toBeInTheDocument();
    a.unmount();
    perms.list = ["customers.view"]; wrap(<Suspense fallback="wait"><CustomerPage params={ready} /></Suspense>);
    await screen.findByRole("heading", { name: "Asha" });
    expect(screen.queryByLabelText("Pincode")).not.toBeInTheDocument();
  });
});
