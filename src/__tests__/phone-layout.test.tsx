import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");

describe("phone layout rules", () => {
  it("keeps fields at 16px on narrow screens so iOS does not zoom", () => {
    const css = src("app/globals.css");
    expect(css).toMatch(/@media \(max-width: 767px\)[\s\S]*font-size: 16px/);
  });
  it("bottom tab bar clears the home-indicator safe area and is hidden on desktop", () => {
    const shell = src("components/AppShell.tsx");
    expect(shell).toContain("env(safe-area-inset-bottom)");
    expect(shell).toMatch(/fixed inset-x-0 bottom-0[^"]*md:hidden/);
    expect(shell).toContain("min-h-[52px]");
  });
  it("gives 44px touch targets on phones only, and hides the tab bar while typing", () => {
    const css = src("app/globals.css");
    const phone = css.slice(css.indexOf("Phone tap targets"));
    expect(phone).toMatch(/@media \(max-width: 767px\) \{[\s\S]*min-height: 44px/);
    expect(phone).toMatch(/body:has\(textarea:focus[\s\S]*nav\[data-tabbar\] \{ display: none; \}/);
    expect(src("components/AppShell.tsx")).toContain("<nav data-tabbar");
    expect(src("app/layout.tsx")).toContain('interactiveWidget: "resizes-content"');
  });
  it("top bar stays on one row on a phone and hides the keyboard hint", () => {
    const top = src("components/shell/Topbar.tsx");
    expect(top).toContain("flex items-center gap-2 border-b border-line bg-white px-4 md:flex-wrap");
    expect(top).toMatch(/<kbd className="hidden [^"]*md:inline/);
  });
  it("working hours stack and the invoice table scrolls inside the page on a phone", () => {
    expect(src("app/app/settings/booking/page.tsx")).toContain("grid-cols-2 items-center gap-2.5 sm:grid-cols-[56px_1fr_1fr_70px]");
    expect(src("app/app/bills/[id]/print/page.tsx")).toContain("overflow-x-auto print:overflow-visible");
  });
  it("job card paper fits a phone, report boxes stack, and names in lists are easy to tap", () => {
    const paper = src("app/app/jobs/[id]/print/page.tsx");
    expect(paper).toContain("px-4 py-6 md:px-16 md:py-14");
    expect(paper).toContain("overflow-x-auto print:overflow-visible");
    expect(src("components/reports.tsx")).toContain("flex-[1_1_320px]");
    expect(src("app/globals.css")).toContain(".kx-name { padding-block: 11px; margin-block: -11px; }");
    expect(src("app/app/staff/page.tsx")).toContain("kx-name");
  });
  it("viewport covers the notch so safe-area insets are real", () => {
    expect(src("app/layout.tsx")).toContain('viewportFit: "cover"');
  });
  it("phone numeric fields use tel + inputMode numeric", () => {
    const f = src("components/phone/PhNewJob.tsx");
    expect((f.match(/type="tel" inputMode="numeric"/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
