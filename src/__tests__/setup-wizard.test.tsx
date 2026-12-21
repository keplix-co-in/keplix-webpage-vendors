import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SetupWizard } from "@/components/auth/SetupWizard";
import { ApiError } from "@/lib/api";
import { setLang } from "@/lib/i18n";
import { defaultDays, hoursText, mobile, reverseGeocode, stateFromGstin, stateFromName } from "@/components/auth/setup/util";

const m = vi.hoisted(() => ({
  replace: vi.fn(), request: vi.fn(), me: vi.fn(), createGarage: vi.fn(), updateGarage: vi.fn(), catalogue: vi.fn(), saveService: vi.fn(),
  roles: vi.fn(), addStaff: vi.fn(), inviteStaff: vi.fn(), garage: vi.fn(), staffList: vi.fn(), section: vi.fn(), saveSection: vi.fn(),
}));
vi.mock("next/navigation", () => { const router = { replace: m.replace, push: vi.fn() }; return { useRouter: () => router }; });
vi.mock("@/lib/session", () => ({ supabase: () => ({ auth: { getSession: () => Promise.resolve({ data: { session: { user: { email: "r@x.in", user_metadata: { full_name: "Ravi Kumar" } } } } }) } }), getToken: () => Promise.resolve("t"), setStaffToken: vi.fn() }));
vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), request: m.request, api: { me: m.me, createGarage: m.createGarage, updateGarage: m.updateGarage, catalogue: m.catalogue, saveService: m.saveService, roles: m.roles, addStaff: m.addStaff, inviteStaff: m.inviteStaff } }));
vi.mock("@/lib/team", () => ({ teamApi: { garage: m.garage, staffList: m.staffList } }));
vi.mock("@/lib/team2", () => ({ team2: { section: m.section, saveSection: m.saveSection } }));

const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const resume = (step: number, garage: object = {}) => {
  m.me.mockResolvedValue({ role: { key: "owner" }, user: { name: "Ravi" }, garage: { setupPending: true } });
  m.garage.mockResolvedValue({ id: "g1", name: "Sharma Auto", phone: "9876543210", city: "Gurugram", gstType: "unregistered", languages: ["en"], ...garage });
  m.section.mockResolvedValue({ values: { done: false, step } });
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  m.me.mockRejectedValue(new ApiError("NO_GARAGE", "none", 404));
  m.createGarage.mockResolvedValue({ id: "g1" });
  m.updateGarage.mockResolvedValue({});
  m.request.mockResolvedValue({});
  m.saveSection.mockResolvedValue({});
  m.catalogue.mockResolvedValue({ services: [], parts: [] });
  m.staffList.mockResolvedValue([]);
});
afterEach(() => { setLang("en"); vi.unstubAllGlobals(); });

describe("helpers", () => {
  it("state from the GSTIN and from a map name", () => {
    expect(stateFromGstin("06ABCDE1234F1Z5")).toBe("Haryana (06)");
    expect(stateFromGstin("99ABC")).toBe("");
    expect(stateFromName("Tamil Nadu")).toBe("Tamil Nadu (33)");
    expect(stateFromName("National Capital Territory of Delhi")).toBe("Delhi (07)");
    expect(stateFromName("Jammu & Kashmir")).toBe("Jammu and Kashmir (01)");
    expect(stateFromName("Nowhere")).toBe("");
  });
  it("mobile numbers lose spaces and the country code", () => {
    expect(mobile("+91 98765-43210")).toBe("9876543210");
    expect(mobile("919876543210")).toBe("9876543210");
    expect(mobile("9198765432")).toBe("9198765432");
  });
  it("hours text groups days with the same time", () => {
    const d = defaultDays();
    expect(hoursText(d)).toEqual({ hoursOpen: "Mon-Sat 09:00-19:00", hoursClosed: "Sun" });
    d.wed.open = false; d.sun = { open: true, from: "10:00", to: "14:00" };
    expect(hoursText(d)).toEqual({ hoursOpen: "Mon-Tue 09:00-19:00, Thu-Sat 09:00-19:00, Sun 10:00-14:00", hoursClosed: "Wed" });
    Object.values(d).forEach((x, i) => { x.open = true; x.from = `0${i}:00`; });
    expect(hoursText(d).hoursOpen).toBe("Timings differ by day");
  });
  it("reverse geocode asks OpenStreetMap once", async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ display_name: "Sector 14, Gurugram", address: { town: "Gurugram", state: "Haryana" } }) });
    vi.stubGlobal("fetch", f);
    await expect(reverseGeocode(28.4, 77)).resolves.toEqual({ address: "Sector 14, Gurugram", city: "Gurugram", state: "Haryana (06)" });
    expect(f).toHaveBeenCalledTimes(1);
    expect(f.mock.calls[0]![0]).toContain("https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=28.4&lon=77");
  });
});

