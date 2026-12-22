import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
const perms = vi.hoisted(() => ({ list: [] as string[], role: "manager" }));
const lookup = vi.hoisted(() => vi.fn());
vi.mock("@/lib/steps", async (orig) => { const m = await orig<typeof import("@/lib/steps")>(); return { ...m, steps: { ...m.steps, lookup } }; });
vi.mock("@/hooks/useMe", () => ({ useCan: () => (p: string | string[]) => (Array.isArray(p) ? p : [p]).some((x) => perms.list.includes(x)), useMe: () => ({ data: { permissions: perms.list, user: { name: "T" }, role: { name: "Manager", key: perms.role }, garage: { name: "Test garage" } } }) }));
const mocks = vi.hoisted(() => ({ customers: vi.fn(), addCustomer: vi.fn(), addVehicle: vi.fn(), serviceNames: vi.fn(), slots: vi.fn(), book: vi.fn(), workload: vi.fn() }));
vi.mock("@/lib/api", async (orig) => {
  const m = await orig<typeof import("@/lib/api")>();
  return { ...m, api: { ...m.api, customers: mocks.customers, addCustomer: mocks.addCustomer, addVehicle: mocks.addVehicle, serviceNames: mocks.serviceNames, workload: mocks.workload } };
});
vi.mock("@/lib/groupE", async (orig) => {
  const m = await orig<typeof import("@/lib/groupE")>();
  return { ...m, apiE: { ...m.apiE, slots: mocks.slots, bookAppointment: mocks.book } };
});

import NewAppointment from "@/app/app/appointments/new/page";
import Workload from "@/app/app/workload/page";
import { startJob } from "@/lib/jobflow";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>{ui}</QueryClientProvider>);
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const manager = ["appointments.view", "appointments.manage", "customers.view", "customers.edit"];

beforeEach(() => {
  vi.clearAllMocks();
  perms.list = manager; perms.role = "manager";
  mocks.customers.mockResolvedValue([]);
  mocks.serviceNames.mockResolvedValue({ fromCatalogue: true, services: [{ id: "s1", name: "Brake job", time: "45 min", online: true }] });
  mocks.slots.mockResolvedValue({ open: true, reason: null, capacity: 4, slots: [{ time: "10:30", free: 3, capacity: 4 }] });
});

async function fillNew() {
  type("Phone number or number plate", "98110 22457");
  await screen.findByText("No customer found.");
  type("Customer name", "Meera");
  type("Number plate", "HR26EB1092");
  fireEvent.click(await screen.findByRole("button", { name: /Brake job/ }));
  fireEvent.click(await screen.findByRole("button", { name: /10:30/ }));
}

