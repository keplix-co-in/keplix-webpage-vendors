import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, type ReactNode } from "react";
import { vi } from "vitest";
import type { Me } from "@/lib/api";

/** Test helper: render UI as a member holding exactly `perms`. /me is seeded in the query cache (no request) and every other
    API call is recorded in `calls` and left pending, so a page that asks the server for something its role cannot see is caught. */
export function meWith(perms: readonly string[], roleKey = "custom"): Me {
  return {
    user: { id: "u1", name: "Test Person" },
    garage: { id: "g1", name: "Test Garage", plan: "pro", trialEndsAt: null } as unknown as Me["garage"],
    role: { id: "r1", key: roleKey, name: roleKey === "owner" ? "Owner" : "Custom role" },
    permissions: [...perms],
  };
}

/** Patterns match the path ("/roles") or "METHOD path" ("PATCH /roles/r1"); put write patterns before the GET ones. `data`: [path regex, JSON body] pairs the stubbed server answers with (first match wins); `fail`: path regex -> HTTP status to answer with. Anything else stays pending. */
export interface RenderOpts { roleKey?: string; data?: [RegExp, unknown][]; fail?: [RegExp, number, { code?: string; message?: string }?][] }
const reply = (status: number, body: unknown) => Promise.resolve({ ok: status < 400, status, statusText: String(status), text: () => Promise.resolve(body === undefined ? "" : JSON.stringify(body)) });

export function renderAs(ui: ReactNode, perms: readonly string[], opts: RenderOpts = {}) {
  const calls: string[] = []; const reqs: { method: string; path: string; body: unknown }[] = [];
  vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => {
    const path = String(url).replace(/^.*\/v1/, ""); calls.push(path);
    const method = (init?.method ?? "GET").toUpperCase(); const mp = `${method} ${path}`;
    reqs.push({ method, path, body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined });
    const f = opts.fail?.find(([re]) => re.test(path) || re.test(mp));
    if (f) return reply(f[1], { error: { code: f[2]?.code ?? "FORBIDDEN", message: f[2]?.message ?? "You do not have permission" } });
    const d = opts.data?.find(([re]) => re.test(path) || re.test(mp));
    return d ? reply(200, d[1]) : new Promise(() => {});
  }));
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(["me"], meWith(perms, opts.roleKey));
  const view = render(<QueryClientProvider client={qc}><Suspense fallback={<div>suspended</div>}>{ui}</Suspense></QueryClientProvider>);
  return { ...view, calls, reqs, qc };
}
