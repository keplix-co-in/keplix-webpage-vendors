import type { Staff } from "@/lib/api";

/** Staff row status: deactivated, invited (no PIN yet) or active. */
export const staffStatus = (s: Staff) => (!s.active ? { l: "Deactivated", t: "bad" as const } : s.hasPin ? { l: "Active", t: "done" as const } : { l: "Invited", t: "estimate" as const });

/** Who can be picked for a job: the same people the Workload board calls mechanics (own jobs only, not the counter). */
export const canTakeJobs = (s: Staff) => {
  if (!s.active) return false;
  const p = (s.role as { permissions?: string[] }).permissions;
  return p ? p.includes("jobs.view_own") && !p.includes("jobs.view_all") : s.role.key === "mechanic";
};
