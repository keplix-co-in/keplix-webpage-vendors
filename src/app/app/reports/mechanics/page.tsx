"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { team2, monthName, type MechRow } from "@/lib/team2";
import { useMe } from "@/hooks/useMe";
import { monthIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Avatar, DataTable, ErrorState, Loading, NoAccess, PageHeader, StatTile, TileGrid } from "@/components/ui";

/** Mechanic report: owner only. Jobs, hours present vs billed, efficiency, comebacks, revenue. */
export default function MechanicReport() {
  const me = useMe(); const month = monthIST();
  const owner = me.data?.role.key === "owner";
  const q = useQuery({ queryKey: ["mechanic-report", month], queryFn: () => team2.mechanics(month), enabled: owner });
  if (me.isLoading) return <Loading />;
  if (!owner) return <NoAccess need="View the mechanic report" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorState what="the mechanic report" error={q.error} onRetry={() => q.refetch()} />;
  const t = q.data.totals;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Mechanic report, ${monthName(month)}`} subtitle="How much work each mechanic got through, and how well the hours were used." />
      <TileGrid>
        <StatTile label="Jobs done" value={t.jobs} note={`${q.data.rows.length} mechanics, ${monthName(month)}`} />
        <StatTile label="Average efficiency" value={t.avgEfficiencyPct == null ? "—" : `${t.avgEfficiencyPct}%`} note="Billed hours over hours present" />
        <StatTile label="Comebacks" value={t.comebacks} note={`Of ${t.jobs} jobs, ${t.comebackPct}%`} />
        <StatTile label="Labour + parts billed" value={formatPaise(t.revenuePaise)} note="Owner only" />
      </TileGrid>
      <section className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-sans text-[17px] font-[650]">Per mechanic</h2><span className="text-[13px] text-muted">Present hours = days present × 9 h shop day</span></div>
        <DataTable<MechRow> label="Per mechanic" min={780} rows={q.data.rows} rowKey={(r) => r.membershipId} empty="No mechanics yet."
          cols={[
            { header: "Mechanic", w: "minmax(0,1.5fr)", cell: (r) => <span className="flex items-center gap-2.5"><Avatar name={r.name} size={30} /><Link href={`/app/staff/${r.membershipId}`} className="font-semibold underline">{r.name}</Link></span> },
            { header: "Jobs", right: true, w: "60px", cell: (r) => r.jobs },
            { header: "Hours present", right: true, w: "110px", cell: (r) => `${r.presentHours} h` },
            { header: "Hours billed", right: true, w: "100px", cell: (r) => `${r.billedHours} h` },
            { header: "Efficiency", w: "130px", cell: (r) => (r.efficiencyPct == null ? "—" : <span className="flex items-center gap-2"><span className="h-2 w-16 overflow-hidden rounded-full bg-chip"><span className="block h-full" style={{ width: `${Math.min(r.efficiencyPct, 100)}%`, background: r.efficiencyPct >= 70 ? "#15803d" : "#b45309" }} /></span>{r.efficiencyPct}%</span>) },
            { header: "Comebacks", w: "100px", cell: (r) => <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${r.comebacks ? "bg-bad-soft text-bad-ink" : "bg-[#d8f3e1] text-[#135c32]"}`}>{r.comebacks ? `${r.comebacks} back` : "None"}</span> },
            { header: "Avg rating", w: "110px", cell: () => <span className="text-[13px] text-muted">No reviews yet</span> },
            { header: "Revenue", right: true, w: "110px", cell: (r) => formatPaise(r.revenuePaise) },
          ]} />
        <span className="text-[13px] text-muted">Hours billed are the labour hours quoted on that mechanic&apos;s finished jobs. Efficiency under 60% usually means waiting for parts or approvals, not slow work. <Link href="/app/workload" className="font-semibold underline">Open workload</Link> to see why. A comeback is a car that returned within 15 days for the same problem.</span>
      </section>
      <p className="text-[13px] text-muted">Owner only. Revenue, hours billed and comebacks are money-linked, so Manager, Accountant and Mechanic never receive them from the server.</p>
    </div>
  );
}
