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

// ------------------------------------------------------------------ Phase 2 (shapes from garage-os-backend src/modules/{stock,purchasing,expenses,appointments,reports,attendance})
const part = { id: "pt1", garageId: "g1", name: "Brake pad", partNo: "BP-1", brand: "Bosch", unit: "set", hsn: "8708", gstRate: 28, buyPaise: 90000, sellPaise: 120000, reorderLevel: 2, rack: "A1", active: true, onHand: 1.5, createdAt: "x", low: true, negative: false };
const mechanicPart = (() => { const { buyPaise: _b, ...rest } = part; return rest; })();
const movement = { id: "mv1", garageId: "g1", partId: "pt1", type: "in", qty: 5, refType: "purchase", refId: "pb1", balanceAfter: 6.5, negative: false, note: "Purchase 22", actorMembershipId: "m1", createdAt: "2026-12-10T05:00:00.000Z" };
const supplier = { id: "s1", garageId: "g1", name: "Auto Spares", phone: "9876543210", gstin: "27ABCDE1234F1Z5", creditDays: 15, active: true, createdAt: "x" };
const pbill = { id: "pb1", garageId: "g1", supplierId: "s1", billNo: "22", billDate: "2026-12-09T00:00:00.000Z", totalPaise: 118000, paidPaise: 0, status: "unpaid", createdById: "m1", createdAt: "x" };
const purchaseLine = { id: "pl1", garageId: "g1", purchaseBillId: "pb1", partId: "pt1", qty: 2, ratePaise: 50000, gstRate: 18, totalPaise: 118000, createdAt: "x" };

