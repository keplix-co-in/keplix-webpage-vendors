import { NAV, can, visibleNav } from "@/lib/permissions";

const mechanic = ["jobs.view_own", "jobs.edit", "customers.view"];
const accountant = ["bills.view", "payments.view", "udhaar.view", "audit.view", "customers.view"];
const labels = (p: string[]) => visibleNav(p).map((n) => n.label);

describe("can()", () => {
  it("is false without permissions", () => {
    expect(can(undefined, "jobs.edit")).toBe(false);
    expect(can([], "jobs.edit")).toBe(false);
  });
  it("accepts any of a list", () => {
    expect(can(mechanic, ["jobs.view_all", "jobs.view_own"])).toBe(true);
    expect(can(mechanic, "bills.view")).toBe(false);
  });
});
describe("visibleNav", () => {
  it("shows a mechanic only Today and Jobs (customer pages are not for mechanics)", () => { expect(labels(mechanic)).toEqual(["Today", "Jobs board"]); });
  it("has no menu entry for the removed pages (page 6)", () => { const all = NAV.map((i) => i.label); for (const gone of ["Voice notes", "Pickup & drop", "Warranty", "Health checks"]) expect(all).not.toContain(gone); });
  it("hides jobs and staff from an accountant", () => {
    const l = labels(accountant);
    expect(l).toContain("Bills & payments"); expect(l).toContain("Audit log");
    expect(l).not.toContain("Jobs board"); expect(l).not.toContain("Staff"); expect(l).not.toContain("Roles");
  });
  it("always keeps Today", () => { expect(labels([])).toEqual(["Today"]); });
});

it("shows Settings in the side menu with garage.view, not to a mechanic", async () => {
  const { visibleNav } = await import("@/lib/permissions");
  expect(visibleNav(["garage.view"]).map((n) => n.href)).toContain("/app/settings");
  expect(visibleNav(["jobs.view_own"]).map((n) => n.href)).not.toContain("/app/settings");
});
