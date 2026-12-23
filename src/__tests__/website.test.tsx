import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { existsSync, readFileSync } from "node:fs";
import type { ChangeEvent } from "react";
import { afterEach, expect, it, vi } from "vitest";

const token = vi.hoisted(() => ({ value: null as string | null }));
vi.mock("@/lib/session", () => ({ getToken: async () => token.value }));
import HomePage from "@/app/page";
import Terms from "@/app/terms/page";
import Privacy from "@/app/privacy/page";
import { useAppTour } from "@/components/site/useAppTour";
import { SITE_PLANS } from "@/lib/site";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import nextConfig from "../../next.config";

afterEach(() => { cleanup(); token.value = null; });

it("home: one heading, both paid plans, the dealership plan is only announced", () => {
  const { container } = render(<HomePage />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Run your garage from your phone"]);
  for (const p of SITE_PLANS) {
    expect(container.textContent).toContain(p.name);
    expect(container.textContent).toContain("₹" + p.rupees.toLocaleString("en-IN"));
  }
  expect(screen.getAllByText(/Coming soon/i).length).toBeGreaterThan(0);
  const starts = screen.getAllByRole("link", { name: /^Start free/ });
  expect(starts.length).toBeGreaterThan(1);
  expect(starts.every((a) => a.getAttribute("href") === "/signup")).toBe(true);
  expect(screen.getByRole("link", { name: "Log in" }).getAttribute("href")).toBe("/login");
  expect(container.textContent).not.toMatch(/Garage OS|\{\{/);
});

it("home: no menu at the top, every footer link goes to a page or a part that exists", () => {
  const { container } = render(<HomePage />);
  expect(container.querySelector("header, nav")).toBeNull();
  const foot = within(screen.getByRole("contentinfo")).getAllByRole("link").map((a) => a.getAttribute("href")!);
  for (const part of foot.filter((h) => h.startsWith("/#"))) expect(container.querySelector(part.slice(1)), part).toBeTruthy();
  for (const page of foot.filter((h) => /^\/[a-z]/.test(h))) {
    const folders = [`src/app${page}/page.tsx`, `src/app/(auth)${page}/page.tsx`];
    expect(folders.some((f) => existsSync(f)), page).toBe(true);
  }
});

it("home: someone signed in gets Open app and is not sent away", async () => {
  token.value = "t";
  render(<HomePage />);
  await waitFor(() => expect(screen.getByRole("link", { name: "Open app" }).getAttribute("href")).toBe("/app"));
});

it("home: the moving street can be paused", () => {
  const { container } = render(<HomePage />);
  const road = container.querySelector(".rd")!;
  expect(road.getAttribute("data-mv")).toBe("on");
  fireEvent.click(screen.getByRole("button", { name: "Pause" }));
  expect(road.getAttribute("data-mv")).toBe("off");
});

it("home: the sample phone works", () => {
  const { result } = renderHook(() => useAppTour());
  const v = () => result.current;
  expect(v().t1).toBe(true);
  act(() => v().tg4());
  expect([v().t1, v().t4, v().ta4]).toEqual([false, true, true]);
  expect(v().eSum).toBe("₹2,800");
  act(() => v().eT2());
  expect(v().eSum).toBe("₹3,250");
  act(() => { v().eT0(); v().eT1(); v().eT2(); });
  act(() => v().eGo());
  expect(v().eOk).toBe(false); // nothing ticked, nothing to approve
  const type = (value: string) => act(() => v().cIn({ target: { value } } as ChangeEvent<HTMLInputElement>));
  type("3,200"); expect(v().cT).toBe("₹300 short");
  type("3650"); expect(v().cT).toBe("₹150 extra");
  type("3500"); expect(v().cT).toBe("The cash matches");
  act(() => v().rf3());
  expect([v().ry0, v().ry1, v().ry4]).toEqual([true, false, false]);
  for (let i = 0; i < 5; i++) act(() => v().kf0());
  expect([v().k0, v().kL0]).toEqual([0, true]);
});

it("home: the tour moves by itself in view and stops for good at a touch", () => {
  vi.useFakeTimers();
  let seen: (e: { isIntersecting: boolean }[]) => void = () => {};
  vi.stubGlobal("IntersectionObserver", class { constructor(f: typeof seen) { seen = f; } observe() {} disconnect() {} });
  try {
    const { container } = render(<HomePage />);
    const on = () => [...container.querySelectorAll('#app [aria-pressed="true"], #app [aria-selected="true"]')].map((b) => b.textContent)[0];
    const first = on();
    act(() => { vi.advanceTimersByTime(7000); });
    expect(on()).toBe(first);
    act(() => { seen([{ isIntersecting: true }]); vi.advanceTimersByTime(3300); });
    const next = on();
    expect(next).not.toBe(first);
    fireEvent.pointerDown(container.querySelector("#app")!);
    act(() => { vi.advanceTimersByTime(20000); });
    expect(on()).toBe(next);
  } finally { vi.unstubAllGlobals(); vi.useRealTimers(); }
});

it("terms and privacy: finished text, no draft marks, links to each other", () => {
  for (const Page of [Terms, Privacy]) {
    const { container } = render(<Page />);
    expect(container.textContent).not.toMatch(/\[|DRAFT|to be confirmed|Garage OS/i);
    cleanup();
  }
  render(<Terms />);
  expect(screen.getByRole("link", { name: "Privacy Policy" }).getAttribute("href")).toBe("/privacy");
  expect(screen.getByText(/within 7 days of paying/)).toBeTruthy();
});

it("sign-up links to our own terms and privacy, and nothing redirects them away", async () => {
  const src = readFileSync("src/components/auth/boards/Signup.tsx", "utf8");
  expect(src).toContain('href="/terms"'); expect(src).toContain('href="/privacy"');
  const sources = (await nextConfig.redirects!() as { source: string }[]).map((r) => r.source);
  expect(sources).not.toContain("/terms"); expect(sources).not.toContain("/privacy");
});

it("search engines may see only the public pages", () => {
  expect(sitemap().map((s) => new URL(s.url).pathname)).toEqual(["/", "/help", "/terms", "/privacy"]);
  const rule = [robots().rules].flat()[0];
  expect(rule.disallow).toBe("/");
  expect(rule.allow).toContain("/$"); expect(rule.allow).toContain("/terms$");
  expect([rule.allow].flat().some((a) => a?.startsWith("/app") || a?.startsWith("/pay"))).toBe(false);
});
