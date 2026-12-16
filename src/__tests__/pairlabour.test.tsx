import { describe, expect, it } from "vitest";
import { pairLabour } from "@/lib/jobflow";

describe("a part and its labour are one row", () => {
  it("pairs each labour line once", () => {
    const line = (id: string, kind: string, name: string) => ({ id, kind, name });
    const rows = pairLabour([line("p1", "part", "Oil"), line("a", "labour", "Labour: Oil"), line("p2", "part", "Oil"), line("x", "labour", "Wash")]);
    expect(rows.map((r) => [r.l.id, r.lab?.id])).toEqual([["p1", "a"], ["p2", undefined], ["x", undefined]]);
  });
});
