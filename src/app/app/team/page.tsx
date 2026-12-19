"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { team2, type TeamRow } from "@/lib/team2";
import { useCan, useMe } from "@/hooks/useMe";
import { formatPaise } from "@/lib/money";
import { Avatar, DataTable, ErrorState, Loading, NoAccess, PageHeader, StatTile, TileGrid } from "@/components/ui";

const CELL: Record<string, string> = { present: "bg-[#d8f3e1] text-[#135c32]", absent: "bg-bad-soft text-bad-ink", half: "bg-[#fdf0c8] text-[#7a4b05]", leave: "bg-[#dde8fd] text-[#1d3f99]", weekoff: "bg-[#f2efe8] text-[#5f594f]" };
const CODE: Record<string, string> = { present: "P", absent: "A", half: "H", leave: "L", weekoff: "WO" };
const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", timeZone: "UTC" });
const dm = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" });

/** Team and attendance board: this week's work and attendance. Owner and Manager; salary advances for the owner only. */
export default function Team() {
  const me = useMe();
  const owner = me.data?.role.key === "owner";
  const can = useCan();
  // the server needs jobs.view_all AND attendance.view (owner has both); ask for nothing otherwise
  const allowed = can("jobs.view_all") && can("attendance.view");
  const q = useQuery({ queryKey: ["team-overview"], queryFn: () => team2.team(), enabled: !me.isLoading && allowed });
  if (me.isLoading) return <Loading />;
  if (!allowed) return <NoAccess need="View the team page" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (q.error) return q.error instanceof Error && /FORBIDDEN|permission/i.test(q.error.message) ? <NoAccess need="View the team page" person={me.data?.user.name} role={me.data?.role.name} /> : <ErrorState what="the team page" error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data!;
  const jobs = d.rows.reduce((s, r) => s + r.jobs, 0), hours = Math.round(d.rows.reduce((s, r) => s + r.hours, 0) * 10) / 10, quick = d.rows.reduce((s, r) => s + r.quick, 0);
  const present = d.rows.reduce((s, r) => s + r.attendance.filter((a) => a === "present").length, 0);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Team and attendance" subtitle={`How each person is doing this week, and who came to work. ${dm(d.from)} to ${dm(d.to)}.`}>
        <Link href="/app/attendance" className="text-sm font-semibold underline">Open the register</Link>
      </PageHeader>
      <TileGrid>
        <StatTile label="Jobs done" value={jobs} note="This week" />
        <StatTile label="Hours on jobs" value={`${hours} h`} note="Labour hours on delivered jobs" />
        <StatTile label="Quick jobs" value={quick} note={`Of ${jobs} jobs, the rest were full jobs`} />
        <StatTile label="Days present" value={present} note="Across everyone on the team" />
      </TileGrid>
      <section className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-sans text-[17px] font-[650]">Work done, {day(d.from)} to {day(d.to)}</h2><span className="text-[13px] text-muted">Hours are job hours billed, not shop hours.</span></div>
        <DataTable<TeamRow> label="Work done" min={640} rows={d.rows} rowKey={(r) => r.membershipId} empty="No mechanics yet."
          cols={[
            { header: "Person", w: "minmax(0,1.5fr)", cell: (r) => <span className="flex items-center gap-2.5"><Avatar name={r.name} size={30} /><span className="flex flex-col"><Link href={`/app/staff/${r.membershipId}`} className="font-semibold underline">{r.name}</Link><span className="text-[13px] text-muted">{r.role}</span></span></span> },
            { header: "Jobs done", right: true, w: "90px", cell: (r) => r.jobs },
            { header: "Hours on jobs", right: true, w: "110px", cell: (r) => `${r.hours} h` },
            { header: "Quick jobs", right: true, w: "100px", cell: (r) => `${r.quick} quick` },
            { header: "Now working on", w: "minmax(0,1.6fr)", cell: (r) => (r.now ? <Link href="/app/jobs" className="underline">J-{r.now.number} {r.now.title}</Link> : <span className="text-muted">Free</span>) },
          ]} />
        <span className="text-[13px] text-muted">A quick job is one screen for small work (puncture, bulb). Full jobs go through New job, Estimate, Bill and Handover. A mechanic can be picked for either kind on New job.</span>
      </section>
      <section className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-sans text-[17px] font-[650]">Attendance this week</h2><span className="text-[13px] text-muted">P present · A absent · H half day</span></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm"><thead><tr className="text-left text-xs uppercase text-ink-2"><th className="py-2">Mechanic</th>{d.days.map((x) => <th key={x} className="py-2 text-center">{day(x)}</th>)}<th className="py-2 text-right">Days</th></tr></thead>
          <tbody>{d.rows.map((r) => <tr key={r.membershipId} className="border-t border-line-soft"><td className="py-2 font-semibold">{r.name}</td>{r.attendance.map((a, i) => <td key={i} className="py-2 text-center"><span className={`inline-block min-w-8 rounded-md px-1.5 py-0.5 text-[13px] font-bold ${CELL[a ?? ""] ?? "bg-[#f2efe8] text-[#5f594f]"}`}>{a ? CODE[a] : "-"}</span></td>)}<td className="py-2 text-right tabular-nums">{r.attendance.filter((a) => a === "present").length + r.attendance.filter((a) => a === "half").length * 0.5}</td></tr>)}</tbody></table></div>
        <span className="text-[13px] text-muted">Sunday is the weekly off. Days fill in as each day is marked.</span>
      </section>
      {owner && d.advances && (
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]">
          <h2 className="font-sans text-[17px] font-[650]">Salary advance taken</h2>
          {d.advances.length === 0 ? <span className="text-sm text-ink-2">No advances this month.</span> : d.advances.map((a) => <div key={a.id} className="flex justify-between text-[15px]"><span>{a.name} · {dm(a.takenOn)}</span><b className="tabular-nums">{formatPaise(a.amountPaise)}</b></div>)}
          <span className="text-[13px] text-muted">Advances are taken off the next salary. Only the owner sees this.</span>
        </section>
      )}
      <p className="text-[13px] text-muted">Owner sees everything here. Manager sees jobs, hours and attendance, but not salary. Mechanics do not see this page.</p>
    </div>
  );
}
