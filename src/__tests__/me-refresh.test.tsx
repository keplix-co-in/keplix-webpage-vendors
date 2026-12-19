import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { vi } from "vitest";
import { Providers } from "@/lib/query";
import { useMe, ME_REFRESH_MS } from "@/hooks/useMe";
import { ErrorNote } from "@/components/ui";
import { ApiError, request } from "@/lib/api";
import { visibleNav } from "@/lib/permissions";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const me = (perms: string[]) => ({ user: { id: "u", name: "T" }, garage: { id: "g", name: "G" }, role: { id: "r", key: "custom", name: "Custom" }, permissions: perms });
const json = (status: number, body: unknown) => Promise.resolve({ ok: status < 400, status, statusText: String(status), text: () => Promise.resolve(JSON.stringify(body)) });

function Nav() { const { data } = useMe(); return <ul>{visibleNav(data?.permissions).map((n) => <li key={n.href}>{n.label}</li>)}</ul>; }

describe("/me follows role changes", () => {
  it("refreshes every 5 minutes and when the tab regains focus", () => {
    const qc = new QueryClient();
    function Probe() { useMe(); return null; }
    render(<QueryClientProvider client={qc}><Probe /></QueryClientProvider>);
    const o = qc.getQueryCache().find({ queryKey: ["me"] })!.observers[0].options as { refetchInterval: number; refetchOnWindowFocus: boolean };
    expect(o.refetchInterval).toBe(ME_REFRESH_MS);
    expect(ME_REFRESH_MS).toBeLessThanOrEqual(5 * 60_000);
    expect(o.refetchOnWindowFocus).toBe(true);
  });
  it("a 403 from any call makes the app re-read /me, so the menu loses what the role lost", async () => {
    let perms = ["jobs.view_all", "bills.view"];
    const fetchMock = vi.fn((url: string) => {
      if (String(url).endsWith("/me")) return json(200, me(perms));
      return json(403, { error: { code: "FORBIDDEN", message: "Forbidden" } });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<Providers><Nav /></Providers>);
    expect(await screen.findByText("Bills & payments")).toBeInTheDocument();
    perms = ["jobs.view_all"]; // owner just removed bills.view
    await act(async () => { await request("/bills").catch(() => {}); });
    await waitFor(() => expect(screen.queryByText("Bills & payments")).not.toBeInTheDocument());
    expect(screen.getByText("Jobs board")).toBeInTheDocument();
  });
  it("a 403 shows the access message, not a raw server sentence; a specific 403 message is kept", () => {
    const { rerender } = render(<ErrorNote error={new ApiError("FORBIDDEN", "Forbidden", 403)} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Your role does not allow this");
    rerender(<ErrorNote error={new ApiError("PLAN", "Custom roles need the Business plan", 403)} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Business plan");
  });
});
