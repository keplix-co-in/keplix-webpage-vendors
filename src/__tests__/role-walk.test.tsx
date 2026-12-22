import { cleanup, screen, waitFor } from "@testing-library/react";
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import BillPage from "@/app/app/bills/[id]/page";
import CustomerPage from "@/app/app/customers/[id]/page";
import VehiclePage from "@/app/app/vehicles/[id]/page";
import HandoverPage from "@/app/app/jobs/[id]/handover/page";
import { PhCustomers } from "@/components/phone/PhCustomers";
import { PhNotifs } from "@/components/phone/PhNotifs";
import { renderAs } from "@/test/renderAs";

/** Faults found by signing in as every role and opening every screen (2026-12-22). */
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => "/app", useSearchParams: () => new URLSearchParams(), useParams: () => ({}),
}));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const params = Promise.resolve({ id: "x1" });
const MECH = ["jobs.view_own", "jobs.edit", "jobs.create", "customers.view"];

describe("mechanic", () => {
  it("is told customer and vehicle records are not for them, without asking the server", async () => {
    for (const ui of [<CustomerPage key="c" params={params} />, <VehiclePage key="v" params={params} />, <PhCustomers key="p" />]) {
      let calls: string[] = [];
      await act(async () => { calls = renderAs(ui, MECH, { roleKey: "mechanic" }).calls; });
      expect(document.body.textContent).toMatch(/not (for|part of) your role/i);
      expect(calls.filter((c) => /^\/(customers|crm\/vehicles)/.test(c))).toEqual([]);
      cleanup();
    }
  });
  it("other roles with the same permission still load the customer", async () => {
    let calls: string[] = [];
    await act(async () => { calls = renderAs(<CustomerPage params={params} />, MECH, { roleKey: "receptionist" }).calls; });
    expect(calls.some((c) => c.startsWith("/customers/x1"))).toBe(true);
  });
});

describe("phone notifications", () => {
  it("draws the icon for the name the server sends", async () => {
    renderAs(<PhNotifs />, [], { data: [[/^\/notifications/, { items: [{ id: "n1", tab: "Payments", tone: "pay", icon: "qr", title: "Payment in", note: "", at: new Date().toISOString(), href: "/app", cta: "Open" }] }]] });
    const row = (await screen.findByText("Payment in")).closest("a")!;
    expect(row.querySelector("path")!.getAttribute("d")).toMatch(/^M\d/);
  });
});

describe("bill", () => {
  it("does not ask for a UPI code when the garage has no UPI ID", async () => {
    let calls: string[] = [];
    const bill = { id: "x1", number: "1", status: "issued", totalPaise: 50000, paidPaise: 0, balancePaise: 50000, gstType: "unregistered", lines: [], payments: [], customer: { id: "c1", name: "Asha" }, issuedAt: new Date().toISOString() };
    await act(async () => { calls = renderAs(<BillPage params={params} />, ["bills.view"], { data: [[/^\/bills\/x1$/, bill]] }).calls; });
    await waitFor(() => expect(calls).toContain("/bills/x1"));
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(calls.filter((c) => /upi/.test(c))).toEqual([]);
  });
});

describe("handover", () => {
  const job = { id: "x1", number: 3, status: "ready", customer: { id: "c1", name: "Asha" }, vehicle: { plate: "KA01AB1234", make: "Maruti", model: "Swift" } };
  const handover = { oldPartsReturned: null, deliveredBy: null, nextServiceDate: null, nextServiceKm: null, reminder: true, askReview: false, gatePassNo: null, closedAt: null };
  const show = async (perms: string[], money: boolean) => {
    const d = { job, handover, closed: false, can: { close: false, money }, bill: money ? { id: "b1", number: "7", totalPaise: 50000, paidPaise: 20000 } : { id: "b1", number: "7" }, money: money ? { collectedPaise: 20000, udhaarPaise: 0, pendingPaise: 0 } : {} };
    await act(async () => { renderAs(<HandoverPage params={params} />, perms, { data: [[/handover/, d]] }); });
    await screen.findByText(/Bill #7/);
  };
  it("shows no made-up ₹0 and no bill buttons to a role without money", async () => {
    await show(["jobs.view_all"], false);
    expect(document.body.textContent).not.toContain("₹");
    expect(screen.queryByText("Open bill")).toBeNull(); expect(screen.queryByText("Record payment")).toBeNull();
  });
  it("shows the real amounts and buttons to a role with money", async () => {
    await show(["jobs.view_all", "bills.view", "payments.record"], true);
    expect(document.body.textContent).toContain("₹500"); expect(document.body.textContent).toContain("₹300");
    expect(screen.getByText("Open bill")).toBeTruthy(); expect(screen.getByText("Record payment")).toBeTruthy();
  });
});
