import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, request } from "@/lib/api";

// Every save flow goes through request(); these cover what the screens rely on: a clear offline message, a
// non-JSON gateway reply, server errors carrying their message, and one Idempotency-Key per money submit.
const ok = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
afterEach(() => vi.unstubAllGlobals());

describe("request(): saving flows", () => {
  it("offline: a clear message, status 0, not a bare 'Failed to fetch'", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const e = (await request("/customers", { method: "POST", body: "{}", auth: false }).catch((x: unknown) => x)) as ApiError;
    expect(e).toBeInstanceOf(ApiError);
    expect(e.status).toBe(0);
    expect(e.message).toMatch(/No internet/);
    expect(e.message).toMatch(/could not confirm/);
    expect(e.message).not.toMatch(/Nothing was saved/);
  });
  it("a 502 HTML page becomes an ApiError, not a SyntaxError", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>Bad Gateway</html>", { status: 502, statusText: "Bad Gateway" })));
    const e = (await request("/jobs", { method: "POST", body: "{}", auth: false }).catch((x: unknown) => x)) as ApiError;
    expect(e).toBeInstanceOf(ApiError);
    expect(e.status).toBe(502);
  });
  it("a 200 with a non-JSON body is an error, never silently 'success'", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("oops", { status: 200 })));
    await expect(request("/jobs", { auth: false })).rejects.toMatchObject({ code: "BAD_RESPONSE" });
  });
  it("server validation error keeps code, message and status for ErrorNote", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(ok({ error: { code: "VALIDATION", message: "Phone must be 10 digits" } }, 422)));
    await expect(request("/customers", { method: "POST", body: "{}", auth: false })).rejects.toMatchObject({ code: "VALIDATION", message: "Phone must be 10 digits", status: 422 });
  });
  const money = ["/bills", "/jobs/j1/bill", "/jobs/quick", "/bills/b1/payments", "/expenses", "/suppliers/s1/payments", "/jobs/j1/advance/refund", "/udhaar/customers/c1/pay", "/payments/p1/reverse", "/cash/adjustments", "/parts/p1/adjust"];
  it.each(money)("money post %s: double tap and retry-after-offline reuse one key, a new entry after success gets a new one", async (path) => {
    const keys: string[] = [];
    const f = vi.fn(async (_u: string, init: RequestInit) => {
      keys.push((init.headers as Record<string, string>)["Idempotency-Key"]!);
      if (keys.length === 3) throw new TypeError("Failed to fetch");
      return ok({ id: "x" });
    });
    vi.stubGlobal("fetch", f);
    const body = JSON.stringify({ amountPaise: 1000 + path.length });
    const a = request(path, { method: "POST", body, auth: false });
    const b = request(path, { method: "POST", body, auth: false }); // double tap while the first is in flight
    await Promise.all([a, b]);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
    // after success the same amount is a NEW payment: fresh key
    await request(path, { method: "POST", body, auth: false }).catch(() => undefined);
    expect(keys[2]).not.toBe(keys[0]);
    // offline failed: retry reuses the failed attempt's key so the server can dedupe if it did land
    await request(path, { method: "POST", body, auth: false });
    expect(keys[3]).toBe(keys[2]);
  });
  it("other posts (a new customer) carry no Idempotency-Key", async () => {
    const f = vi.fn().mockResolvedValue(ok({}));
    vi.stubGlobal("fetch", f);
    await request("/customers", { method: "POST", body: "{}", auth: false });
    expect((f.mock.calls[0]![1].headers as Record<string, string>)["Idempotency-Key"]).toBeUndefined();
  });
});
