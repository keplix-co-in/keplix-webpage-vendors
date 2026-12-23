"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useRange } from "@/components/DateRange";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate } from "@/lib/dates";
import { RSection, RTile, RTiles, ReportHead, downloadCsv, dur, pct } from "@/components/reports";
import { DataTable, ErrorState, Loading, NoAccess } from "@/components/ui";

const STATUS: Record<string, string> = { received: tk("Check-in"), inspecting: tk("Estimate & work"), estimate_sent: tk("Estimate & work"), approved: tk("Estimate & work"), in_progress: tk("Estimate & work"), ready: tk("Handover"), qc: tk("Handover") };

/** Jobs report: how many jobs closed, where open ones stand, quick against full, by mechanic. No money, so the Manager can open it. */
export default function JobsReport() {
  const tr = useT();
  const can = useCan(); const me = useMe();
  const { from, to, picker } = useRange();
  const allowed = can(["reports.view", "jobs.view_all"]);
  const q = useQuery({ queryKey: ["report", "jobs", from, to], queryFn: () => api.jobsReport({ from, to }), enabled: allowed });
  if (!allowed) return <NoAccess need={tr("Jobs report")} person={me.data?.user.name} role={me.data?.role.name} />;
  const r = q.data;
  const maxWeek = Math.max(1, ...(r?.weeks.map((w) => w.jobs) ?? []));
  const open = new Map<string, number>();
  for (const o of r?.openByStatus ?? []) open.set(STATUS[o.status] ?? tk("Bill"), (open.get(STATUS[o.status] ?? "Bill") ?? 0) + o.jobs);
  const statusRows = r ? [[tk("Closed"), r.done], ...open.entries()] as [string, number][] : [];
  const total = statusRows.reduce((s, [, n]) => s + n, 0);
  const csv = r ? () => downloadCsv(`jobs-${from}-${to}`, [["Mechanic", "Full", "Quick", "Total", "Days present", "Days marked"], ...r.mechanics.map((m) => [m.name, m.full, m.quick, m.total, m.daysPresent, m.daysMarked])]) : undefined;
  return (
    <div className="flex flex-col gap-6">
      <ReportHead title={tr("Jobs & mechanics")} subtitle={tr("How many jobs came in, where they stand, which mechanic did them, how long they took and who was at work. {a} to {b}.", { a: fmtDate(from), b: fmtDate(to) })} csv={csv} />
      {picker}
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what={tr("the jobs report")} error={q.error} onRetry={() => q.refetch()} />}
      {r && (
        <>
          <RTiles>
            <RTile k={tr("Jobs done")} v={r.done} note={tr("{a}{b} vs the period before", { a: r.done >= r.prevDone ? "+" : "−", b: Math.abs(r.done - r.prevDone) })} tone={r.done >= r.prevDone ? "good" : "bad"} />
            <RTile k={tr("Still open")} v={r.open} note={tr("Not closed yet")} />
            <RTile k={tr("Full jobs")} v={r.full} note={tr("{a} of jobs done", { a: pct(r.full, r.done) })} />
            <RTile k={tr("Quick jobs")} v={r.quick} note={tr("{a} of jobs done", { a: pct(r.quick, r.done) })} />
            <RTile k={tr("Average time")} v={r.full ? dur(r.avgFullDays, r.avgFullMins, tr) : "—"} note={r.quick ? tr("Full job. Quick job: {a}", { a: dur(0, r.avgQuickMins, tr) }) : tr("Full job")} />
          </RTiles>
          <div className="flex flex-wrap items-start gap-5">
            <RSection id="w-h" title={tr("Jobs done each week")}>
              <div role="img" aria-label={`${tr("Jobs done each week.")} ${r.weeks.map((w) => `${w.label}: ${w.jobs}`).join(", ")}`} className="flex h-[170px] items-end gap-2">
                {r.weeks.map((w) => <div key={w.label} className="flex flex-1 flex-col items-center gap-1"><span className="text-[13px] font-semibold">{w.jobs}</span><div className="w-full rounded-t" style={{ height: `${Math.max(2, (w.jobs / maxWeek) * 120)}px`, background: w === r.bestWeek ? "#c2410c" : "#d4cec2" }} /><span className="text-[11px] text-muted">{w.label}</span></div>)}
              </div>
              {r.bestWeek && r.bestWeek.jobs > 0 && <span className="text-[13px] text-muted">{tr("Best week was {a} with {b} jobs.", { a: r.bestWeek.label, b: r.bestWeek.jobs })}</span>}
            </RSection>
            <RSection id="s-h" title={tr("Jobs by status")}>
              {total === 0 ? <p className="text-sm text-ink-2">{tr("No jobs yet.")}</p> : statusRows.map(([k, n]) => <div key={k} className="flex justify-between text-sm"><span>{tr(k)} ({n})</span><span className="font-semibold tabular-nums">{pct(n, total)}</span></div>)}
              <span className="text-[13px] text-muted">{tr("A job closes after its bill is paid or marked pay later. Open jobs are on the")} <Link href="/app/jobs" className="underline">{tr("Jobs board")}</Link>.</span>
            </RSection>
          </div>
          <RSection id="k-h" title={tr("Quick job and full job")}>
            <DataTable label={tr("Quick and full")} min={520} rows={[{ k: tk("Full job (4 steps)"), n: r.full, avg: dur(r.avgFullDays, r.avgFullMins, tr), top: dur(r.longestFullDays, r.longestFullMins, tr) }, { k: tk("Quick job (1 screen)"), n: r.quick, avg: dur(0, r.avgQuickMins, tr), top: dur(0, r.longestQuickMins, tr) }]} rowKey={(x) => x.k}
              cols={[{ header: "Kind", cell: (x) => tr(x.k) }, { header: "Jobs", right: true, w: "80px", cell: (x) => x.n }, { header: "Average time", right: true, w: "130px", cell: (x) => (x.n ? x.avg : "—") }, { header: "Longest", right: true, w: "120px", cell: (x) => (x.n ? x.top : "—") }]} />
            <span className="text-[13px] text-muted">{tr("A quick job is one screen for small work such as a puncture or a bulb. Time runs from opening the job to its bill.")}</span>
          </RSection>
          <RSection id="m-h" title={tr("By mechanic")}>
            <DataTable label={tr("By mechanic")} min={680} rows={r.mechanics} rowKey={(m) => m.membershipId} empty={tr("No jobs closed in these dates.")}
              cols={[{ header: "Mechanic", w: "minmax(0,1.4fr)", cell: (m) => m.name }, { header: "Full", right: true, w: "70px", cell: (m) => m.full }, { header: "Quick", right: true, w: "70px", cell: (m) => m.quick }, { header: "Total", right: true, w: "70px", cell: (m) => <b>{m.total}</b> }, { header: "Avg full job", right: true, w: "120px", cell: (m) => (m.full ? dur(m.avgFullDays, m.avgFullMins, tr) : "—") }, { header: "Days present", right: true, w: "120px", cell: (m) => (m.daysMarked ? tr("{a} of {b}", { a: m.daysPresent, b: m.daysMarked }) : "—") }]} />
            <span className="text-[13px] text-muted">{tr("The mechanic is the one picked on New job. Days present come from the")} <Link href="/app/attendance" className="underline">{tr("Attendance")}</Link> {tr("register. Jobs are counted on the day they close.")}</span>
          </RSection>
        </>
      )}
    </div>
  );
}
