import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("./session", () => ({ getToken: async () => "tok" }));
import { api, ApiError, NO_GARAGE } from "./api";

// Response bodies below are copied from the real shapes in garage-os-backend (docs/API.md + src/modules/**).
const fetchMock = vi.fn();
beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => fetchMock.mockReset());
const reply = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValueOnce({ ok: status < 400, status, statusText: "x", text: async () => (body === undefined ? "" : JSON.stringify(body)) });
const lastUrl = () => String(fetchMock.mock.calls.at(-1)![0]);

const garage = { id: "g1", name: "Raj Motors", phone: "9876543210", city: "Pune", gstType: "regular", gstin: null, upiId: "raj@upi", upiName: null, plan: "free", trialEndsAt: "2027-03-01T00:00:00.000Z" };
const veh = { id: "v1", plate: "MH12AB1234", make: "Maruti", model: "Swift" };
const cust = { id: "c1", name: "Ramesh", phone: "98xxxxxx12" };
const role = { id: "r1", key: "manager", name: "Manager", permissions: ["jobs.view_all"], isSystem: true };
const staffRow = { id: "m1", userId: "u1", name: "Sunil", phone: "9999999999", email: null, active: true, hasPin: true, role: { id: "r1", key: "mechanic", name: "Mechanic" }, createdAt: "2026-12-01T00:00:00.000Z" };
const bill = { id: "b1", number: 7, jobId: "j1", customerId: "c1", status: "issued", subtotalPaise: 100000, taxPaise: 18000, totalPaise: 118000, paidPaise: 0, balancePaise: 118000, customer: cust, lines: [] };
const payment = { id: "p1", billId: "b1", method: "upi", amountPaise: 118000, utr: "123456789012", status: "pending", createdAt: "2026-12-02T00:00:00.000Z" };

