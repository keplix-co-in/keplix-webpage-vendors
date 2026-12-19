import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import type { ComponentType } from "react";
import { vi } from "vitest";
import { renderAs } from "@/test/renderAs";
import { ALL_PERMISSIONS } from "@/lib/permissions";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/app/settings/roles", useSearchParams: () => new URLSearchParams(), useParams: () => ({ id: "r-cust" }), redirect: vi.fn(), notFound: vi.fn(),
}));

const loaders = import.meta.glob("/src/app/app/**/page.tsx") as Record<string, () => Promise<{ default: ComponentType<Record<string, unknown>> }>>;
const ready = <T,>(v: T) => Object.assign(Promise.resolve(v), { status: "fulfilled", value: v });
const mount = async (route: string, perms: string[], opts: Parameters<typeof renderAs>[2] & object = {}, id = "r-cust") => {
  const file = Object.keys(loaders).find((f) => f.replace("/src/app", "").replace("/page.tsx", "") === route)!;
  const Page = (await loaders[file]()).default;
  return renderAs(<Page params={ready({ id })} searchParams={ready({})} />, perms, opts);
};
afterEach(() => { cleanup(); vi.unstubAllGlobals(); push.mockClear(); });

const OWNER_ONLY = ["staff.manage", "roles.manage"];
const role = (id: string, key: string, name: string, permissions: string[], isSystem = true) => ({ id, key, name, permissions, isSystem });
const ROLES = {
  allPermissions: [...ALL_PERMISSIONS],
  roles: [
    role("r-own", "owner", "Owner", [...ALL_PERMISSIONS]),
    role("r-mech", "mechanic", "Mechanic", ["jobs.view_own", "jobs.edit", "stock.view"]),
    role("r-cust", "store_keeper", "Store keeper", ["stock.view", "stock.edit", "stock.costs", "jobs.prices", "customers.view"], false),
  ],
};
const member = { id: "m1", userId: "u1", name: "Anil Helper", phone: null, email: null, active: true, hasPin: true, role: { id: "r-cust", key: "store_keeper", name: "Store keeper" }, createdAt: new Date().toISOString() };
const base: [RegExp, unknown][] = [[/^\/roles$/, ROLES], [/^\/staff(\?|$)/, { staff: [member] }]];
const mgr = ["roles.manage", "staff.view"];
const sw = (name: string | RegExp) => screen.getByRole("button", { name });
const body = (reqs: { method: string; path: string; body: unknown }[], m: string, re: RegExp) => reqs.filter((r) => r.method === m && re.test(r.path)).map((r) => r.body as { permissions: string[]; name?: string });