it("parts endpoints unwrap {parts}/{part}; detail keeps {part, movements}; mechanic payload has no buyPaise", async () => {
  reply({ parts: [part, mechanicPart] }); const list = await api.parts({ q: "brake", low: "1" });
  expect(list[0].buyPaise).toBe(90000); expect(list[1].buyPaise).toBeUndefined(); expect(list[1].sellPaise).toBe(120000);
  expect(lastUrl()).toContain("/parts?q=brake&low=1");
  reply({ part, movements: [movement] }); expect((await api.part("pt1")).movements[0].refType).toBe("purchase");
  reply({ part }, 201); expect(await api.createPart({ name: "Brake pad", openingQty: 2 })).toEqual(part);
  reply({ part }); expect(await api.updatePart("pt1", { sellPaise: 1 })).toEqual(part);
  reply({ part, movement: { ...movement, type: "adjust", qty: -1, refType: "manual" } }); expect((await api.adjustPart("pt1", { qty: -1, note: "count" })).movement.type).toBe("adjust");
  expect(JSON.parse(fetchMock.mock.calls.at(-1)![1].body)).toEqual({ qty: -1, note: "count" });
});
it("valuation keeps {parts, totalValuePaise, negativeCount}", async () => {
  const body = { parts: [{ id: "pt1", name: "Brake pad", unit: "set", onHand: 1.5, buyPaise: 90000, valuePaise: 135000 }], totalValuePaise: 135000, negativeCount: 0 };
  reply(body); expect(await api.valuation()).toEqual(body);
});
it("suppliers endpoints unwrap; payablePaise missing without stock.costs", async () => {
  reply({ suppliers: [{ ...supplier, payablePaise: 118000 }, supplier] }); const l = await api.suppliers(); expect(l[0].payablePaise).toBe(118000); expect(l[1].payablePaise).toBeUndefined();
  const detail = { supplier, billedPaise: 118000, paidPaise: 0, payablePaise: 118000, bills: [pbill], payments: [], ledger: [{ at: "2026-12-09T00:00:00.000Z", type: "bill", id: "pb1", label: "Bill 22", debitPaise: 118000, creditPaise: 0, balancePaise: 118000 }] };
  reply(detail); expect(await api.supplier("s1")).toEqual(detail);
  reply({ supplier }, 201); expect(await api.addSupplier({ name: "Auto Spares" })).toEqual(supplier);
  reply({ supplier: { ...supplier, active: false } }); expect((await api.updateSupplier("s1", { active: false })).active).toBe(false);
  const pay = { id: "sp1", garageId: "g1", supplierId: "s1", amountPaise: 50000, mode: "cash", ref: null, purchaseBillId: null, paidById: "m1", createdAt: "x" };
  reply({ payment: pay }, 201); expect(await api.paySupplier("s1", { amountPaise: 50000, mode: "cash" })).toEqual(pay);
  expect(lastUrl()).toContain("/suppliers/s1/payments");
});
it("purchases endpoints unwrap; cost-stripped purchase has no *Paise keys", async () => {
  const { totalPaise: _t, paidPaise: _p, ...stripped } = pbill;
  reply({ purchases: [{ ...pbill, supplier: { id: "s1", name: "Auto Spares" } }, { ...stripped, supplier: { id: "s1", name: "Auto Spares" } }] });
  const l = await api.purchases({ supplierId: "s1" }); expect(l[0].totalPaise).toBe(118000); expect(l[1].totalPaise).toBeUndefined(); expect(lastUrl()).toContain("supplierId=s1");
  const full = { ...pbill, supplier: { id: "s1", name: "Auto Spares" }, lines: [{ ...purchaseLine, part: { id: "pt1", name: "Brake pad", unit: "set" } }], payments: [] };
  reply({ purchase: full }); expect((await api.purchase("pb1")).lines?.[0].part?.name).toBe("Brake pad");
  reply({ purchase: { ...pbill, lines: [purchaseLine] } }, 201);
  expect((await api.createPurchase({ supplierId: "s1", billNo: "22", billDate: "2026-12-09", lines: [{ partId: "pt1", qty: 2, ratePaise: 50000, gstRate: 18 }] })).status).toBe("unpaid");
});
it("expense endpoints", async () => {
  reply({ categories: [{ id: "ec1", garageId: "g1", name: "Rent", active: true, createdAt: "x" }] }); expect((await api.expenseCategories())[0].name).toBe("Rent");
  reply({ category: { id: "ec2", name: "Fuel" } }, 201); expect((await api.addExpenseCategory("Fuel")).id).toBe("ec2");
  const exp = { id: "e1", garageId: "g1", categoryId: "ec1", amountPaise: 500000, paidFrom: "cash", paidTo: null, note: null, date: "2026-12-10T00:00:00.000Z", createdById: "m1", createdAt: "x", category: { id: "ec1", name: "Rent" } };
  reply({ expenses: [exp], totalPaise: 500000 }); expect(await api.expenses({ from: "2026-12-01", to: "2026-12-10" })).toEqual({ expenses: [exp], totalPaise: 500000 }); expect(lastUrl()).toContain("from=2026-12-01&to=2026-12-10");
  reply({ expense: exp }, 201); expect((await api.addExpense({ categoryId: "ec1", amountPaise: 500000, paidFrom: "cash" })).id).toBe("e1");
  reply(undefined, 204); expect(await api.deleteExpense("e1")).toBeNull();
});
it("cash and daybook endpoints", async () => {
  const closing = { id: "dc1", garageId: "g1", date: "2026-12-10T00:00:00.000Z", openingPaise: 0, expectedPaise: 1000, countedPaise: 900, differencePaise: -100, note: null, closedById: "m1", createdAt: "x" };
  const day = { date: "2026-12-10", openingPaise: 0, cashInPaise: 1500, cashOutPaise: 500, expectedPaise: 1000, closing: null, movements: [{ at: "2026-12-10T05:00:00.000Z", type: "payment_in", id: "p1", label: "Bill #7", amountPaise: 1500 }, { at: "2026-12-10T06:00:00.000Z", type: "expense", id: "e1", label: "Rent", amountPaise: -500 }] };
  reply(day); expect(await api.cashDay("2026-12-10")).toEqual(day); expect(lastUrl()).toContain("/cash/day?date=2026-12-10");
  reply({ closing }, 201); expect((await api.closeCash({ countedPaise: 900 })).differencePaise).toBe(-100);
  reply({ month: "2026-12", closings: [closing] }); expect((await api.cashBook("2026-12")).closings).toHaveLength(1);
  const book = { date: "2026-12-10", bills: [{ id: "b1", number: 7, status: "issued", totalPaise: 100, customer: { name: "Ramesh" } }], payments: [{ id: "p1", billId: "b1", method: "cash", amountPaise: 100, status: "confirmed", createdAt: "x" }], expenses: [], purchases: [{ id: "pb1", billNo: "22", supplier: { name: "Auto Spares" } }], supplierPayments: [{ id: "sp1", supplierId: "s1", mode: "cash", createdAt: "x" }], stockMovements: [{ ...movement, part: { name: "Brake pad" } }] };
  reply(book); const d = await api.daybook("2026-12-10"); expect(d.purchases[0].totalPaise).toBeUndefined(); expect(d.supplierPayments[0].supplierId).toBe("s1");
});
it("appointments endpoints; arrive returns {job, appointment}", async () => {
  const appt = { id: "a1", garageId: "g1", customerId: "c1", vehicleId: "v1", serviceNote: "Service", startsAt: "2026-12-11T05:00:00.000Z", status: "booked", cancelReason: null, jobId: null, createdAt: "x", customer: cust, vehicle: veh };
  reply({ appointments: [appt] }); expect((await api.appointments({ from: "2026-12-11", to: "2026-12-11" }))[0].customer?.phone).toBe("98xxxxxx12"); expect(lastUrl()).toContain("from=2026-12-11&to=2026-12-11");
  reply({ appointment: appt }, 201); expect((await api.addAppointment({ customerId: "c1", serviceNote: "Service", startsAt: "2026-12-11T05:00:00.000Z" })).id).toBe("a1");
  reply({ appointment: { ...appt, status: "confirmed" } }); expect((await api.updateAppointment("a1", { status: "confirmed" })).status).toBe("confirmed");
  const job = { id: "j9", number: 9, status: "received", complaint: "Service" };
  reply({ job, appointment: { ...appt, status: "arrived", jobId: "j9" } }); const r = await api.arriveAppointment("a1"); expect(r.job.id).toBe("j9"); expect(r.appointment.jobId).toBe("j9");
});
it("reports", async () => {
  const sales = { from: "2026-12-01", to: "2026-12-10", billedPaise: 1000, collectedPaise: 800, jobs: 2, billCount: 3, avgBillPaise: 333, labourPaise: 400, partsPaise: 600, byMode: [{ method: "cash", amountPaise: 800 }], perDay: [{ date: "2026-12-10", billedPaise: 1000, collectedPaise: 800, bills: 3 }] };
  reply(sales); expect(await api.salesReport({ from: "2026-12-01", to: "2026-12-10" })).toEqual(sales);
  const ageing = { buckets: [{ key: "0-15", label: "0-15 days", customers: 1, totalPaise: 500 }], customers: [{ customer: cust, balancePaise: 500, oldestIssuedAt: "x", ageDays: 3, bucket: "0-15", billCount: 1 }], totalPaise: 500 };
  reply(ageing); expect(await api.ageingReport()).toEqual(ageing);
  const parts = { from: "a", to: "b", parts: [{ partId: "pt1", name: "Brake pad", unit: "set", qty: 2, revenuePaise: 240000, costPaise: 180000, marginPaise: 60000 }], revenuePaise: 240000, costPaise: 180000, marginPaise: 60000 };
  reply(parts); expect((await api.partsReport()).marginPaise).toBe(60000);
  reply({ from: "a", to: "b", parts: [{ partId: "pt1", name: "Brake pad", unit: "set", qty: 2, revenuePaise: 240000 }], revenuePaise: 240000 }); const s = await api.partsReport(); expect(s.costPaise).toBeUndefined(); expect(s.parts[0].marginPaise).toBeUndefined();
  const ex = { from: "a", to: "b", categories: [{ categoryId: "ec1", name: "Rent", amountPaise: 5, count: 1 }], totalPaise: 5 };
  reply(ex); expect(await api.expenseReport()).toEqual(ex);
});
it("attendance register and upsert", async () => {
  const reg = { month: "2026-12", staff: [{ membershipId: "m1", name: "Sunil", role: "Mechanic" }], entries: [{ membershipId: "m1", date: "2026-12-10", status: "present" }], summary: { m1: { present: 1 } } };
  reply(reg); expect(await api.attendance("2026-12")).toEqual(reg); expect(lastUrl()).toContain("/attendance?month=2026-12");
  reply({ attendance: { membershipId: "m1", date: "2026-12-10", status: "half" } }); expect((await api.setAttendance({ membershipId: "m1", date: "2026-12-10", status: "half" })).status).toBe("half");
  expect(fetchMock.mock.calls.at(-1)![1].method).toBe("PUT");
});
it("job lines carry partId/gstRate; bill carries cgst/sgst split", async () => {
  const line = { id: "l1", kind: "part", name: "Brake pad", qty: 2, unitPaise: 1000, totalPaise: 2000, approved: true, partId: "pt1", gstRate: 18 };
  reply({ line }, 201); const l = await api.addLine("j1", { kind: "part", name: "Brake pad", qty: 2, unitPaise: 1000, partId: "pt1", gstRate: 18 }); expect(l.partId).toBe("pt1");
  expect(JSON.parse(fetchMock.mock.calls.at(-1)![1].body)).toMatchObject({ partId: "pt1", gstRate: 18 });
  reply({ bill: { ...bill, taxPaise: 361, cgstPaise: 180, sgstPaise: 181, lines: [{ id: "bl1", kind: "part", name: "Pad", qty: 2, unitPaise: 1000, totalPaise: 2000, gstRate: 18, taxPaise: 361, partId: "pt1" }] } });
  const b = await api.bill("b1"); expect(b.cgstPaise).toBe(180); expect(b.sgstPaise).toBe(181); expect(b.lines?.[0].gstRate).toBe(18);
});
