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
    expect(phone).toMatch(/body:has\(textarea:focus[\s\S]*nav\[aria-label="Tabs"\] \{ display: none; \}/);
    expect(src("components/AppShell.tsx")).toContain('aria-label="Tabs"');
    expect(src("app/layout.tsx")).toContain('interactiveWidget: "resizes-content"');
  });
  it("viewport covers the notch so safe-area insets are real", () => {
    expect(src("app/layout.tsx")).toContain('viewportFit: "cover"');
  });
  it("phone numeric fields use tel + inputMode numeric", () => {
    const f = src("components/phone/PhNewJob.tsx");
    expect((f.match(/type="tel" inputMode="numeric"/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
