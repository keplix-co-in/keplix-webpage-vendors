/** The four stages of a job, the same on the job card, Today and the Jobs board. */
export const STAGES = ["Check-in", "Estimate & work", "Bill", "Handover"] as const;
export type Stage = (typeof STAGES)[number];

export function stageOf(j: { status: string; billed?: boolean }): Stage {
  if (j.status === "delivered" || j.billed) return "Handover";
  if (j.status === "received" || j.status === "inspecting") return "Check-in";
  return j.status === "ready" ? "Bill" : "Estimate & work";
}
