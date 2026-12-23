import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("./session", () => ({ getToken: async () => "tok" }));
import { team2 } from "./team2";

const fetchMock = vi.fn();
const assign = vi.fn();
beforeEach(() => { vi.stubGlobal("fetch", fetchMock); vi.stubGlobal("window", { location: { pathname: "/app/jobs", set href(v: string) { assign(v); } } }); });
afterEach(() => { fetchMock.mockReset(); assign.mockReset(); });
const reply = (body: unknown, status = 200) => fetchMock.mockResolvedValueOnce({ ok: status < 400, status, statusText: "x", text: async () => JSON.stringify(body) });
const call = () => ({ url: String(fetchMock.mock.calls.at(-1)![0]), method: (fetchMock.mock.calls.at(-1)![1] as RequestInit).method });

it("customer data tools hit the owner-only privacy routes", async () => {
  reply({ exportedOn: "2026-12-14", customer: {} }); await team2.exportCustomer("c1"); expect(call().url).toContain("/v1/privacy/customers/c1/export");
  reply({ ok: true, kept: "x" }); await team2.eraseCustomer("c1"); expect(call()).toMatchObject({ method: "POST" }); expect(call().url).toContain("/v1/privacy/customers/c1/erase");
  reply({ customers: {}, retention: [], deleteRequest: null }); await team2.requestGarageDelete("G"); expect(call().url).toContain("/v1/privacy/garage-delete");
  reply({ customers: {}, retention: [], deleteRequest: null }); await team2.cancelGarageDelete(); expect(call().method).toBe("DELETE");
});
it("a 402 PLAN_ENDED sends the user to the plan-ended screen", async () => {
  reply({ error: { code: "PLAN_ENDED", message: "used" } }, 402);
  await expect(team2.privacy()).rejects.toMatchObject({ code: "PLAN_ENDED" });
  expect(assign).toHaveBeenCalledWith("/app/settings/limit-reached");
});
