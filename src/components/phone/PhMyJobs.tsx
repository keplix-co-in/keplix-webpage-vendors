"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { Plate, carName, jobNo } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { PH_CARD, PhChip, PhDenied, PhEmpty, PhFilters, PhSearch, PhTitle, type PH_CHIP } from "./index";

/** Ph-MyJobs: "Jobs" for the counter, "My jobs" for mechanics. Search by plate, four status filters, one card per car. */
const LABEL: Record<string, [string, keyof typeof PH_CHIP]> = { received: [tk("Received"), "grey"], inspecting: [tk("Received"), "grey"], estimate_sent: [tk("Waiting"), "amber"], approved: [tk("Approved"), "blue"], in_progress: [tk("In work"), "blue"], qc: [tk("In work"), "blue"], ready: [tk("Ready"), "green"], delivered: [tk("Delivered"), "green"] };
const FILTER: Record<string, string[]> = { Waiting: ["estimate_sent"], "In work": ["approved", "in_progress", "qc"], Ready: ["ready"] };

export function PhMyJobs() {
  const tr = useT();
  const can = useCan();
  const allowed = can(["jobs.view_all", "jobs.view_own"]);
  const isMech = !can("jobs.view_all") && can("jobs.view_own");
  const q = useQuery({ queryKey: ["jobs", "all"], queryFn: () => api.jobs(), enabled: allowed });
  const [f, setF] = useState("All"); const [s, setS] = useState("");
  const open = useMemo(() => (q.data ?? []).filter((j) => j.status !== "delivered" && j.status !== "cancelled"), [q.data]);
  const list = open.filter((j) => (f === "All" || FILTER[f]?.includes(j.status)) && (!s.trim() || (j.vehicle?.plate ?? "").replace(/\s/g, "").toLowerCase().includes(s.replace(/\s/g, "").toLowerCase())));
  if (!allowed) return <PhDenied text={tr("Jobs are for the garage counter and mechanics. Ask the owner if you need it. Roles are set in Staff and roles.")} />;
  return (
    <div className="flex flex-col gap-4">
      <PhTitle title={isMech ? tr("My jobs") : tr("Jobs")} sub={isMech ? open.length === 1 ? tr("1 car is given to you today.") : tr("{a} cars are given to you today.", { a: open.length }) : tr("{a} car{b} in the garage. Tap one to open it.", { a: open.length, b: open.length === 1 ? "" : "s" })} />
      <div className="flex flex-col gap-3.5">
        <PhSearch label={tr("Search by plate")} placeholder={tr("Search by plate, e.g. HR 26")} value={s} onChange={setS} />
        <PhFilters label={tr("Filter by status")} options={[tk("All"), tk("Waiting"), tk("In work"), tk("Ready")]} value={f} onChange={setF} />
        <div className="flex flex-col gap-2.5">
          {list.map((j) => { const [t, tone] = LABEL[j.status] ?? [tk("Received"), "grey"]; return (
            <Link key={j.id} href={`/app/jobs/${j.id}`} className={`${PH_CARD} min-h-11 !gap-2 !px-3.5 !py-3`}>
              <div className="flex items-center justify-between"><Plate plate={j.vehicle?.plate} size="sm" /><PhChip tone={tone}>{t}</PhChip></div>
              <div className="flex items-baseline justify-between gap-2"><span className="text-[15px] font-[650]">{carName(j.vehicle)}</span><span className="font-mono text-xs text-muted">{jobNo(j.number)}</span></div>
              <div className="flex justify-between gap-2 text-[13px] text-ink-2"><span>{j.complaint}</span><span className="flex-none font-[650] tabular-nums">{j.estimatePaise && can("jobs.prices") ? formatPaise(j.estimatePaise) : ""}</span></div>
              <span className="text-xs text-muted">{tr("Mechanic:")} {j.assignedTo?.name ?? tr("not given")}</span>
            </Link>); })}
          {q.isSuccess && list.length === 0 && <PhEmpty>{tr("No cars match.")}</PhEmpty>}
        </div>
      </div>
    </div>
  );
}
