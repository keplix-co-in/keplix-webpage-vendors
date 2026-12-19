"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useRange } from "@/components/DateRange";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate } from "@/lib/dates";
import { RSection, RTile, RTiles, ReportHead, downloadCsv, dur, pct } from "@/components/reports";
import { DataTable, ErrorState, Loading, NoAccess } from "@/components/ui";

const STATUS: Record<string, string> = { received: "Check-in", inspecting: "Estimate & work", estimate_sent: "Estimate & work", approved: "Estimate & work", in_progress: "Estimate & work", ready: "Handover", qc: "Handover" };

/** Jobs report: how many jobs closed, where open ones stand, quick against full, by mechanic. No money, so the Manager can open it. */
export default function JobsReport() {
  const can = useCan(); const me = useMe();
  const { from, to, picker } = useRange();
  const allowed = can(["reports.view", "jobs.view_all"]);
  const q = useQuery({ queryKey: ["report", "jobs", from, to], queryFn: () => api.jobsReport({ from, to }), enabled: allowed });
  if (!allowed) return <NoAccess need="Jobs report" person={me.data?.user.name} role={me.data?.role.name} />;
  const r = q.data;
  const maxWeek = Math.max(1, ...(r?.weeks.map((w) => w.jobs) ?? []));
  const open = new Map<string, number>();
  for (const o of r?.openByStatus ?? []) open.set(STATUS[o.status] ?? "Bill", (open.get(STATUS[o.status] ?? "Bill") ?? 0) + o.jobs);
  const statusRows = r ? [["Closed", r.done], ...open.entries()] as [string, number][] : [];
  const total = statusRows.reduce((s, [, n]) => s + n, 0);
  const csv = r ? () => downloadCsv(`jobs-${from}-${to}`, [["Mechanic", "Full", "Quick", "Total", "Days present", "Days marked"], ...r.mechanics.map((m) => [m.name, m.full, m.quick, m.total, m.daysPresent, m.daysMarked])]) : undefined;
  return (
    <div className="flex flex-col gap-6">
      <ReportHead title="Jobs & mechanics" subtitle={`How many jobs came in, where they stand, which mechanic did them, how long they took and who was at work. ${fmtDate(from)} to ${fmtDate(to)}.`} csv={csv} />
      {picker}
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="the jobs report" error={q.error} onRetry={() => q.refetch()} />}
      {r && (
        <>
          <RTiles>
            <RTile k="Jobs done" v={r.done} note={`${r.done >= r.prevDone ? "+" : "−"}${Math.abs(r.done - r.prevDone)} vs the period before`} tone={r.done >= r.prevDone ? "good" : "bad"} />
            <RTile k="Still open" v={r.open} note="Not closed yet" />
            <RTile k="Full jobs" v={r.full} note={`${pct(r.full, r.done)} of jobs done`} />
            <RTile k="Quick jobs" v={r.quick} note={`${pct(r.quick, r.done)} of jobs done`} />
            <RTile k="Average time" v={r.full ? dur(r.avgFullDays, r.avgFullMins) : "—"} note={r.quick ? `Full job. Quick job: ${dur(0, r.avgQuickMins)}` : "Full job"} />
          </RTiles>
          <div className="flex flex-wrap items-start gap-5">
            <RSection id="w-h" title="Jobs done each week">
              <div role="img" aria-label={`Jobs done each week. ${r.weeks.map((w) => `${w.label}: ${w.jobs}`).join(", ")}`} className="flex h-[170px] items-end gap-2">
                {r.weeks.map((w) => <div key={w.label} className="flex flex-1 flex-col items-center gap-1"><span className="text-[13px] font-semibold">{w.jobs}</span><div className="w-full rounded-t" style={{ height: `${Math.max(2, (w.jobs / maxWeek) * 120)}px`, background: w === r.bestWeek ? "#c2410c" : "#d4cec2" }} /><span className="text-[11px] text-muted">{w.label}</span></div>)}
              </div>
              {r.bestWeek && r.bestWeek.jobs > 0 && <span className="text-[13px] text-muted">Best week was {r.bestWeek.label} with {r.bestWeek.jobs} jobs.</span>}
            </RSection>
            <RSection id="s-h" title="Jobs by status">
              {total === 0 ? <p className="text-sm text-ink-2">No jobs yet.</p> : statusRows.map(([k, n]) => <div key={k} className="flex justify-between text-sm"><span>{k} ({n})</span><span className="font-semibold tabular-nums">{pct(n, total)}</span></div>)}
              <span className="text-[13px] text-muted">A job closes after its bill is paid or put on Udhaar. Open jobs are on the <Link href="/app/jobs" className="underline">Jobs board</Link>.</span>
            </RSection>
          </div>
          <RSection id="k-h" title="Quick job and full job">
            <DataTable label="Quick and full" min={520} rows={[{ k: "Full job (4 steps)", n: r.full, avg: dur(r.avgFullDays, r.avgFullMins), top: dur(r.longestFullDays, r.longestFullMins) }, { k: "Quick job (1 screen)", n: r.quick, avg: dur(0, r.avgQuickMins), top: dur(0, r.longestQuickMins) }]} rowKey={(x) => x.k}
              cols={[{ header: "Kind", cell: (x) => x.k }, { header: "Jobs", right: true, w: "80px", cell: (x) => x.n }, { header: "Average time", right: true, w: "130px", cell: (x) => (x.n ? x.avg : "—") }, { header: "Longest", right: true, w: "120px", cell: (x) => (x.n ? x.top : "—") }]} />
            <span className="text-[13px] text-muted">A quick job is one screen for small work such as a puncture or a bulb. Time runs from opening the job to its bill.</span>
          </RSection>
          <RSection id="m-h" title="By mechanic">
            <DataTable label="By mechanic" min={680} rows={r.mechanics} rowKey={(m) => m.membershipId} empty="No jobs closed in these dates."
              cols={[{ header: "Mechanic", w: "minmax(0,1.4fr)", cell: (m) => m.name }, { header: "Full", right: true, w: "70px", cell: (m) => m.full }, { header: "Quick", right: true, w: "70px", cell: (m) => m.quick }, { header: "Total", right: true, w: "70px", cell: (m) => <b>{m.total}</b> }, { header: "Avg full job", right: true, w: "120px", cell: (m) => (m.full ? dur(m.avgFullDays, m.avgFullMins) : "—") }, { header: "Days present", right: true, w: "120px", cell: (m) => (m.daysMarked ? `${m.daysPresent} of ${m.daysMarked}` : "—") }]} />
            <span className="text-[13px] text-muted">The mechanic is the one picked on New job. Days present come from the <Link href="/app/attendance" className="underline">Attendance</Link> register. Jobs are counted on the day they close.</span>
          </RSection>
        </>
      )}
    </div>
  );
}
