import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AppShell } from "@/components/AppShell";
import { StaffLoginForm } from "@/components/auth/StaffLoginForm";
import { NoAccess } from "@/components/work";
import { getToken, setStaffToken } from "@/lib/session";

/** A person the owner switched off must be told so, never shown "Start your garage" (found 2026-12-22). */
const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => { const r = { push: vi.fn(), replace, back: vi.fn() }; return { useRouter: () => r, usePathname: () => "/app/today", useSearchParams: () => new URLSearchParams() }; });
const answer = (status: number, code: string) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: { code, message: "This account is disabled" } }), { status, headers: { "content-type": "application/json" } })));
const shell = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><AppShell>x</AppShell></QueryClientProvider>);
beforeEach(() => { replace.mockReset(); localStorage.clear(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("signs a switched-off staff member out and sends them to the staff login", async () => {
  setStaffToken("t"); answer(404, "NO_GARAGE"); shell();
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/login/staff?off=1"));
  expect(replace).not.toHaveBeenCalledWith("/signup");
  expect(await getToken()).toBeNull();
});
it("the staff login says why, on arrival and after trying again", async () => {
  render(<StaffLoginForm off />); expect(screen.getByRole("alert")).toHaveTextContent(/switched off/); cleanup();
  answer(403, "ACCOUNT_DISABLED"); render(<StaffLoginForm />); expect(screen.getByRole("alert")).toHaveTextContent("");
  fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "6000001001" } });
  fireEvent.change(screen.getByLabelText("6-digit PIN"), { target: { value: "000000" } });
  fireEvent.submit(screen.getByLabelText("6-digit PIN").closest("form")!);
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/switched off/));
});
it("the no-access panel reads right when the page does not name the role", () => {
  render(<NoAccess need="Hand over cars" />); expect(document.body.textContent).toContain("Your role does not have the “Hand over cars” permission.");
  expect(document.body.textContent).not.toContain("this role");
});