it("me", async () => {
  const body = { user: { id: "u1", name: "A", phone: null, email: "a@b.c" }, garage, role: { id: "r0", key: "owner", name: "Owner" }, permissions: ["garage.view"] };
  reply(body); expect(await api.me()).toEqual(body);
});
it("createGarage unwraps {garage}", async () => { reply({ garage }, 201); expect(await api.createGarage({ garageName: "R", ownerName: "O", phone: "9", city: "P", gstType: "regular" })).toEqual(garage); });
it("staffLogin / acceptInvite / invite preview pass through", async () => {
  reply({ token: "t" }); expect(await api.staffLogin({ phone: "9", pin: "123456" })).toEqual({ token: "t" });
  reply({ token: "t2" }); expect(await api.acceptInvite("x", "123456")).toEqual({ token: "t2" });
  const prev = { garageName: "Raj", staffName: "Sunil", roleName: "Mechanic" };
  reply(prev); expect(await api.invite("x")).toEqual(prev);
});
it("garage get/patch unwrap {garage}", async () => {
  reply({ garage }); expect(await api.garage()).toEqual(garage);
  reply({ garage }); expect(await api.updateGarage({ name: "Raj Motors" })).toEqual(garage);
});
it("roles keeps {roles, allPermissions}; updateRole unwraps {role}", async () => {
  const body = { roles: [role], allPermissions: ["garage.view", "jobs.view_all"] };
  reply(body); expect(await api.roles()).toEqual(body);
  reply({ role }); expect(await api.updateRole("r1", [])).toEqual(role);
});
it("staff endpoints unwrap {staff}", async () => {
  reply({ staff: [staffRow] }); expect(await api.staff()).toEqual([staffRow]);
  reply({ staff: staffRow }, 201); expect(await api.addStaff({ name: "S", phone: "9", roleId: "r1" })).toEqual(staffRow);
  reply({ staff: staffRow }); expect(await api.updateStaff("m1", { active: false })).toEqual(staffRow);
  const inv = { url: "https://app/join/abc", whatsappText: "Hi", expiresInHours: 48 };
  reply(inv, 201); expect(await api.inviteStaff("m1")).toEqual(inv);
});
it("customers endpoints unwrap {customers}/{customer}/{vehicle}/{vehicles}", async () => {
  reply({ customers: [{ ...cust, vehicles: [veh] }] }); expect((await api.customers("ram"))[0].vehicles?.[0].plate).toBe("MH12AB1234"); expect(lastUrl()).toContain("/customers?q=ram");
  const detail = { ...cust, vehicles: [veh], jobs: [{ id: "j1", number: 1, status: "received", complaint: "noise", vehicleId: "v1", createdAt: "x" }], udhaarPaise: 5000 };
  reply({ customer: detail }); expect(await api.customer("c1")).toEqual(detail);
  reply({ customer: cust }, 201); expect(await api.addCustomer({ name: "R", phone: "9" })).toEqual(cust);
  reply({ vehicle: veh }, 201); expect(await api.addVehicle("c1", { plate: "MH12AB1234" })).toEqual(veh);
  reply({ vehicles: [{ ...veh, customerId: "c1", customer: { id: "c1", name: "Ramesh" } }] }); expect((await api.vehicles("MH12"))[0].customerId).toBe("c1");
});
it("jobs list: assignedToId, no totalPaise; money may be stripped", async () => {
  const row = { id: "j1", number: 1, status: "received", complaint: "x", customer: cust, vehicle: veh, assignedToId: "m1", assignedTo: { id: "m1", name: "Sunil" }, estimatePaise: 5000 };
  const stripped = { ...row }; delete (stripped as { estimatePaise?: number }).estimatePaise;
  reply({ jobs: [row, stripped] });
  const jobs = await api.jobs({ status: "ready" });
  expect(jobs[0].assignedToId).toBe("m1"); expect(jobs[0].assignedTo).toEqual({ id: "m1", name: "Sunil" }); expect(jobs[1].estimatePaise).toBeUndefined(); expect(lastUrl()).toContain("status=ready");
});
it("job detail unwraps {job} with bill link", async () => {
  const job = { id: "j1", number: 1, status: "qc", complaint: "x", customer: cust, vehicle: veh, assignedToId: "m1", assignedTo: { id: "m1", name: "Sunil" }, estimatePaise: 5000,
    lines: [{ id: "l1", kind: "part", name: "Pad", qty: 2, unitPaise: 2500, totalPaise: 5000, approved: true }], events: [{ id: "e1", type: "created", payload: {}, createdAt: "x" }], bill: { id: "b1", number: 7, status: "issued" } };
  reply({ job }); expect(await api.job("j1")).toEqual(job);
  reply({ job }, 201); expect(await api.createJob({ customerId: "c1", vehicleId: "v1", complaint: "x" })).toEqual(job);
  reply({ job }); expect(await api.updateJob("j1", { status: "ready" })).toEqual(job);
  reply({ job }); expect(await api.assign("j1", null)).toEqual(job);
});
it("job lines unwrap {line}; delete handles 204", async () => {
  const line = { id: "l1", kind: "labour", name: "Service", qty: 1, unitPaise: 100, totalPaise: 100, approved: true };
  reply({ line }, 201); expect(await api.addLine("j1", { kind: "labour", name: "Service", qty: 1, unitPaise: 100 })).toEqual(line);
  reply({ line }); expect(await api.updateLine("j1", "l1", { approved: false })).toEqual(line);
  reply(undefined, 204); expect(await api.deleteLine("j1", "l1")).toBeNull();
});
it("makeBill keeps {bill, created}", async () => { reply({ bill, created: true }, 201); expect(await api.makeBill("j1")).toEqual({ bill, created: true }); });
it("bills endpoints unwrap {bills}/{bill}", async () => {
  reply({ bills: [{ ...bill, job: { id: "j1", number: 1 }, vehicle: { plate: "MH12AB1234" } }] }); const bl = await api.bills({ unpaid: "1" }); expect(bl[0].balancePaise).toBe(118000); expect(bl[0].vehicle?.plate).toBe("MH12AB1234");
  const detail = { ...bill, payUrl: "https://app/pay/b1?s=sig", payments: [payment], job: { id: "j1", number: 1, vehicle: veh } };
  reply({ bill: detail }); expect((await api.bill("b1")).payUrl).toBe("https://app/pay/b1?s=sig");
  reply({ bill: { ...bill, status: "cancelled", cancelReason: "dup", balancePaise: 0 } }); expect((await api.cancelBill("b1", "dup")).status).toBe("cancelled");
  reply({ upiUri: "upi://pay?x=1", amountPaise: 118000 }); expect(await api.billUpi("b1")).toEqual({ upiUri: "upi://pay?x=1", amountPaise: 118000 });
});
it("payments endpoints unwrap {payment}/{payments}", async () => {
  reply({ payment }, 201); expect(await api.recordPayment("b1", { method: "upi", amountPaise: 1, utr: "123456789012" })).toEqual(payment);
  const row = { ...payment, bill: { id: "b1", number: 7, totalPaise: 118000, customer: cust } };
  reply({ payments: [row] }); expect((await api.payments())[0].bill?.customer?.name).toBe("Ramesh"); expect(lastUrl()).toContain("/payments?status=pending");
  reply({ payment: { ...payment, status: "confirmed" } }); expect((await api.confirmPayment("p1")).status).toBe("confirmed");
  reply({ payment: { ...payment, status: "rejected" } }); expect((await api.rejectPayment("p1")).status).toBe("rejected");
});
it("public pay link shape", async () => {
  const pub = { garage: { name: "Raj", phone: "9", city: "Pune" }, bill: { id: "b1", number: 7, status: "issued", issuedAt: "x", subtotalPaise: 1, taxPaise: 0, totalPaise: 1, paidPaise: 0, balancePaise: 1, lines: [{ kind: "part", name: "Pad", qty: 1, unitPaise: 1, totalPaise: 1 }] }, customerName: "Ramesh", vehicle: { plate: "MH12AB1234", make: null, model: null }, upiUri: "upi://pay", upiAmountPaise: 1 };
  reply(pub); expect(await api.publicBill("b1", "sig")).toEqual(pub); expect(lastUrl()).toContain("/pay/b1?s=sig");
  reply({ payment: { id: "p1", status: "pending", amountPaise: 1, utr: "123456789012" } }, 201); expect((await api.submitUtr("b1", "sig", "123456789012")).status).toBe("pending");
});
it("udhaar keeps {customers, totalPaise}", async () => {
  const body = { customers: [{ customer: cust, balancePaise: 500, oldestIssuedAt: "x", bills: [{ id: "b1", number: 1, totalPaise: 500, paidPaise: 0, balancePaise: 500, issuedAt: "x" }] }], totalPaise: 500 };
  reply(body); expect(await api.udhaar()).toEqual(body);
});
it("today is flat and role scoped", async () => {
  const body = { jobsByStatus: { ready: 2 }, openJobs: 5, readyForDelivery: 2, jobsReceivedToday: 1, unpaidBills: 3, pendingPayments: 1, udhaarPaise: 9, collectedTodayPaise: 4 };
  reply(body); expect(await api.today()).toEqual(body);
  reply({ jobsByStatus: {}, openJobs: 0, readyForDelivery: 0, jobsReceivedToday: 0 }); expect((await api.today()).collectedTodayPaise).toBeUndefined();
});
it("audit unwraps {logs}", async () => {
  const log = { id: "a1", actorMembershipId: "m1", actor: { id: "m1", name: "Sunil" }, action: "bill.cancel", entity: "Bill", entityId: "b1", before: null, after: {}, createdAt: "x" };
  reply({ logs: [log] }); expect(await api.audit()).toEqual([log]);
});
it("error envelope {error:{code,message}} becomes ApiError; NO_GARAGE code", async () => {
  reply({ error: { code: "NO_GARAGE", message: "No garage found for this account" } }, 404);
  const e = await api.me().catch((x) => x);
  expect(e).toBeInstanceOf(ApiError); expect(e.code).toBe(NO_GARAGE); expect(e.status).toBe(404);
});
