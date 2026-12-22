import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Lookup, type LookupState } from "@/components/jobflow/Lookup";
import { api } from "@/lib/api";
import { steps } from "@/lib/steps";

const push = vi.fn();
const who = vi.hoisted(() => ({ role: "manager", perms: ["bills.create"] }));
vi.mock("@/hooks/useMe", () => ({ useCan: () => (p: string) => who.perms.includes(p), useMe: () => ({ data: { role: { key: who.role } } }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("next/link", () => ({ default: ({ children, href, ...rest }: { children: React.ReactNode; href: string }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("@/lib/steps", async (orig) => ({ ...(await orig<typeof import("@/lib/steps")>()), steps: { lookup: vi.fn() } }));
vi.mock("@/lib/api", async (orig) => {
  const m = await orig<typeof import("@/lib/api")>();
  return { ...m, api: { ...m.api, arriveAppointment: vi.fn(), moveVehicle: vi.fn() } };
});

const wrap = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const owner = { id: "c1", name: "Neha Gupta", phone: "98110 22457" };
const car = { id: "v1", plate: "HR26EB1092", make: "Hyundai", model: "Creta", fuel: "diesel", openJob: null as unknown, lastKm: 41000, dueServices: [] as unknown[], declinedLast: [] as string[] };
const actions = { onAddText: vi.fn(), onStart: vi.fn(), phoneCheck: true };
const type = (v = "HR 26 EB 1092") => fireEvent.change(screen.getByLabelText("Number plate or phone number"), { target: { value: v } });

beforeEach(() => { vi.clearAllMocks(); who.role = "manager"; who.perms = ["bills.create"]; });

describe("found car: mechanic", () => {
  it("can start a job but gets no quick job or customer history link", async () => {
    who.role = "mechanic"; who.perms = ["jobs.create"];
    vi.mocked(steps.lookup).mockResolvedValue({ customer: owner, vehicles: [car] });
    wrap(<Lookup onChange={() => undefined} actions={actions} />);
    type();
    expect(await screen.findByRole("button", { name: "Start new job for this car" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Quick job" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "View history" })).not.toBeInTheDocument();
  });
});

describe("found car: open job", () => {
  it("shows the job and offers open, add work and a separate job; blocks a new job until a choice is made", async () => {
    vi.mocked(steps.lookup).mockResolvedValue({ customer: owner, vehicles: [{ ...car, openJob: { id: "j9", number: 12, status: "in_progress", mechanic: "Ravi" } }] });
    const onChange = vi.fn();
    wrap(<Lookup onChange={onChange} actions={actions} />);
    type();
    expect(await screen.findByText("This car already has an open job: #12")).toBeInTheDocument();
    expect(screen.getByText(/Work in progress · with Ravi/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open that job" })).toHaveAttribute("href", "/app/jobs/j9");
    expect(screen.getByRole("link", { name: "Add work to that job" })).toHaveAttribute("href", "/app/jobs/j9#work-h");
    expect(screen.queryByRole("button", { name: "Start new job for this car" })).not.toBeInTheDocument();
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ blocked: true, separate: false })));
    fireEvent.click(screen.getByRole("button", { name: "Start a separate job" }));
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ blocked: false, separate: true })));
    expect(screen.getByRole("button", { name: "Start new job for this car" })).toBeInTheDocument();
  });
});

describe("found car: booking today", () => {
  it("checks the booking in and opens the new job", async () => {
    vi.mocked(steps.lookup).mockResolvedValue({ customer: owner, vehicles: [car], appointmentToday: { id: "a1", serviceNote: "Full service", startsAt: "2026-12-14T05:30:00.000Z", vehicleId: "v1", canCheckIn: true } });
    vi.mocked(api.arriveAppointment).mockResolvedValue({ id: "j77" } as never);
    wrap(<Lookup onChange={() => undefined} actions={actions} />);
    type();
    expect(await screen.findByText(/Booked for today at .*Full service/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Check in this booking" }));
    await waitFor(() => expect(api.arriveAppointment).toHaveBeenCalledWith("a1", { vehicleId: "v1" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/app/jobs/j77"));
  });
  it("a role that cannot check in only sees a note", async () => {
    vi.mocked(steps.lookup).mockResolvedValue({ customer: owner, vehicles: [car], appointmentToday: { id: "a1", serviceNote: "Service", startsAt: "2026-12-14T05:30:00.000Z", canCheckIn: false } });
    wrap(<Lookup onChange={() => undefined} actions={actions} />);
    type();
    expect(await screen.findByText(/Ask the owner or manager to check this booking in/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Check in this booking" })).not.toBeInTheDocument();
  });
});

describe("found car: no open job", () => {
  it("big start button, quick job, last km, services due and declined work with one-tap Add", async () => {
    vi.mocked(steps.lookup).mockResolvedValue({ customer: owner, vehicles: [{ ...car, dueServices: [{ name: "Periodic service", dueText: "Due in 5 days" }], declinedLast: ["Brake pads"] }] });
    const onStart = vi.fn(); const onAddText = vi.fn();
    wrap(<Lookup onChange={() => undefined} actions={{ ...actions, onStart, onAddText }} />);
    type();
    fireEvent.click(await screen.findByRole("button", { name: "Start new job for this car" }));
    expect(onStart).toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Quick job" })).toHaveAttribute("href", "/app/jobs/quick?q=HR26EB1092");
    expect(screen.getByText("Last km: 41,000")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Add: Periodic service/ }));
    expect(onAddText).toHaveBeenCalledWith("Periodic service");
    fireEvent.click(screen.getByRole("button", { name: /Add: Brake pads/ }));
    expect(onAddText).toHaveBeenCalledWith("Brake pads");
    expect(screen.getByText("Customer said no to this last time")).toBeInTheDocument();
  });
});

describe("found car: unpaid balance", () => {
  it("shows the amount as a warning that does not block", async () => {
    vi.mocked(steps.lookup).mockResolvedValue({ customer: owner, vehicles: [car], udhaar: { amountPaise: 450000, bills: 2 } });
    const onChange = vi.fn();
    wrap(<Lookup onChange={onChange} actions={actions} />);
    type();
    expect(await screen.findByText("Unpaid balance: ₹4,500 on 2 bills")).toBeInTheDocument();
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ blocked: false })));
    expect(screen.getByRole("button", { name: "Start new job for this car" })).toBeEnabled();
  });
  it("shows nothing when the server sends no balance (role without money access)", async () => {
    vi.mocked(steps.lookup).mockResolvedValue({ customer: owner, vehicles: [car] });
    wrap(<Lookup onChange={() => undefined} actions={actions} />);
    type();
    await screen.findByText("Existing customer");
    expect(screen.queryByText(/Unpaid balance/)).not.toBeInTheDocument();
  });
});

describe("found car: plate saved under a different customer", () => {
  const mismatch = (canMove: boolean, typedCustomer: { id: string; name: string } | null) => ({ customer: owner, vehicles: [car], ownerMismatch: { vehicleId: "v1", owner: { id: "c1", name: "Neha Gupta" }, typedCustomer, canMove } });
  const typeBoth = async () => { type(); fireEvent.change(await screen.findByLabelText(/Customer phone, if the car came/), { target: { value: "98110 99999" } }); };

  it("asks same owner or sold; Same owner continues and unblocks", async () => {
    vi.mocked(steps.lookup).mockImplementation(async (_q: string, phone?: string) => (phone ? mismatch(true, { id: "c2", name: "Meera" }) : { customer: owner, vehicles: [car] }));
    const onChange = vi.fn();
    wrap(<Lookup onChange={onChange} actions={actions} />);
    await typeBoth();
    expect(await screen.findByText("Same owner, or was the car sold?")).toBeInTheDocument();
    expect(steps.lookup).toHaveBeenCalledWith("HR26EB1092", "9811099999");
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ blocked: true })));
    fireEvent.click(screen.getByRole("button", { name: "Same owner" }));
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ blocked: false })));
    expect(screen.queryByText("Same owner, or was the car sold?")).not.toBeInTheDocument();
  });
  it("Move car to new owner calls the server with the existing customer", async () => {
    vi.mocked(steps.lookup).mockImplementation(async (_q: string, phone?: string) => (phone ? mismatch(true, { id: "c2", name: "Meera" }) : { customer: owner, vehicles: [car] }));
    vi.mocked(api.moveVehicle).mockResolvedValue({ to: { id: "c2", name: "Meera" } });
    wrap(<Lookup onChange={() => undefined} actions={actions} />);
    await typeBoth();
    fireEvent.click(await screen.findByRole("button", { name: /Move car to new owner \(Meera\)/ }));
    await waitFor(() => expect(api.moveVehicle).toHaveBeenCalledWith("v1", { customerId: "c2" }));
  });
  it("a new person needs a name; the typed phone goes to the server", async () => {
    vi.mocked(steps.lookup).mockImplementation(async (_q: string, phone?: string) => (phone ? mismatch(true, null) : { customer: owner, vehicles: [car] }));
    vi.mocked(api.moveVehicle).mockResolvedValue({ to: { id: "c3", name: "Kiran" } });
    wrap(<Lookup onChange={() => undefined} actions={actions} />);
    await typeBoth();
    const btn = await screen.findByRole("button", { name: /Move car to new owner/ });
    expect(btn).toBeDisabled();
    fireEvent.change(screen.getByLabelText("New owner name"), { target: { value: "Kiran" } });
    fireEvent.click(btn);
    await waitFor(() => expect(api.moveVehicle).toHaveBeenCalledWith("v1", { customer: { name: "Kiran", phone: "9811099999", type: "person" } }));
  });
  it("a role that may not move cars only gets Same owner and a note", async () => {
    vi.mocked(steps.lookup).mockImplementation(async (_q: string, phone?: string) => (phone ? mismatch(false, null) : { customer: owner, vehicles: [car] }));
    wrap(<Lookup onChange={() => undefined} actions={actions} />);
    await typeBoth();
    expect(await screen.findByText(/Only the owner or manager can move a car/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Move car to new owner/ })).not.toBeInTheDocument();
  });
});

describe("found customer: add a new car stays", () => {
  it("phone with cars still offers + Add a new car", async () => {
    vi.mocked(steps.lookup).mockResolvedValue({ customer: owner, vehicles: [car, { ...car, id: "v2", plate: "DL8CAF4421" }] });
    wrap(<Lookup onChange={() => undefined} actions={actions} />);
    type("98110 22457");
    expect(await screen.findByRole("button", { name: /Add a new car/ })).toBeInTheDocument();
  });
});

describe("lookup without actions (quick job page) is unchanged", () => {
  it("renders none of the new boxes", async () => {
    vi.mocked(steps.lookup).mockResolvedValue({ customer: owner, vehicles: [{ ...car, openJob: { id: "j9", number: 12, status: "received" } }], udhaar: { amountPaise: 100, bills: 1 } });
    wrap(<Lookup onChange={() => undefined} />);
    type();
    await screen.findByText("Existing customer");
    expect(screen.queryByText(/already has an open job/)).not.toBeInTheDocument();
  });
});
