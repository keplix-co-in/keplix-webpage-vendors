import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The phone "New job" screen had no way to reach Quick job until a car was found (owner, 2026-12-21).
describe("phone new job", () => {
  const src = readFileSync("src/components/phone/PhNewJob.tsx", "utf8");
  it("shows the Full job / Quick job switch, only to people who can make a bill", () => {
    expect(src).toContain('can("bills.create") && <JobTypeTabs quick={false} />');
  });
});
