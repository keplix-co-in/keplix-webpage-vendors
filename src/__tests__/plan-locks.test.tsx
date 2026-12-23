import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { PlanEnded, PlanLocked } from "@/components/PlanLocked";
import { loginLimit, onTrial, pageLock, planFor, planTitle } from "@/lib/plans";
import { HI } from "@/lib/hi";
import { HI_PLANS } from "@/lib/hiPlans";
import { MODULE_LABEL } from "@/lib/plans";

const FREE = ["work", "finance", "attendance"]; // Workshop Starter
const FULL = ["work", "finance", "stock", "grow", "reports", "attendance", "payroll"];

describe("plan locks on screens", () => {
  it("locks the pages of modules the plan does not have", () => {
    for (const p of ["/app/parts", "/app/purchases", "/app/reviews", "/app/payroll", "/app/reports/sales"]) {
      expect(pageLock(p, FREE), p).not.toBeNull();
      expect(pageLock(p, FULL), p).toBeNull();
    }
    for (const p of ["/app/today", "/app/team", "/app/jobs", "/app/bills", "/app/export", "/app/staff", "/app/catalogue", "/app/customers"]) expect(pageLock(p, FREE), p).toBeNull();
  });
  it("keeps saved records open to view, closes worked-out pages", () => {
    expect(pageLock("/app/parts", FREE)?.closed).toBe(false);
    expect(pageLock("/app/reports", FREE)?.closed).toBe(true);
    expect(pageLock("/app/reminders", FREE)?.closed).toBe(true);
    expect(pageLock("/app/parts", undefined)).toBeNull();
  });
  it("names the plan and the login limit", () => {
    expect([planFor("attendance"), planFor("stock"), planFor("reports")]).toEqual(["Workshop Starter", "Workshop Pro", "Workshop Pro"]);
    expect(["free", "starter", "business"].map((plan) => loginLimit({ plan }))).toEqual([5, 5, null]);
  });
  it("treats a running trial as everything, and an ended one as no plan", () => {
    const now = Date.parse("2027-01-10T00:00:00Z");
    const running = { plan: "free", trialEndsAt: "2027-01-11T00:00:00Z" }, over = { plan: "free", trialEndsAt: "2027-01-10T00:00:00Z" };
    expect([onTrial(running, now), planTitle(running, now), loginLimit(running, now)]).toEqual([true, "Free trial", null]);
    expect([onTrial(over, now), planTitle(over, now), loginLimit(over, now)]).toEqual([false, "No plan", 5]);
    expect([onTrial(undefined, now), planTitle(undefined, now)]).toEqual([false, ""]);
  });
  it("tells everyone the plan has ended, and only the owner gets the link", () => {
    const { unmount } = render(<PlanEnded owner />);
    expect(screen.getByRole("status")).toHaveTextContent("Your saved records are safe and open");
    expect(screen.getByRole("link", { name: "See plans" })).toHaveAttribute("href", "/app/settings/plan");
    unmount();
    render(<PlanEnded owner={false} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Ask the owner to choose a plan.")).toBeInTheDocument();
  });
  it("gives only the owner the Plan link", () => {
    const { unmount } = render(<PlanLocked module="reports" owner />);
    expect(screen.getByRole("link", { name: "See plans" })).toHaveAttribute("href", "/app/settings/plan");
    unmount();
    render(<PlanLocked module="stock" owner={false} viewOnly />);
    expect(screen.queryByRole("link")).toBeNull();
  });
  it("has Hindi for every new line", () => {
    expect([...Object.values(MODULE_LABEL), ...Object.keys(HI_PLANS)].filter((k) => !HI[k])).toEqual([]);
  });
  it("has Hindi for every fixed line on the plan and staff screens", async () => {
    const { readFileSync } = await import("node:fs");
    const missing: string[] = [];
    for (const f of ["components/PlanLocked.tsx", "app/app/settings/plan/page.tsx", "app/app/settings/limit-reached/page.tsx", "app/app/staff/page.tsx", "app/app/staff/new/page.tsx"]) {
      for (const m of readFileSync(`src/${f}`, "utf8").matchAll(/\btr\("((?:[^"\\]|\\.)*)"/g)) if (!HI[m[1]!]) missing.push(m[1]!);
    }
    expect([...new Set(missing)]).toEqual([]);
  });
});
