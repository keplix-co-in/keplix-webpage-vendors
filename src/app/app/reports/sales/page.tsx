"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useRange } from "@/components/DateRange";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { RSection, RTile, RTiles, ReportHead, ShareBar, change, downloadCsv } from "@/components/reports";
import { DataTable, ErrorState, Loading, NoAccess } from "@/components/ui";

const MODE: Record<string, string> = { upi: "UPI", cash: "Cash", card: "Card", bank: "Bank" };
const COLORS = ["#c2410c", "#17140f", "#1d3f99", "#b3ab9e"];
const day = (d: string) => new Date(`${d}T00:00:00Z`).getTime();

export default function SalesReport() {
  const can = useCan(); const me = useMe();
  const { from, to, picker } = useRange();
  const q = useQuery({ queryKey: ["report", "sales", from, to], queryFn: () => api.salesReport({ from, to }), enabled: can("reports.view") });
  // The period right before this one, same length, for the comparison table.
  const len = Math.round((day(to) - day(from)) / 86_400_000) + 1;
  const pTo = new Date(day(from) - 86_400_000).toISOString().slice(0, 10);
  const pFrom = new Date(day(from) - len * 86_400_000).toISOString().slice(0, 10);
  const prev = useQuery({ queryKey: ["report", "sales", pFrom, pTo], queryFn: () => api.salesReport({ from: pFrom, to: pTo }), enabled: can("reports.view") });
  if (!can("reports.view")) return <NoAccess need="Sales report" person={me.data?.user.name} role={me.data?.role.name} />;
  const r = q.data; const p = prev.data;
  const maxDay = r ? Math.max(1, ...r.perDay.map((d) => d.billedPaise)) : 1;
  const peak = r?.perDay.reduce((a, d) => (d.billedPaise > (a?.billedPaise ?? -1) ? d : a), undefined as undefined | (typeof r.perDay)[number]);
  const modeTotal = r ? r.byMode.reduce((s, m) => s + m.amountPaise, 0) : 0;
  return (
    <div className="flex flex-col gap-6">
      <ReportHead title="Sales report" subtitle={`What you billed and collected between two dates. ${fmtDate(from)} to ${fmtDate(to)}.`}
        csv={r ? () => downloadCsv(`sales-${from}-${to}`, [["Date", "Bills", "Billed", "Collected"], ...r.perDay.map((d) => [d.date, d.bills, d.billedPaise / 100, d.collectedPaise / 100])]) : undefined} />
      {picker}
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="the sales report" error={q.error} onRetry={() => q.refetch()} />}
      {r && (
        <>
          <RTiles>
            <RTile k="Billed" v={formatPaise(r.billedPaise)} note={p ? `${change(r.billedPaise, p.billedPaise)} vs previous ${len} days` : undefined} tone={p && r.billedPaise >= p.billedPaise ? "good" : "bad"} />
            <RTile k="Collected" v={formatPaise(r.collectedPaise)} note={r.billedPaise ? `${Math.round((r.collectedPaise / r.billedPaise) * 1000) / 10}% of billed` : undefined} />
            <RTile k="Jobs done" v={r.jobs} note={p ? `${r.jobs >= p.jobs ? "+" : "−"}${Math.abs(r.jobs - p.jobs)} vs previous ${len} days` : undefined} tone={p && r.jobs >= p.jobs ? "good" : "bad"} />
            <RTile k="Average bill" v={formatPaise(r.avgBillPaise)} note={p ? `${change(r.avgBillPaise, p.avgBillPaise)} vs previous ${len} days` : undefined} tone={p && r.avgBillPaise >= p.avgBillPaise ? "good" : "bad"} />
          </RTiles>
          <div className="flex flex-wrap items-start gap-5">
            <RSection id="bd-h" title="Billed each day">
              {r.perDay.length === 0 ? <p className="text-sm text-ink-2">No bills in these dates.</p> : (
                <div className="flex h-40 items-end gap-1 overflow-x-auto" role="img" aria-label="Billed each day">
                  {r.perDay.map((d) => <div key={d.date} title={`${fmtDate(d.date)}: ${formatPaise(d.billedPaise)}`} className="flex min-w-3 flex-1 flex-col items-center gap-1"><div className="w-full rounded-t bg-accent" style={{ height: `${Math.max(2, (d.billedPaise / maxDay) * 120)}px` }} /><span className="text-[11px] text-muted">{new Date(`${d.date}T00:00:00Z`).getUTCDate()}</span></div>)}
                </div>
              )}
              {peak && <span className="text-[13px] text-muted">Best day was {fmtDate(peak.date)} with {formatPaise(peak.billedPaise)}. Totals include GST.</span>}
            </RSection>
            <RSection id="hp-h" title="How it was paid">
              {r.byMode.length === 0 ? <p className="text-sm text-ink-2">No payments in these dates.</p> : <ShareBar parts={r.byMode.map((m, i) => ({ label: MODE[m.method] ?? m.method, paise: m.amountPaise, color: COLORS[i % COLORS.length] }))} />}
              <div className="flex justify-between border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>Collected</span><span className="tabular-nums">{formatPaise(modeTotal)}</span></div>
              <span className="text-[13px] text-muted">UPI goes straight to the garage. Garage OS takes ₹0. See who owes you in <Link href="/app/reports/udhaar" className="underline">Udhaar ageing</Link>.</span>
            </RSection>
          </div>
          <div className="flex flex-wrap items-start gap-5">
            <RSection id="lp-h" title="Labour and parts">
              <ShareBar parts={[{ label: "Labour", paise: r.labourPaise, color: "#c2410c" }, { label: "Parts", paise: r.partsPaise, color: "#17140f" }]} />
              <span className="text-[13px] text-muted">Labour is what your mechanics earn you. Parts detail is in <Link href="/app/reports/parts" className="underline">Parts sales</Link>.</span>
            </RSection>
            {p && (
              <RSection id="cm-h" title="Compared with the period before">
                <DataTable label="Comparison" min={420} rows={[
                  { k: "Billed", a: formatPaise(p.billedPaise), b: formatPaise(r.billedPaise), d: change(r.billedPaise, p.billedPaise) },
                  { k: "Collected", a: formatPaise(p.collectedPaise), b: formatPaise(r.collectedPaise), d: change(r.collectedPaise, p.collectedPaise) },
                  { k: "Jobs", a: String(p.jobs), b: String(r.jobs), d: change(r.jobs, p.jobs) },
                  { k: "Average bill", a: formatPaise(p.avgBillPaise), b: formatPaise(r.avgBillPaise), d: change(r.avgBillPaise, p.avgBillPaise) },
                ]} rowKey={(x) => x.k} cols={[
                  { header: "Measure", cell: (x) => x.k }, { header: `${fmtDate(pFrom)} to ${fmtDate(pTo)}`, right: true, cell: (x) => x.a },
                  { header: "These dates", right: true, cell: (x) => x.b }, { header: "Change", right: true, cell: (x) => <b>{x.d}</b> },
                ]} />
                <span className="text-[13px] text-muted">Change the dates above and everything on this page updates.</span>
              </RSection>
            )}
          </div>
        </>
      )}
    </div>
  );
}