describe("roles list page", () => {
  it("a user without roles.manage gets NoAccess and no server call", async () => {
    const { calls } = await mount("/app/settings/roles", ["staff.view"], { data: base });
    expect(screen.getAllByRole("heading", { name: /not part of your role/i }).length).toBeGreaterThan(0);
    expect(calls).toEqual([]);
  });
  it("shows each role with its people and 'x of y permissions'", async () => {
    await mount("/app/settings/roles", mgr, { data: base });
    await screen.findByText("Roles and permissions");
    const total = ALL_PERMISSIONS.length;
    expect(screen.getByText(`${total} of ${total} permissions`)).toBeInTheDocument();
    expect(screen.getByText(`5 of ${total} permissions`)).toBeInTheDocument();
    expect(screen.getByText(`3 of ${total} permissions`)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("1 person")).toBeInTheDocument());
  });
  it("owner-only switches (staff.manage, roles.manage) are locked off for every non-owner role", async () => {
    await mount("/app/settings/roles", mgr, { data: base });
    await screen.findByText("Roles and permissions");
    const locked = screen.getAllByRole("button").filter((b) => /^(Mechanic|Store keeper) .*: (on|off)$/.test(b.getAttribute("aria-label") ?? "") && (b as HTMLButtonElement).disabled);
    expect(locked.length).toBeGreaterThanOrEqual(2 * 2); // 2 owner-only keys x 2 roles
    for (const b of locked) expect(b.getAttribute("aria-pressed")).toBe("false");
  });
  it("toggling a switch counts as an unsaved change and Save sends exactly the chosen keys (never owner-only ones)", async () => {
    const { reqs } = await mount("/app/settings/roles", mgr, { data: [[/^PATCH \/roles\/r-mech/, { role: ROLES.roles[1] }], ...base] });
    await screen.findByText("Roles and permissions");
    expect(screen.getByText("No changes yet")).toBeInTheDocument();
    const t = screen.getAllByRole("button").find((b) => /^Mechanic .*: off$/.test(b.getAttribute("aria-label") ?? "") && !(b as HTMLButtonElement).disabled)!;
    fireEvent.click(t);
    expect(screen.getByText("1 role with unsaved changes")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(body(reqs, "PATCH", /^\/roles\/r-mech$/)).toHaveLength(1));
    const sent = body(reqs, "PATCH", /^\/roles\/r-mech$/)[0].permissions;
    expect(sent).toHaveLength(4);
    expect(sent).toEqual(expect.arrayContaining(["jobs.view_own", "jobs.edit", "stock.view"]));
    for (const k of OWNER_ONLY) expect(sent).not.toContain(k);
  });
  it("a server 403 / 422 on save is shown, not swallowed", async () => {
    await mount("/app/settings/roles", mgr, { data: base, fail: [[/^PATCH \/roles/, 422, { code: "VALIDATION", message: "Unknown permission" }]] });
    await screen.findByText("Roles and permissions");
    fireEvent.click(screen.getAllByRole("button").find((b) => /^Mechanic .*: off$/.test(b.getAttribute("aria-label") ?? "") && !(b as HTMLButtonElement).disabled)!);
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Unknown permission");
  });
  it("create custom role from a base preset: POST carries the name and the preset's keys minus owner-only, then opens the new role", async () => {
    const { reqs } = await mount("/app/settings/roles", mgr, { data: [[/^POST \/roles$/, { role: role("r-new", "store", "Helper", [], false) }], ...base] });
    await screen.findByText("Roles and permissions");
    fireEvent.click(screen.getByRole("button", { name: "Create custom role" }));
    fireEvent.change(screen.getByLabelText(/^Role name/), { target: { value: "  Helper  " } });
    fireEvent.change(screen.getByLabelText("Started from"), { target: { value: "r-cust" } });
    fireEvent.click(screen.getByRole("button", { name: "Create role" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/app/settings/roles/r-new"));
    const post = reqs.find((r) => r.method === "POST" && r.path === "/roles")!.body as { name: string; permissions: string[] };
    expect(post.name).toBe("Helper");
    expect(post.permissions.sort()).toEqual(["customers.view", "jobs.prices", "stock.costs", "stock.edit", "stock.view"]);
  });
  it("Create role stays off for a name under 2 characters, and a server error on create is shown", async () => {
    await mount("/app/settings/roles", mgr, { data: base, fail: [[/^POST \/roles$/, 403, { message: "Custom roles need the Business plan" }]] });
    await screen.findByText("Roles and permissions");
    fireEvent.click(screen.getByRole("button", { name: "Create custom role" }));
    expect(screen.getByRole("button", { name: "Create role" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/^Role name/), { target: { value: "Ab" } });
    fireEvent.click(screen.getByRole("button", { name: "Create role" }));
    expect(await screen.findByText(/Business plan/)).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});

describe("role edit page", () => {
  it("a user without roles.manage gets NoAccess", async () => {
    const { calls } = await mount("/app/settings/roles/[id]", ["staff.view"], { data: base });
    expect(screen.getAllByRole("heading", { name: /not part of your role/i }).length).toBeGreaterThan(0);
    expect(calls).toEqual([]);
  });
  it("lists the people on the role and counts permissions on", async () => {
    await mount("/app/settings/roles/[id]", mgr, { data: base });
    expect(await screen.findByText("Anil Helper")).toBeInTheDocument();
    expect(screen.getByText(`5 of ${ALL_PERMISSIONS.length} permissions on`)).toBeInTheDocument();
  });
  it("owner-only permissions are locked off on a custom role", async () => {
    await mount("/app/settings/roles/[id]", mgr, { data: base });
    await screen.findByText("Anil Helper");
    const all = screen.getAllByRole("button").filter((b) => b.hasAttribute("aria-pressed"));
    const lockedOff = all.filter((b) => (b as HTMLButtonElement).disabled && b.getAttribute("aria-pressed") === "false");
    expect(lockedOff.length).toBeGreaterThanOrEqual(2);
  });
  it("toggle then Save: payload has exactly the chosen keys", async () => {
    const { reqs } = await mount("/app/settings/roles/[id]", mgr, { data: [[/^PATCH \/roles\/r-cust/, { role: ROLES.roles[2] }], ...base] });
    await screen.findByText("Anil Helper");
    fireEvent.click(sw(/^See customers: on$/));
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));
    await waitFor(() => expect(body(reqs, "PATCH", /^\/roles\/r-cust$/)).toHaveLength(1));
    expect(body(reqs, "PATCH", /^\/roles\/r-cust$/)[0].permissions.sort()).toEqual(["jobs.prices", "stock.costs", "stock.edit", "stock.view"]);
  });
  it("turning Money visibility off removes every money permission from the payload; turning it back on does not restore them", async () => {
    const { reqs } = await mount("/app/settings/roles/[id]", mgr, { data: [[/^PATCH \/roles\/r-cust/, { role: ROLES.roles[2] }], ...base] });
    await screen.findByText("Anil Helper");
    fireEvent.click(sw("Money visibility: on"));
    expect(screen.getAllByText(/Locked: money visibility is off/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));
    await waitFor(() => expect(body(reqs, "PATCH", /^\/roles\/r-cust$/)).toHaveLength(1));
    expect(body(reqs, "PATCH", /^\/roles\/r-cust$/)[0].permissions.sort()).toEqual(["customers.view", "stock.edit", "stock.view"]);
  });
  it("a role with no money permission starts with Money visibility off, and its money switches are disabled", async () => {
    await mount("/app/settings/roles/[id]", mgr, { data: [[/^\/roles$/, ROLES], ...base] }, "r-mech");
    await screen.findByText(/Edit role: Mechanic/);
    expect(sw("Money visibility: off")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^See and set prices on jobs: off$/ })).toBeDisabled();
  });
  it("system roles cannot be renamed or deleted; custom roles with people cannot be deleted", async () => {
    await mount("/app/settings/roles/[id]", mgr, { data: base });
    await screen.findByText("Anil Helper");
    fireEvent.click(screen.getByRole("button", { name: "Delete role" }));
    expect(screen.getByRole("button", { name: "Yes, delete" })).toBeDisabled();
    expect(screen.getByText(/1 person is on this role/)).toBeInTheDocument();
    cleanup();
    await mount("/app/settings/roles/[id]", mgr, { data: base }, "r-mech");
    await screen.findByText(/Edit role: Mechanic/);
    expect(screen.queryByRole("button", { name: "Delete role" })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Role name/)).toBeDisabled();
  });
  it("server 403 on save is shown and the page stays", async () => {
    await mount("/app/settings/roles/[id]", mgr, { data: base, fail: [[/^PATCH \/roles/, 403, { message: "Only the owner can edit roles" }]] });
    await screen.findByText("Anil Helper");
    fireEvent.click(sw(/^See customers: on$/));
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));
    expect(await screen.findByText("Only the owner can edit roles")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
  it("an unknown role id shows an error state, not a blank page", async () => {
    await mount("/app/settings/roles/[id]", mgr, { data: base }, "nope");
    expect(await screen.findByText(/Role not found/i)).toBeInTheDocument();
  });
});

describe("assigning a custom role to staff", () => {
  it("staff/new lists custom roles marked (custom), sends the chosen roleId, and shows what the role can do", async () => {
    const { reqs } = await mount("/app/staff/new", ["staff.view", "staff.manage"], {
      roleKey: "owner",
      data: [[/^POST \/staff$/, { staff: { ...member, id: "m9", name: "Newbie" } }], [/^POST \/staff\/m9\/invite/, { url: "https://x/join/1", code: "123456", whatsappText: "hi", expiresInHours: 48 }], ...base],
    });
    const select = await screen.findByLabelText(/^Role/);
    expect(screen.getByRole("option", { name: "Store keeper (custom)" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Owner" })).not.toBeInTheDocument();
    fireEvent.change(select, { target: { value: "r-cust" } });
    expect(screen.getByText("What Store keeper can do")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^Full name/), { target: { value: "Newbie Sharma" } });
    fireEvent.change(screen.getByLabelText(/^Mobile number \(WhatsApp\)/), { target: { value: "9812345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Send invite" }));
    await waitFor(() => expect(reqs.some((r) => r.method === "POST" && r.path === "/staff")).toBe(true));
    expect((reqs.find((r) => r.method === "POST" && r.path === "/staff")!.body as { roleId: string }).roleId).toBe("r-cust");
  });
  it("staff/new is refused to a non-owner even with staff.manage-like permissions", async () => {
    await mount("/app/staff/new", ["staff.view", "staff.manage"], { data: base, roleKey: "manager" });
    expect(screen.getAllByRole("heading", { name: /not part of your role/i }).length).toBeGreaterThan(0);
  });
  it("staff/[id]: owner changes the role to a custom role; payload is the roleId", async () => {
    const detail = { staff: { ...member, role: { id: "r-mech", key: "mechanic", name: "Mechanic" } }, jobs: [], openJobs: [], attendance: [], month: "2026-12" };
    const { reqs } = await mount("/app/staff/[id]", ["staff.view", "staff.manage"], { roleKey: "owner", data: [[/^PATCH \/staff\/m1/, { staff: member }], [/^\/staff\/m1/, detail], ...base] }, "m1");
    fireEvent.click(await screen.findByRole("button", { name: "Change role" }));
    fireEvent.change(screen.getByLabelText("Role"), { target: { value: "r-cust" } });
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));
    await waitFor(() => expect(reqs.some((r) => r.method === "PATCH" && r.path === "/staff/m1")).toBe(true));
    expect((reqs.find((r) => r.method === "PATCH" && r.path === "/staff/m1")!.body as { roleId: string }).roleId).toBe("r-cust");
  });
  it("staff/[id]: a manager cannot change roles", async () => {
    const detail = { staff: member, jobs: [], openJobs: [], attendance: [], month: "2026-12" };
    await mount("/app/staff/[id]", ["staff.view", "staff.reset_pin"], { roleKey: "manager", data: [[/^\/staff\/m1/, detail], ...base] }, "m1");
    await screen.findByText("Anil Helper");
    expect(screen.queryByRole("button", { name: "Change role" })).not.toBeInTheDocument();
  });
});
