"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useRange } from "@/components/DateRange";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate } from "@/lib/dates";
import { RSection, RTile, RTiles, ReportHead, downloadCsv, dur } from "@/components/reports";
import { Avatar, DataTable, ErrorState, Loading, NoAccess } from "@/components/ui";

/** Staff report: jobs and days present for each mechanic. No money at all, so the Manager can open it (Owner and Manager only). */
export default function StaffReport() {
  const can = useCan(); const me = useMe();
  const { from, to, picker } = useRange();
  const allowed = can("attendance.manage");
  const q = useQuery({ queryKey: ["report", "staff", from, to], queryFn: () => api.staffReport({ from, to }), enabled: allowed });
  if (!allowed) return <NoAccess need="Staff report" person={me.data?.user.name} role={me.data?.role.name} />;
  const r = q.data; const t = r?.totals;
  const max = Math.max(1, ...(r?.rows.map((m) => m.total) ?? []));
  const top = r?.rows[0];
  const csv = r ? () => downloadCsv(`staff-${from}-${to}`, [["Mechanic", "Full", "Quick", "Total", "Days present", "Days marked"], ...r.rows.map((m) => [m.name, m.full, m.quick, m.total, m.daysPresent, m.daysMarked])]) : undefined;
  return (
    <div className="flex flex-col gap-6">
      <ReportHead title="Staff report" subtitle={`How many jobs each mechanic did, how long they took, and who was at work. ${fmtDate(from)} to ${fmtDate(to)}.`} csv={csv}>
        <Link href="/app/team" className="inline-flex min-h-11 items-center rounded-xl border border-line-strong px-4 text-[15px] font-semibold">Open attendance</Link>
      </ReportHead>
      {picker}
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="the staff report" error={q.error} onRetry={() => q.refetch()} />}
      {r && t && (
        <>
          <RTiles>
            <RTile k="Jobs done" v={t.done} note={`By ${t.mechanics} mechanics`} />
            <RTile k="Average per mechanic" v={t.perMechanic} note="Jobs in these dates" />
            <RTile k="Full jobs" v={t.full} note={t.full ? `Average ${dur(t.avgFullDays, 0)}` : undefined} />
            <RTile k="Quick jobs" v={t.quick} note={t.quick ? `Average ${dur(0, t.avgQuickMins)}` : undefined} />
            <RTile k="Days present" v={t.daysPresent} note={t.attendancePct == null ? "No attendance marked" : `of ${t.daysMarked} marked, ${t.attendancePct}% attendance`} />
          </RTiles>
          <RSection id="b-h" title="Jobs done by each mechanic">
            {r.rows.length === 0 ? <p className="text-sm text-ink-2">No mechanics yet.</p> : r.rows.map((m) => (
              <div key={m.membershipId} className="flex items-center gap-3 text-sm"><span className="flex w-40 items-center gap-2"><Avatar name={m.name} size={26} />{m.name}</span><span className="h-2.5 flex-1 rounded-full bg-chip"><span className="block h-full rounded-full bg-accent" style={{ width: `${(m.total / max) * 100}%` }} /></span><b className="w-8 text-right tabular-nums">{m.total}</b></div>))}
            {top && top.total > 0 && <span className="text-[13px] text-muted">{top.name} did the most jobs in these dates.</span>}
          </RSection>
          <RSection id="p-h" title="Per mechanic">
            <DataTable label="Per mechanic" min={620} rows={r.rows} rowKey={(m) => m.membershipId} empty="No mechanics yet."
              cols={[{ header: "Mechanic", w: "minmax(0,1.4fr)", cell: (m) => m.name }, { header: "Full", right: true, w: "70px", cell: (m) => m.full }, { header: "Quick", right: true, w: "70px", cell: (m) => m.quick }, { header: "Total", right: true, w: "70px", cell: (m) => <b>{m.total}</b> }, { header: "Avg full job", right: true, w: "120px", cell: (m) => (m.full ? dur(m.avgFullDays, 0) : "—") }, { header: "Days present", right: true, w: "130px", cell: (m) => `${m.daysPresent} of ${m.daysMarked}` }]} />
            <span className="text-[13px] text-muted">Days come from the <Link href="/app/team" className="underline">Attendance register</Link>. A job counts for the mechanic picked on New job. This page has no money, so the Manager can open it.</span>
          </RSection>
        </>
      )}
    </div>
  );
}