describe("one booking form", () => {
  it("adds customer, car and booking with one button, and a retry never makes a second customer", async () => {
    mocks.addCustomer.mockResolvedValue({ id: "c1", name: "Meera", phone: "9811022457" });
    mocks.addVehicle.mockResolvedValue({ id: "v1", plate: "HR26EB1092" });
    mocks.book.mockRejectedValueOnce(new Error("Network down")).mockResolvedValue({ id: "a1", number: 7 });
    wrap(<NewAppointment />);
    await fillNew();
    expect(screen.getByText("3 places free")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Book appointment" }));
    await screen.findByText("Network down");
    fireEvent.click(screen.getByRole("button", { name: "Book appointment" }));
    await screen.findByText(/Booked A-0007 for Meera/);
    expect(mocks.addCustomer).toHaveBeenCalledTimes(1);
    expect(mocks.addVehicle).toHaveBeenCalledTimes(1);
    expect(mocks.book).toHaveBeenLastCalledWith(expect.objectContaining({ customerId: "c1", vehicleId: "v1", serviceNote: "Brake job" }));
  });
  it("tells a role that cannot add customers", async () => {
    perms.list = ["appointments.view", "appointments.manage", "customers.view"];
    wrap(<NewAppointment />);
    type("Phone number or number plate", "98110 22457");
    expect(await screen.findByText(/Your role cannot add new customers/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Customer name")).not.toBeInTheDocument();
  });
  it("picks a found car without retyping", async () => {
    mocks.customers.mockResolvedValue([{ id: "c2", name: "Neha", phone: "9811000000", vehicles: [{ id: "v9", plate: "DL8CAF4421" }] }]);
    mocks.book.mockResolvedValue({ id: "a2", number: 8 });
    wrap(<NewAppointment />);
    type("Phone number or number plate", "DL8CAF4421");
    fireEvent.click(await screen.findByRole("button", { name: "Neha, DL8CAF4421" }));
    type("Or type another service", "Horn fix");
    fireEvent.click(await screen.findByRole("button", { name: /10:30/ }));
    fireEvent.click(screen.getByRole("button", { name: "Book appointment" }));
    await waitFor(() => expect(mocks.book).toHaveBeenCalledWith(expect.objectContaining({ customerId: "c2", vehicleId: "v9", serviceNote: "Horn fix" })));
    expect(mocks.addCustomer).not.toHaveBeenCalled();
  });
});

describe("mechanic booking", () => {
  const mechanic = () => { perms.role = "mechanic"; perms.list = ["appointments.view", "appointments.create", "customers.view", "jobs.create"]; };
  const slot = async () => { type("Or type another service", "Horn fix"); fireEvent.click(await screen.findByRole("button", { name: /10:30/ })); fireEvent.click(screen.getByRole("button", { name: "Book appointment" })); };
  it("adds a new customer inside the booking and never touches the customer list", async () => {
    mechanic();
    lookup.mockResolvedValue({ customer: null, vehicles: [] });
    mocks.book.mockResolvedValue({ id: "a3", number: 9, customer: { id: "c3" } });
    wrap(<NewAppointment />);
    type("Number plate", "HR26EB1092");
    await screen.findByText("No customer found.");
    type("Customer name", "Meera");
    type("Phone (WhatsApp)", "98110 22457");
    expect(screen.queryByLabelText("Make (optional)")).not.toBeInTheDocument();
    await slot();
    await screen.findByText(/Booked A-0009 for Meera/);
    expect(mocks.book).toHaveBeenCalledWith(expect.objectContaining({ customer: { name: "Meera", phone: "9811022457" }, plate: "HR26EB1092" }));
    expect(mocks.customers).not.toHaveBeenCalled();
    expect(mocks.addCustomer).not.toHaveBeenCalled();
    expect(mocks.addVehicle).not.toHaveBeenCalled();
  });
  it("finds a saved car by its number plate", async () => {
    mechanic();
    lookup.mockResolvedValue({ customer: { id: "c2", name: "Neha", phone: "98XXXXXX00" }, vehicles: [{ id: "v9", plate: "DL8CAF4421" }] });
    mocks.book.mockResolvedValue({ id: "a2", number: 8 });
    wrap(<NewAppointment />);
    type("Number plate", "DL8CAF4421");
    fireEvent.click(await screen.findByRole("button", { name: "Neha, DL8CAF4421" }));
    await slot();
    await waitFor(() => expect(mocks.book).toHaveBeenCalledWith(expect.objectContaining({ customerId: "c2", vehicleId: "v9" })));
    expect(mocks.customers).not.toHaveBeenCalled();
  });
});

describe("booking to job", () => {
  it("carries customer, car, service and the booking id", () => {
    const url = new URL(startJob({ id: "a1", serviceNote: "Brake job", customerId: "c1", vehicleId: "v1" }), "http://x");
    expect(url.pathname).toBe("/app/jobs/new");
    expect(Object.fromEntries(url.searchParams)).toEqual({ appointmentId: "a1", complaint: "Brake job", customerId: "c1", vehicleId: "v1" });
  });
});

describe("workload without bays", () => {
  it("lists each mechanic's cars and the ones not given yet", async () => {
    perms.list = ["jobs.view_all", "jobs.assign"];
    const job = { id: "j1", number: 1, status: "approved", complaint: "Brakes", plate: "HR26EB1092", make: "Hyundai", model: "Creta", assignedToId: "m1", hours: 2, done: false };
    mocks.workload.mockResolvedValue({ date: "2026-12-14", dayHours: 9, mechanics: [{ id: "m1", name: "Imran", bookedHours: 2, doneHours: 0, openHours: 2, freeHours: 7, jobs: [job] }], unassigned: [{ ...job, id: "j2", number: 2, complaint: "AC", assignedToId: null }] });
    wrap(<Workload />);
    expect(await screen.findByRole("region", { name: "Imran" })).toHaveTextContent("Brakes");
    expect(screen.getByRole("region", { name: "Not given to a mechanic" })).toHaveTextContent("AC");
    expect(screen.queryByText(/bay|yard/i)).not.toBeInTheDocument();
  });
});
