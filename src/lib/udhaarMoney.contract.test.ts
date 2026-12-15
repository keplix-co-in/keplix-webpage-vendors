import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("./session", () => ({ getToken: async () => "tok" }));
import { api } from "./api";

const fetchMock = vi.fn();
beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => fetchMock.mockReset());
const reply = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValueOnce({ ok: status < 400, status, statusText: "x", text: async () => JSON.stringify(body) });
const last = () => ({ url: String(fetchMock.mock.calls.at(-1)![0]), init: fetchMock.mock.calls.at(-1)![1] as { method: string; body: string } });

it("opening balance, write-off and pay-over-bills hit the udhaar routes", async () => {
  reply({ entry: { id: "e1" } }, 201); await api.udhaarOpening("c1", { amountPaise: 5000, note: "old" });
  expect(last().url).toMatch(/\/udhaar\/customers\/c1\/opening$/); expect(JSON.parse(last().init.body)).toMatchObject({ amountPaise: 5000 });
  reply({ entry: { id: "e2" } }, 201); await api.udhaarWriteOff("c1", { amountPaise: 100, reason: "left town" });
  expect(last().url).toMatch(/\/udhaar\/customers\/c1\/write-off$/); expect(JSON.parse(last().init.body).reason).toBe("left town");
  const body = { paidPaise: 300, parts: [{ billId: "b1", billNumber: 1, amountPaise: 300 }], openingPaise: 0, remainingPaise: 0 };
  reply(body, 201); expect(await api.udhaarPay("c1", { amountPaise: 300, method: "cash" })).toEqual(body);
  expect(last().url).toMatch(/\/udhaar\/customers\/c1\/pay$/);
});
it("reversePayment posts the reason and unwraps {payment}", async () => {
  const p = { id: "p2", billId: "b1", method: "upi", amountPaise: -300, status: "confirmed", reversalOf: "p1" };
  reply({ payment: p }, 201); expect(await api.reversePayment("p1", "bounced")).toEqual(p);
  expect(last().url).toMatch(/\/payments\/p1\/reverse$/); expect(JSON.parse(last().init.body)).toEqual({ reason: "bounced" });
});
