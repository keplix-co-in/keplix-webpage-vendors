import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { PlanLocked } from "@/components/PlanLocked";
import { loginLimit, pageLock, planFor } from "@/lib/plans";
import { HI } from "@/lib/hi";
import { HI_PLANS } from "@/lib/hiPlans";
import { MODULE_LABEL } from "@/lib/plans";

const FREE = ["work", "finance"];
const FULL = ["work", "finance", "stock", "grow", "reports", "attendance", "payroll"];

describe("plan locks on screens", () => {
  it("locks the pages of modules the plan does not have", () => {
    for (const p of ["/app/parts", "/app/purchases", "/app/reviews", "/app/payroll", "/app/team", "/app/reports/sales"]) {
      expect(pageLock(p, FREE), p).not.toBeNull();
      expect(pageLock(p, FULL), p).toBeNull();
    }
    for (const p of ["/app/today", "/app/jobs", "/app/bills", "/app/export", "/app/staff", "/app/catalogue", "/app/customers"]) expect(pageLock(p, FREE), p).toBeNull();
  });
  it("keeps saved records open to view, closes worked-out pages", () => {
    expect(pageLock("/app/parts", FREE)?.closed).toBe(false);
    expect(pageLock("/app/reports", FREE)?.closed).toBe(true);
    expect(pageLock("/app/reminders", FREE)?.closed).toBe(true);
    expect(pageLock("/app/parts", undefined)).toBeNull();
  });
  it("names the plan and the login limit", () => {
    expect([planFor("stock"), planFor("reports")]).toEqual(["Basic", "Full"]);
    expect([loginLimit("free"), loginLimit("starter"), loginLimit("business")]).toEqual([5, 5, null]);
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
