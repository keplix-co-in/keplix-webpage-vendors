import { cleanup, screen, waitFor } from "@testing-library/react";
import type { ComponentType } from "react";
import { vi } from "vitest";
import { renderAs } from "@/test/renderAs";
import { ALL_PERMISSIONS } from "@/lib/permissions";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/app/today",
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({ id: "1" }),
  redirect: vi.fn(), notFound: vi.fn(),
}));

const loaders = import.meta.glob("/src/app/app/**/page.tsx") as Record<string, () => Promise<{ default: ComponentType<Record<string, unknown>> }>>;
const routeOf = (f: string) => f.replace("/src/app", "").replace("/page.tsx", "") || "/app";

/** Pages that intentionally have no permission guard. Adding a page without a guard fails the test below until it is listed here WITH a reason. */
const OPEN: Record<string, string> = {
  "/app": "server redirect to /app/today, renders nothing",
  "/app/vehicles/new": "server redirect to /app/customers/new, renders nothing",
  "/app/today": "home for every member; each tile checks its own permission (rbac tests)",
  "/app/more": "menu built from visibleNav(): shows only entries the role may open",
  "/app/help": "static help text, tailored by role, no API calls",
  "/app/notifications": "member-level feed; the server filters the feed by role",
  "/app/search": "member-level search; the server filters results by role",
  "/app/settings/limit-reached": "shown to any role when the trial or plan has ended; plans and prices load for the owner only",
  "/app/settings": "settings home: each tile checks its own permission; My account is for everyone",
  "/app/settings/account": "own name and language, for every member",
};
const REDIRECT_ONLY = new Set(["/app", "/app/vehicles/new"]);
/** Open pages that still call the server when empty-handed: /me-level endpoints open to any member (RBAC_MATRIX.md: GET /today, /search, /notifications = member). */
const MEMBER_CALLS = new Set(["/app/today", "/app/notifications", "/app/search", "/app/more", "/app/help", "/app/settings", "/app/settings/account"]);

const pages = Object.keys(loaders).sort();

async function mount(file: string, perms: string[], roleKey?: string) {
  const mod = await loaders[file]();
  const Page = mod.default;
  const ready = <T,>(v: T) => Object.assign(Promise.resolve(v), { status: "fulfilled", value: v }); // React reads this synchronously in use()
  const props = { params: ready({ id: "1" }), searchParams: ready({}) };
  return renderAs(<Page {...props} />, perms, { roleKey });
}
const denied = () => screen.queryAllByRole("heading", { name: /not part of your role/i })[0] ?? null;
HTMLCanvasElement.prototype.getContext = (() => new Proxy({}, { get: () => () => ({}), set: () => true })) as never;

describe("every page under /app has a guard (generated from the filesystem)", () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("finds the pages", () => { expect(pages.length).toBeGreaterThan(60); });

  it.each(pages.filter((f) => !REDIRECT_ONLY.has(routeOf(f))))("%s: a member with NO permissions gets NoAccess (or is allow-listed), no crash, no API call", async (file) => {
    const route = routeOf(file);
    const { calls } = await mount(file, []);
    if (OPEN[route]) {
      await new Promise((r) => setTimeout(r, 10));
      if (!MEMBER_CALLS.has(route)) expect(calls, `${route} fetched with no permission`).toEqual([]);
      return;
    }
    await waitFor(() => expect(denied(), `${route} must show NoAccess when the role holds nothing`).toBeInTheDocument());
    expect(calls, `${route} called the server although the role has no access: ${calls.join(", ")}`).toEqual([]);
  });

  it("allow-list entries still exist (no stale reasons)", () => {
    const routes = new Set(pages.map(routeOf));
    for (const r of Object.keys(OPEN)) expect(routes.has(r), `${r} is allow-listed but has no page`).toBe(true);
  });

  it("owner (every permission) never sees NoAccess on any page and nothing crashes", async () => {
    for (const file of pages.filter((f) => !REDIRECT_ONLY.has(routeOf(f)))) {
      const { unmount } = await mount(file, [...ALL_PERMISSIONS], "owner");
      await new Promise((r) => setTimeout(r, 5));
      expect(denied(), `${routeOf(file)} showed NoAccess to a role with every permission`).not.toBeInTheDocument();
      unmount(); vi.unstubAllGlobals();
    }
  }, 120_000);
});
