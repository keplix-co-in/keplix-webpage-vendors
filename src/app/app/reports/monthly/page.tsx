"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { team2, monthName, nextMonth, prevMonth } from "@/lib/team2";
import { useCan, useMe } from "@/hooks/useMe";
import { monthIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Button, DataTable, ErrorState, Loading, NoAccess } from "@/components/ui";
import { RSection, RTile, RTiles, ReportHead, ShareBar, downloadCsv } from "@/components/reports";

const sign = (n: number | null, suffix = "%") => (n == null ? "" : `${n >= 0 ? "+" : "−"}${Math.abs(n)}${suffix}`);

/** Monthly report: one page the owner can send to the CA or keep. Owner and Accountant. */
export default function MonthlyReport() {
  const me = useMe(); const can = useCan();
  const [month, setMonth] = useState(monthIST());
  const allowed = me.data?.role.key === "owner" || (can("money.view") && can("reports.view"));
  const q = useQuery({ queryKey: ["monthly", month], queryFn: () => team2.monthly(month), enabled: !!allowed });
  if (me.isLoading) return <Loading />;
  if (!allowed) return <NoAccess need="View the monthly report" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorState what="the monthly report" error={q.error} onRetry={() => q.refetch()} />;
  const r = q.data; const t = r.tiles; const mn = monthName(month); const pn = monthName(r.compare.prevMonth);
  const max = Math.max(1, ...r.weeks.map((w) => w.billedPaise));
  const bestWeek = r.weeks.reduce((b, w, i) => (w.billedPaise > (r.weeks[b]?.billedPaise ?? 0) ? i : b), 0);
  const share = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
  const cmp = (key: string, n: number) => (key === "upi" ? `${n}%` : key === "jobs" ? String(n) : formatPaise(n));
  return (
    <div className="flex flex-col gap-6">
      <ReportHead title="Monthly report" subtitle={`${mn} ${month.slice(0, 4)} · ${r.garageName} · built from your bills and payments`}
        csv={() => downloadCsv(`monthly-${month}`, [["Measure", pn, mn], ...r.compare.rows.map((x) => [x.label, x.prev, x.cur])])}>
        <Button variant="ghost" onClick={() => setMonth(prevMonth(month))} aria-label="Previous month">‹</Button>
        <Button variant="ghost" onClick={() => setMonth(nextMonth(month))} disabled={month >= monthIST()} aria-label="Next month">›</Button>
      </ReportHead>
      <RTiles>
        <RTile k={`Billed in ${mn}`} v={formatPaise(t.billedPaise)} note={t.billedChangePct == null ? undefined : `${sign(t.billedChangePct)} vs ${pn}`} tone={(t.billedChangePct ?? 0) >= 0 ? "good" : "bad"} />
        <RTile k="Jobs done" v={t.jobs} note={`${sign(t.jobsChange, "")} vs ${pn}`} tone={t.jobsChange >= 0 ? "good" : "bad"} />
        <RTile k="Average bill" v={formatPaise(t.avgBillPaise)} note={t.avgBillChangePct == null ? undefined : `${sign(t.avgBillChangePct)} vs ${pn}`} tone={(t.avgBillChangePct ?? 0) >= 0 ? "good" : "bad"} />
        <RTile k="Expenses" v={formatPaise(t.expensesPaise)} note={t.expensesChangePct == null ? undefined : `${sign(t.expensesChangePct)} vs ${pn}`} tone={(t.expensesChangePct ?? 0) <= 0 ? "good" : "bad"} />
        <RTile k="Udhaar outstanding" v={formatPaise(t.udhaarPaise)} note={`${t.udhaarChangePaise >= 0 ? "+" : "−"}${formatPaise(Math.abs(t.udhaarChangePaise))} this month`} tone={t.udhaarChangePaise <= 0 ? "good" : "bad"} />
      </RTiles>
      <div className="flex flex-wrap gap-5">
        <RSection id="wk-h" title="Billed each week">
          <div className="flex h-[190px] items-end gap-3">{r.weeks.map((w, i) => <div key={w.label} className="flex flex-1 flex-col items-center justify-end gap-1"><span className="text-[13px] font-semibold tabular-nums">{formatPaise(w.billedPaise)}</span><span className="w-full rounded-t-md" style={{ height: `${Math.round((w.billedPaise / max) * 150)}px`, background: i === bestWeek ? "#c2410c" : "#d4cec2" }} /><span className="text-[13px] text-muted">{w.label} {monthName(month, false)}</span></div>)}</div>
          <span className="text-[13px] text-muted">Week {bestWeek + 1} was the best. Totals include GST.</span>
        </RSection>
        <RSection id="lp-h" title="Labour and parts">
          <ShareBar parts={[{ label: "Labour", paise: r.labourPaise, color: "#c2410c" }, { label: "Parts", paise: r.partsPaise, color: "#17140f" }]} />
          <div className="flex justify-between border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>Before GST</span><span className="tabular-nums">{formatPaise(r.beforeGstPaise)}</span></div>
          <span className="text-[13px] text-muted">Labour is what your mechanics earn you. Parts are what you resell.</span>
        </RSection>
      </div>
      <div className="flex flex-wrap gap-5">
        <RSection id="up-h" title="UPI and cash">
          <ShareBar parts={[{ label: "UPI", paise: r.upiPaise, color: "#17140f" }, { label: "Cash", paise: r.cashPaise, color: "#c2410c" }]} />
          <div className="flex justify-between border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>Paid on the day</span><span className="tabular-nums">{formatPaise(r.paidOnDayPaise)}</span></div>
          <span className="text-[13px] text-muted">{r.upiId ? `UPI went straight to ${r.upiId}. ` : ""}KEPLIX took ₹0. UPI is {share(r.upiPaise, r.paidOnDayPaise)}% of what was paid.</span>
        </RSection>
        <RSection id="ud-h" title="Udhaar this month">
          {[["Owed on 1 " + mn, r.udhaar.openingPaise, ""], ["New udhaar given", r.udhaar.newPaise, "+ "], ["Recovered", r.udhaar.recoveredPaise, "− "]].map(([k, v, p]) => <div key={k as string} className="flex justify-between text-[15px]"><span>{k}</span><span className="tabular-nums">{p}{formatPaise(v as number)}</span></div>)}
          {(r.udhaar.waitingForCheckPaise ?? 0) > 0 && <div className="flex justify-between text-[15px] text-[#7a4b05]"><span>Waiting for check (UPI not confirmed yet)</span><span className="tabular-nums">{formatPaise(r.udhaar.waitingForCheckPaise ?? 0)}</span></div>}
          <div className="flex justify-between border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>Owed at month end</span><span className="tabular-nums">{formatPaise(r.udhaar.closingPaise)}</span></div>
          <span className="text-[13px] text-muted">Udhaar {t.udhaarChangePaise >= 0 ? "grew" : "came down"} by {formatPaise(Math.abs(t.udhaarChangePaise))}. <Link href="/app/reports/udhaar" className="font-semibold underline">See the ageing report</Link>.</span>
        </RSection>
      </div>
      <div className="flex flex-wrap gap-5">
        <RSection id="gst-h" title="GST collected">
          {[["CGST", r.gst.cgstPaise], ["SGST", r.gst.sgstPaise]].map(([k, v]) => <div key={k as string} className="flex justify-between text-[15px]"><span>{k}</span><span className="tabular-nums">{formatPaise(v as number)}</span></div>)}
          <div className="flex justify-between border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>Total GST</span><span className="tabular-nums">{formatPaise(r.gst.totalPaise)}</span></div>
          <div className="flex justify-between text-[15px]"><span>Taxable sales</span><span className="tabular-nums">{formatPaise(r.gst.taxablePaise)}</span></div>
          <span className="text-[13px] text-muted">Your CA files this. Get the files from <Link href="/app/reports" className="font-semibold underline">Accountant export</Link>.</span>
        </RSection>
        <RSection id="ts-h" title="Top services">
          <DataTable<(typeof r.topServices)[number]> label="Top services" min={360} rows={r.topServices} rowKey={(s) => s.name} empty="No labour billed this month."
            cols={[{ header: "Service", w: "minmax(0,2fr)", cell: (s) => s.name }, { header: "Jobs", right: true, w: "60px", cell: (s) => s.jobs }, { header: "Billed", right: true, w: "100px", cell: (s) => formatPaise(s.amountPaise) }, { header: "Share", right: true, w: "70px", cell: (s) => `${share(s.amountPaise, r.labourPaise)}%` }]} />
        </RSection>
      </div>
      <RSection id="ex-h" title={`Expenses · ${formatPaise(r.expensesTotalPaise)}`}>
        <DataTable<(typeof r.expenses)[number]> label="Expenses" min={360} rows={r.expenses} rowKey={(e) => e.categoryId} empty="No expenses this month."
          cols={[{ header: "Kind", w: "minmax(0,2fr)", cell: (e) => e.name }, { header: "Amount", right: true, w: "110px", cell: (e) => formatPaise(e.amountPaise) }, { header: "Share", right: true, w: "70px", cell: (e) => `${share(e.amountPaise, r.expensesTotalPaise)}%` }]} />
      </RSection>
      <RSection id="cp-h" title={`Compared with ${pn}`}>
        <DataTable<(typeof r.compare.rows)[number]> label="Compared with last month" min={480} rows={r.compare.rows} rowKey={(x) => x.key}
          cols={[{ header: "Measure", w: "minmax(0,1.6fr)", cell: (x) => x.label }, { header: pn, right: true, w: "120px", cell: (x) => cmp(x.key, x.prev) }, { header: mn, right: true, w: "120px", cell: (x) => cmp(x.key, x.cur) }, { header: "Change", right: true, w: "110px", cell: (x) => (x.key === "upi" ? sign(x.cur - x.prev, " points") : sign(x.changePct)) || "—" }]} />
      </RSection>
      <p className="text-[13px] text-muted">The report is for the owner and the accountant only. Use Download PDF to send it on WhatsApp yourself.</p>
    </div>
  );
}
