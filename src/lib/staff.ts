import type { Staff } from "@/lib/api";

/** Staff row status: deactivated, invited (no PIN yet) or active. */
export const staffStatus = (s: Staff) => (!s.active ? { l: "Deactivated", t: "bad" as const } : s.hasPin ? { l: "Active", t: "done" as const } : { l: "Invited", t: "estimate" as const });
