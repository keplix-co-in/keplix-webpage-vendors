import { tk } from "@/lib/i18n";
/** The four stages of a job, the same on the job card, Today and the Jobs board. */
export const STAGES = [tk("Check-in"), tk("Estimate & work"), tk("Bill"), tk("Handover")] as const;
export type Stage = (typeof STAGES)[number];

export function stageOf(j: { status: string; billed?: boolean }): Stage {
  if (j.status === "delivered" || j.billed) return "Handover";
  if (j.status === "received") return "Check-in";
  return j.status === "ready" ? "Bill" : "Estimate & work";
}

/** A job card opens the screen of the stage the job is in. Bill and handover are for people who make bills. */
export function jobHref(j: { id: string; status: string; billed?: boolean }, canBill: boolean): string {
  const stage = stageOf(j); const base = `/app/jobs/${j.id}`;
  if (stage === "Check-in") return `${base}/checkin`;
  if (stage === "Bill" && canBill) return `${base}/bill`;
  if (stage === "Handover" && canBill) return `${base}/handover`;
  return base;
}
