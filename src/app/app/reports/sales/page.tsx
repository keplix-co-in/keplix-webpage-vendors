"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { SalesExtra } from "@/lib/team";
import { useRange } from "@/components/DateRange";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { RSection, RTile, RTiles, ReportHead, ShareBar, change, downloadCsv, pct } from "@/components/reports";
import { DataTable, ErrorState, Loading, NoAccess } from "@/components/ui";

const MODE: Record<string, string> = { upi: "UPI", cash: "Cash", card: "Card", bank: "Bank" };
const day = (d: string) => new Date(`${d}T00:00:00Z`).getTime();
const monthOf = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" });
const isFullMonth = (from: string, to: string) => from.slice(0, 7) === to.slice(0, 7) && from.endsWith("-01") && new Date(day(to) + 86400000).getUTCDate() === 1;
const delta = (cur: number, prev: number) => (cur >= prev ? "good" as const : "bad" as const);

/** Sales report: billed and collected between two dates, day by day, how it was paid, labour vs parts, top services, and the period before. */
export default function SalesReport() {
  const can = useCan(); const me = useMe();
  const { from, to, picker } = useRange();
  const q = useQuery({ queryKey: ["report", "sales", from, to], queryFn: () => api.salesReport({ from, to }) as Promise<Awaited<ReturnType<typeof api.salesReport>> & SalesExtra>, enabled: can("reports.view") });
  if (!can("reports.view")) return <NoAccess need="Sales & GST" person={me.data?.user.name} role={me.data?.role.name} />;
  const r = q.data; const p = r?.prev;
  const len = Math.round((day(to) - day(from)) / 86_400_000) + 1;
  const prevName = p ? ((isFullMonth(p.from, p.to) || p.from.endsWith("-01")) ? monthOf(p.from) : `the ${len} days before`) : "";
  const thisName = isFullMonth(from, to) ? monthOf(from) : "These dates";
  const maxDay = r ? Math.max(1, ...r.perDay.map((d) => d.billedPaise)) : 1;
  const peak = r?.perDay.reduce((a, d) => (d.billedPaise > (a?.billedPaise ?? -1) ? d : a), undefined as undefined | (typeof r.perDay)[number]);
  const modes = r ? r.byMode.map((m) => ({ label: MODE[m.method] ?? m.method, paise: m.amountPaise })) : [];
  const COL = ["#c2410c", "#17140f", "#1d3f99", "#b3ab9e"];
  const paid = r ? [...modes.map((m, i) => ({ ...m, color: COL[i % 3]! })), ...(r.unpaidPaise > 0 ? [{ label: "Udhaar, not paid yet", paise: r.unpaidPaise, color: "#b3ab9e" }] : [])] : [];
  const topMax = r?.topServices[0]?.amountPaise ?? 1;
  const labourPartsTotal = r ? r.labourPaise + r.partsPaise : 0;
  const csv = r ? () => downloadCsv(`sales-${from}-${to}`, [["Date", "Bills", "Billed", "Collected"], ...r.perDay.map((d) => [d.date, d.bills, d.billedPaise / 100, d.collectedPaise / 100])]) : undefined;
  return (
    <div className="flex flex-col gap-6">
      <ReportHead title="Sales & GST" subtitle={`What you billed and collected between two dates. ${fmtDate(from)} to ${fmtDate(to)}.`} csv={csv}><Link href="/app/export" className="inline-flex min-h-11 items-center rounded-xl border border-line-strong px-4 text-[15px] font-semibold">Export for CA / Tally</Link></ReportHead>
      {picker}
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="the sales report" error={q.error} onRetry={() => q.refetch()} />}
      {r && p && (
        <>
          <RTiles>
            <RTile k="Billed" v={formatPaise(r.billedPaise)} note={`${change(r.billedPaise, p.billedPaise)} vs ${prevName}`} tone={delta(r.billedPaise, p.billedPaise)} />
            <RTile k="Collected" v={formatPaise(r.collectedPaise)} note={r.billedPaise ? `${pct(r.collectedPaise, r.billedPaise)} of billed` : undefined} />
            <RTile k="Jobs done" v={r.jobs} note={`${r.jobs >= p.jobs ? "+" : "−"}${Math.abs(r.jobs - p.jobs)} vs ${prevName}`} tone={delta(r.jobs, p.jobs)} />
            <RTile k="Average bill" v={formatPaise(r.avgBillPaise)} note={`${change(r.avgBillPaise, p.avgBillPaise)} vs ${prevName}`} tone={delta(r.avgBillPaise, p.avgBillPaise)} />
            <RTile k="GST collected" v={formatPaise(r.taxPaise)} note="CGST and SGST together" />
            <RTile k="Udhaar given" v={formatPaise(r.unpaidPaise)} note={r.billedPaise ? `${pct(r.unpaidPaise, r.billedPaise)} of billed` : undefined} tone={r.unpaidPaise > 0 ? "bad" : undefined} />
          </RTiles>
          <div className="flex flex-wrap items-start gap-5">
            <RSection id="d-h" title="Billed each day">
              {r.perDay.length === 0 ? <p className="text-sm text-ink-2">No bills in these dates.</p> : (
                <div role="img" aria-label={`Bar chart of the amount billed each day from ${fmtDate(from)} to ${fmtDate(to)}.${peak ? ` Best day ${fmtDate(peak.date)}.` : ""}`} className="flex h-[190px] items-end gap-1 overflow-x-auto pt-2">
                  {r.perDay.map((d) => (
                    <div key={d.date} title={`${fmtDate(d.date)}: ${formatPaise(d.billedPaise)}`} className="flex min-w-3 flex-1 flex-col items-center gap-1">
                      <div className="w-full rounded-t" style={{ height: `${Math.max(2, (d.billedPaise / maxDay) * 150)}px`, background: d === peak ? "#c2410c" : "#d4cec2" }} />
                      <span className="h-3.5 text-[11px] text-muted">{new Date(`${d.date}T00:00:00Z`).getUTCDate() % 5 === 0 || d.date.endsWith("-01") ? new Date(`${d.date}T00:00:00Z`).getUTCDate() : ""}</span>
                    </div>))}
                </div>
              )}
              {peak && <span className="text-[13px] text-muted">Best day was {fmtDate(peak.date)} at {formatPaise(peak.billedPaise)}. Sundays are quieter. Totals include GST.</span>}
            </RSection>
            <RSection id="m-h" title="How it was paid">
              {paid.length === 0 ? <p className="text-sm text-ink-2">No payments in these dates.</p> : <ShareBar parts={paid} />}
              <div className="flex justify-between border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>Billed</span><span className="tabular-nums">{formatPaise(r.billedPaise)}</span></div>
              <span className="text-[13px] text-muted">UPI went straight to {me.data?.garage.upiId ?? "your UPI ID"}. KEPLIX took ₹0. See who owes you in <Link href="/app/reports/udhaar" className="underline">Udhaar ageing</Link>.</span>
            </RSection>
          </div>
          <div className="flex flex-wrap items-start gap-5">
            <RSection id="c-h" title="Labour and parts">
              <ShareBar parts={[{ label: "Labour", paise: r.labourPaise, color: "#c2410c" }, { label: "Parts", paise: r.partsPaise, color: "#17140f" }, { label: "GST", paise: r.taxPaise, color: "#b3ab9e" }]} />
              <div className="flex justify-between border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>Billed with GST</span><span className="tabular-nums">{formatPaise(labourPartsTotal + r.taxPaise)}</span></div>
              <span className="text-[13px] text-muted">Labour is what your mechanics earn you. GST is the grey slice, and the part of the bill that goes to the government, not to you.</span>
            </RSection>
            <RSection id="s-h" title="Top services">
              {r.topServices.length === 0 ? <p className="text-sm text-ink-2">No labour billed in these dates.</p> : (
                <DataTable label="Top services" min={520} rows={r.topServices} rowKey={(s) => s.name} cols={[
                  { header: "Service", w: "minmax(0,1.6fr)", cell: (s) => s.name }, { header: "Jobs", w: "70px", right: true, cell: (s) => s.jobs },
                  { header: "Billed", w: "110px", right: true, cell: (s) => formatPaise(s.amountPaise) }, { header: "Avg per job", w: "110px", right: true, cell: (s) => formatPaise(Math.round(s.amountPaise / Math.max(1, s.jobs))) },
                  { header: "Share", w: "minmax(0,1fr)", cell: (s) => <span className="block h-2.5 rounded-full bg-chip"><span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round((s.amountPaise / topMax) * 100)}%` }} /></span> },
                ]} />
              )}
            </RSection>
          </div>
          <RSection id="x-h" title={`Compared with ${prevName}`}>
            <DataTable label="Comparison" min={520} rows={[
              { k: "Billed (with GST)", a: formatPaise(p.billedPaise), b: formatPaise(r.billedPaise), d: change(r.billedPaise, p.billedPaise), up: r.billedPaise >= p.billedPaise },
              { k: "Collected", a: formatPaise(p.collectedPaise), b: formatPaise(r.collectedPaise), d: change(r.collectedPaise, p.collectedPaise), up: r.collectedPaise >= p.collectedPaise },
              { k: "Jobs", a: String(p.jobs), b: String(r.jobs), d: change(r.jobs, p.jobs), up: r.jobs >= p.jobs },
              { k: "Average bill", a: formatPaise(p.avgBillPaise), b: formatPaise(r.avgBillPaise), d: change(r.avgBillPaise, p.avgBillPaise), up: r.avgBillPaise >= p.avgBillPaise },
            ]} rowKey={(x) => x.k} cols={[
              { header: "Measure", cell: (x) => x.k }, { header: prevName === "the " + len + " days before" ? "Before" : monthOf(p.from), right: true, cell: (x) => x.a },
              { header: thisName, right: true, cell: (x) => x.b }, { header: "Change", right: true, cell: (x) => <b className={x.up ? "text-money-in" : "text-bad"}>{x.d}</b> },
            ]} />
            <span className="text-[13px] text-muted">Change the dates above and everything on this page updates.</span>
          </RSection>
        </>
      )}
    </div>
  );
}
