import { describe, expect, it } from "vitest";
import { translate } from "@/lib/i18n";
import { HI } from "@/lib/hi";
import { NAV, NAV_GROUPS } from "@/lib/permissions";

describe("Hindi", () => {
  it("translates known text, fills values and keeps unknown text in English", () => {
    expect(translate("hi", "Today")).toBe("आज");
    expect(translate("en", "Today")).toBe("Today");
    expect(translate("hi", "{n} cars", { n: 3 })).toBe("3 गाड़ियाँ");
    expect(translate("hi", "Not in the list")).toBe("Not in the list");
  });
  it("covers the whole side menu", () => {
    expect([...NAV_GROUPS, ...NAV.map((n) => n.label)].filter((x) => !HI[x])).toEqual([]);
  });
});

it("has Hindi for every fixed sentence passed to tr() on the translated screens", async () => {
  const { readFileSync } = await import("node:fs");
  const missing: string[] = [];
  for (const f of ["today/page", "more/page", "settings/page", "settings/account/page"]) {
    const src = readFileSync(`src/app/app/${f}.tsx`, "utf8");
    for (const m of src.matchAll(/\btr\("((?:[^"\\]|\\.)*)"/g)) if (!HI[m[1]!] && !["{n} h"].includes(m[1]!)) missing.push(m[1]!);
  }
  expect([...new Set(missing)]).toEqual([]);
});
