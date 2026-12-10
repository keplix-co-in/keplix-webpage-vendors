import type { JobStatus } from "./api";

/** Next status button(s) for each state; one click to move forward. */
export const NEXT: Record<string, { to: JobStatus; label: string }[]> = {
  received: [{ to: "inspecting", label: "Start inspection" }],
  inspecting: [{ to: "estimate_sent", label: "Send estimate" }],
  estimate_sent: [{ to: "approved", label: "Customer approved" }],
  approved: [{ to: "in_progress", label: "Start work" }],
  in_progress: [{ to: "qc", label: "Send to QC" }],
  qc: [{ to: "ready", label: "Mark ready" }],
  ready: [{ to: "delivered", label: "Deliver" }],
};
