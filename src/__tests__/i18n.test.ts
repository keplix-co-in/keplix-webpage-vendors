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
