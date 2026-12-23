// What each plan unlocks, for the screens. The server is the authority (garage-os-backend src/rbac/plans.ts): /me sends the
// garage's modules, and every write of a locked module is refused there too.
import { tk } from "@/lib/i18n";

export type Module = "work" | "finance" | "stock" | "grow" | "reports" | "attendance" | "payroll";

export const PLAN_NAMES: Record<string, string> = { free: "No plan", starter: "Workshop Starter", business: "Workshop Pro" };

type PlanState = { plan?: string; trialEndsAt?: string | null };
/** The free trial gives everything in Workshop Pro. */
export const onTrial = (g: PlanState | undefined, now = Date.now()) => !!g?.trialEndsAt && new Date(g.trialEndsAt).getTime() > now;
/** What the garage is on right now, in words. */
export const planTitle = (g: PlanState | undefined, now = Date.now()) => (onTrial(g, now) ? tk("Free trial") : PLAN_NAMES[g?.plan ?? ""] ?? "");
/** Staff logins besides the owner; null = no limit. */
export const loginLimit = (g: PlanState | undefined, now = Date.now()): number | null => (g?.plan === "business" || onTrial(g, now) ? null : 5);

const PAGES: [RegExp, Module][] = [
  [/^\/app\/(parts|purchases|suppliers)(\/|$)/, "stock"],
  [/^\/app\/(reminders|reviews|complaints|customers\/groups)(\/|$)/, "grow"],
  [/^\/app\/reports(\/|$)/, "reports"],
  [/^\/app\/(attendance|team)(\/|$)/, "attendance"],
  [/^\/app\/(payroll|incentives)(\/|$)/, "payroll"],
];
/** Pages with nothing saved to look at (worked out on the spot, or only for creating). Everything else stays open to view. */
const CLOSED = /^\/app\/(reports|reminders|customers\/groups|parts\/new)(\/|$)/;

/** `modules` missing = an older server that does not send them: show everything and let the server decide. */
export const isLocked = (modules: readonly string[] | undefined, m: Module) => !!modules && !modules.includes(m);

export function pageLock(path: string, modules: readonly string[] | undefined): { module: Module; closed: boolean } | null {
  const hit = PAGES.find(([re]) => re.test(path));
  return hit && isLocked(modules, hit[1]) ? { module: hit[1], closed: CLOSED.test(path) } : null;
}

/** The cheapest plan that has the module. */
export const planFor = (m: Module) => (m === "work" || m === "finance" || m === "attendance" ? "Workshop Starter" : "Workshop Pro");

export const MODULE_LABEL: Record<Module, string> = {
  work: tk("Work: job cards, customers, appointments"),
  finance: tk("Finance: bills, payments, dues, closing the day"),
  stock: tk("Stock, purchases and suppliers"),
  grow: tk("Grow: service reminders, reviews, complaints"),
  reports: tk("Reports"),
  attendance: tk("Staff attendance"),
  payroll: tk("Salary, advances, incentives"),
};