describe("new garage", () => {
  it("step 1 asks for the owner, then creates the garage and ticks the step", async () => {
    render(<SetupWizard />);
    expect(await screen.findByText("0 of 4 steps done")).toBeInTheDocument();
    click("Proceed with Garage and owner");
    expect(screen.getByLabelText("Owner name")).toHaveProperty("value", "Ravi Kumar");
    click("Save and continue");
    expect(screen.getByRole("alert").textContent).toBe("Enter a 10-digit mobile number.");
    type("Owner name", "Ravi Sharma"); type("Owner date of birth", "1990-05-14"); type("Owner mobile number", "98765 43210"); type("Garage name", "Sharma Auto"); type("City", "Gurugram");
    click("Save and continue");
    expect(await screen.findByText("1 of 4 steps done")).toBeInTheDocument();
    expect(m.createGarage).toHaveBeenCalledWith(expect.objectContaining({ ownerName: "Ravi Sharma", phone: "9876543210", garageName: "Sharma Auto" }));
    expect(m.request).toHaveBeenCalledWith("/me", { method: "PATCH", body: JSON.stringify({ name: "Ravi Sharma" }) });
    expect(m.saveSection).toHaveBeenCalledWith("onboarding", { done: false, step: 1, ownerDob: "1990-05-14" });
    expect(screen.getByRole("button", { name: "Edit Garage and owner" })).toBeInTheDocument();
  });

  it("location is read only on the button press, and a refusal is explained", async () => {
    const get = vi.fn((_ok: unknown, no: (e: { code: number }) => void) => no({ code: 1 }));
    vi.stubGlobal("navigator", { onLine: true, geolocation: { getCurrentPosition: get } });
    render(<SetupWizard />);
    await screen.findByText("0 of 4 steps done");
    click("Proceed with Garage and owner");
    expect(get).not.toHaveBeenCalled();
    click("Use my location");
    expect(screen.getByRole("status").textContent).toContain("Location is not allowed");
    expect(screen.getByText("© OpenStreetMap")).toBeInTheDocument();
  });
});

describe("resume after a reload", () => {
  it("comes back to the GST step, fills the state from the GSTIN and saves the UPI account name, not the garage name", async () => {
    resume(1);
    render(<SetupWizard />);
    expect(await screen.findByText("1 of 4 steps done")).toBeInTheDocument();
    click("Proceed with GST and billing");
    click("Save and continue");
    expect(screen.getByRole("alert").textContent).toContain("GSTIN");
    type("GSTIN", "06abcde1234f1z5");
    expect(screen.getByLabelText("State")).toHaveProperty("value", "Haryana (06)");
    type(/UPI ID/, "ravi@okicici");
    click("Save and continue");
    expect(screen.getByRole("alert").textContent).toBe("Enter the name on the UPI account.");
    type("Name on the UPI account", "Ravi Sharma");
    click("Save and continue");
    expect(await screen.findByText("2 of 4 steps done")).toBeInTheDocument();
    expect(m.updateGarage).toHaveBeenCalledWith(expect.objectContaining({ gstType: "regular", gstin: "06ABCDE1234F1Z5", placeOfSupply: "Haryana (06)", upiName: "Ravi Sharma" }));
    expect(m.createGarage).not.toHaveBeenCalled();
  });

  it("timings and Hindi are saved and the screen turns Hindi", async () => {
    resume(2);
    render(<SetupWizard />);
    await screen.findByText("2 of 4 steps done");
    click("Proceed with Timings and language");
    click("हिंदी");
    expect(screen.getByText("समय और भाषा")).toBeInTheDocument();
    click("सेव करके आगे बढ़ें");
    await waitFor(() => expect(m.updateGarage).toHaveBeenCalledWith(expect.objectContaining({ languages: ["hi"], hoursOpen: "Mon-Sat 09:00-19:00", hoursClosed: "Sun", openDays: defaultDays() })));
  });

  it("services and team save with labelled fields, then setup is marked done", async () => {
    resume(3);
    m.saveService.mockResolvedValue({});
    m.roles.mockResolvedValue({ roles: [{ id: "r1", key: "mechanic" }] });
    m.addStaff.mockResolvedValue({ id: "m1" });
    m.inviteStaff.mockResolvedValue({ url: "https://x/join/1", whatsappText: "hi", code: "123456" });
    render(<SetupWizard />);
    await screen.findByText("3 of 4 steps done");
    click("Proceed with Services and team");
    fireEvent.change(screen.getAllByLabelText("Service name")[0]!, { target: { value: "Wash" } });
    fireEvent.change(screen.getAllByLabelText("Price (₹)")[0]!, { target: { value: "299.50" } });
    click("Save and continue");
    await screen.findByText("Your team");
    expect(m.saveService).toHaveBeenCalledWith(null, expect.objectContaining({ name: "Wash", prices: [expect.objectContaining({ pricePaise: 29950 })] }));
    type("Name", "Sonu"); type("Mobile number", "9876500000");
    expect(screen.getByLabelText("Role")).toHaveProperty("value", "mechanic");
    click("Add and finish");
    expect(await screen.findByText("Your garage is ready")).toBeInTheDocument();
    expect(m.addStaff).toHaveBeenCalledWith({ name: "Sonu", phone: "9876500000", roleId: "r1" });
    expect(m.saveSection).toHaveBeenLastCalledWith("onboarding", { done: true, step: 4 });
    expect(screen.getByText("Code to tell them: 123456")).toBeInTheDocument();
  });

  it("a failed invite can be retried without adding the person twice", async () => {
    resume(3);
    m.roles.mockResolvedValue({ roles: [{ id: "r1", key: "mechanic" }] });
    m.addStaff.mockResolvedValue({ id: "m1" });
    m.inviteStaff.mockRejectedValueOnce(new Error("No network")).mockResolvedValue({ url: "u", whatsappText: "t", code: "1" });
    render(<SetupWizard />);
    await screen.findByText("3 of 4 steps done");
    click("Proceed with Services and team");
    click("Skip");
    type("Name", "Sonu"); type("Mobile number", "9876500000");
    click("Add and finish");
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Sonu: No network");
    click("Add and finish");
    await screen.findByText("Your garage is ready");
    expect(m.addStaff).toHaveBeenCalledTimes(1);
  });

  it("an existing garage is not held in setup", async () => {
    m.me.mockResolvedValue({ role: { key: "owner" }, user: { name: "Ravi" }, garage: {} });
    render(<SetupWizard />);
    await waitFor(() => expect(m.replace).toHaveBeenCalledWith("/app/today"));
  });
});
