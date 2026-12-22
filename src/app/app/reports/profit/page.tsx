"use client";
import { useT } from "@/lib/i18n";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { team2, type ProfitRow } from "@/lib/team2";
import { useMe } from "@/hooks/useMe";
import { formatPaise } from "@/lib/money";
import { DataTable, ErrorState, Loading, NoAccess, PageHeader, PlateChip } from "@/components/ui";
import { RSection, RTile, RTiles } from "@/components/reports";

/** Profit per job: owner only. Billed (before GST) minus parts cost minus mechanic time. */
export default function ProfitPerJob() {
  const tr = useT();
  const me = useMe(); const owner = me.data?.role.key === "owner" && (me.data?.permissions ?? []).includes("money.view"); // owner AND money.view, same as the server
  const q = useQuery({ queryKey: ["profit-per-job"], queryFn: team2.profit, enabled: owner });
  const [low, setLow] = useState(false);
  if (me.isLoading) return <Loading />;
  if (!owner) return <NoAccess need={tr("View profit per job")} person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorState what={tr("profit per job")} error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data; const rows = low ? d.rows.filter((r) => r.low) : d.rows;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={tr("Profit per job")} subtitle={tr("Only you see this. Billed amount minus parts and mechanic time, job by job.")}><Link href="/app/reports" className="text-sm font-semibold underline">{tr("All reports")}</Link></PageHeader>
      <RTiles>
        <RTile k={tr("Billed (last jobs)")} v={formatPaise(d.totals.billedPaise)} note={tr("{a} of {b} closed jobs with known costs", { a: d.totals.knownCount, b: d.rows.length })} />
        <RTile k={tr("Profit kept")} v={formatPaise(d.totals.profitPaise)} note={tr("{a}% margin", { a: d.totals.marginPct })} tone={d.totals.marginPct >= d.lowMarginPct ? "good" : "bad"} />
        {d.totals.missingCount > 0 && <RTile k={tr("Cost missing")} v={d.totals.missingCount} note={tr("A part has no buying price, so left out")} tone="bad" />}
        <RTile k={tr("Below {a}% margin", { a: d.lowMarginPct })} v={d.totals.lowCount} note={tr("Worth a second look")} tone={d.totals.lowCount ? "bad" : "good"} />
      </RTiles>
      {d.insights.length > 0 && <RSection id="in-h" title={tr("What your jobs are telling you")}>{d.insights.map((i) => <div key={i.title} className="flex flex-col"><span className="font-semibold">{i.title}</span><span className="text-sm text-ink-2">{i.detail}</span></div>)}</RSection>}
      <RSection id="pj-h" title={tr("Latest 10 closed jobs")}>
        <div className="flex gap-2">{[[tr("All"), false], [tr("Below {a}%", { a: d.lowMarginPct }), true]].map(([l, v]) => <button key={String(l)} type="button" aria-pressed={low === v} onClick={() => setLow(v as boolean)} className={`h-9 rounded-full border px-3.5 text-sm font-semibold ${low === v ? "border-ink bg-ink text-paper" : "border-line-strong bg-white"}`}>{l as string}</button>)}</div>
        <DataTable<ProfitRow> label={tr("Profit per job")} min={800} rows={rows} rowKey={(r) => r.jobId} empty={tr("No closed jobs yet.")}
          cols={[
            { header: "Job", w: "90px", cell: (r) => <Link href={`/app/jobs/${r.jobId}`} className="font-semibold underline">J-{r.number}</Link> },
            { header: "Car", w: "minmax(0,1.8fr)", cell: (r) => <span className="flex flex-col"><PlateChip plate={r.plate} /><span className="text-[13px] text-muted">{r.car} · {r.type}</span></span> },
            { header: "Billed", right: true, w: "100px", cell: (r) => formatPaise(r.billedPaise) },
            { header: "Parts cost", right: true, w: "100px", cell: (r) => (r.costMissing ? <span className="text-[13px] font-semibold text-bad-ink">{tr("Cost missing")}</span> : formatPaise(r.partsCostPaise)) },
            { header: "Mechanic time", right: true, w: "120px", cell: (r) => <span>{formatPaise(r.mechanicTimePaise)}<span className="block text-[13px] text-muted">{r.hours} h</span></span> },
            { header: "Profit", right: true, w: "100px", cell: (r) => (r.costMissing ? "—" : <b>{formatPaise(r.profitPaise)}</b>) },
            { header: "Margin", right: true, w: "110px", cell: (r) => (r.costMissing ? "—" : <span className={r.low ? "font-semibold text-bad-ink" : ""}>{r.marginPct}%{r.low ? " · low" : ""}</span>) },
          ]} />
        <span className="text-[13px] text-muted">{tr("Billed is before GST. Mechanic time is hours × the mechanic's hourly rate worked out from their salary on the staff page. Below {a}% margin is flagged. A job whose part has no buying price shows “Cost missing” and is left out of the totals: add the price in Stock.", { a: d.lowMarginPct })}</span>
      </RSection>
    </div>
  );
}
