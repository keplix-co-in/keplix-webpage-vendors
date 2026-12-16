import { describe, expect, it } from "vitest";
import { jobHref, stageOf } from "@/lib/stages";
import { STEP_ROUTES } from "@/lib/steps";

describe("each job step opens its own screen", () => {
  it("links every step tab", () => {
    expect(Object.keys(STEP_ROUTES).map((k) => STEP_ROUTES[k]!("a"))).toEqual(["/app/jobs/a/checkin", "/app/jobs/a", "/app/jobs/a/bill", "/app/jobs/a/handover"]);
  });
  it("opens a job card on the screen of its stage", () => {
    expect(jobHref({ id: "a", status: "received" }, true)).toBe("/app/jobs/a/checkin");
    expect(jobHref({ id: "a", status: "inspecting" }, true)).toBe("/app/jobs/a");
    expect(jobHref({ id: "a", status: "ready" }, true)).toBe("/app/jobs/a/bill");
    expect(jobHref({ id: "a", status: "delivered" }, true)).toBe("/app/jobs/a/handover");
    expect(jobHref({ id: "a", status: "ready" }, false)).toBe("/app/jobs/a");
    expect(stageOf({ status: "inspecting" })).toBe("Estimate & work");
  });
});
