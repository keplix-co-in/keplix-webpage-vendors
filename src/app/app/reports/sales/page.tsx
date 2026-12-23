"use client";
import { useT, tk } from "@/lib/i18n";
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
import { team2, monthName } from "@/lib/team2";

const MODE: Record<string, string> = { upi: tk("UPI"), cash: tk("Cash"), card: tk("Card"), bank: tk("Bank") };
const day = (d: string) => new Date(`${d}T00:00:00Z`).getTime();
const monthOf = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" });
const isFullMonth = (from: string, to: string) => from.slice(0, 7) === to.slice(0, 7) && from.endsWith("-01") && new Date(day(to) + 86400000).getUTCDate() === 1;
const delta = (cur: number, prev: number) => (cur >= prev ? "good" as const : "bad" as const);

/** Sales report: billed and collected between two dates, day by day, how it was paid, labour vs parts, top services, and the period before. */
export default function SalesReport() {
  const tr = useT();
  const can = useCan(); const me = useMe();
  const { from, to, picker } = useRange();
  const q = useQuery({ queryKey: ["report", "sales", from, to], queryFn: () => api.salesReport({ from, to }) as Promise<Awaited<ReturnType<typeof api.salesReport>> & SalesExtra>, enabled: can("reports.view") });
  // udhaar movement and expenses are money-wide: owner, or a role with both money.view and reports.view
  const moneyOk = me.data?.role.key === "owner" || (can("money.view") && can("reports.view"));
  const mo = to.slice(0, 7);
  const mq = useQuery({ queryKey: ["monthly", mo], queryFn: () => team2.monthly(mo), enabled: moneyOk });
  if (!can("reports.view")) return <NoAccess need={tr("Sales & GST")} person={me.data?.user.name} role={me.data?.role.name} />;
  const r = q.data; const p = r?.prev;
  const len = Math.round((day(to) - day(from)) / 86_400_000) + 1;
  const prevName = p ? ((isFullMonth(p.from, p.to) || p.from.endsWith("-01")) ? monthOf(p.from) : tr("the {a} days before", { a: len })) : "";
  const thisName = isFullMonth(from, to) ? monthOf(from) : tr("These dates");
  const maxDay = r ? Math.max(1, ...r.perDay.map((d) => d.billedPaise)) : 1;
  const peak = r?.perDay.reduce((a, d) => (d.billedPaise > (a?.billedPaise ?? -1) ? d : a), undefined as undefined | (typeof r.perDay)[number]);
  // How the bills shown here were settled, so the slices add up to Billed (money received in the period is the Collected tile)
  const modes = r ? r.paidByMode.map((m) => ({ label: tr(MODE[m.method] ?? m.method), paise: m.amountPaise })) : [];
  const COL = ["#c2410c", "#17140f", "#1d3f99", "#b3ab9e"];
  const paid = r ? [...modes.map((m, i) => ({ ...m, color: COL[i % 3]! })), ...(r.paidUnrecordedPaise > 0 ? [{ label: tr("Paid, way of paying not recorded"), paise: r.paidUnrecordedPaise, color: "#7c7466" }] : []), ...(r.unpaidPaise > 0 ? [{ label: tr("Dues, not paid yet"), paise: r.unpaidPaise, color: "#b3ab9e" }] : [])] : [];
  const topMax = r?.topServices[0]?.amountPaise ?? 1;
  const labourPartsTotal = r ? r.labourPaise + r.partsPaise + r.otherPaise : 0;
  const csv = r ? () => downloadCsv(`sales-${from}-${to}`, [["Date", "Bills", "Billed", "Collected"], ...r.perDay.map((d) => [d.date, d.bills, d.billedPaise / 100, d.collectedPaise / 100])]) : undefined;
  return (
    <div className="flex flex-col gap-6">
      <ReportHead title={tr("Sales & GST")} subtitle={tr("What you billed and collected between two dates. {a} to {b}.", { a: fmtDate(from), b: fmtDate(to) })} csv={csv}><Link href="/app/export" className="inline-flex min-h-11 items-center rounded-xl border border-line-strong px-4 text-[15px] font-semibold">{tr("Export for CA / Tally")}</Link></ReportHead>
      {picker}
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what={tr("the sales report")} error={q.error} onRetry={() => q.refetch()} />}
      {r && p && (
        <>
          <RTiles>
            <RTile k={tr("Billed")} v={formatPaise(r.billedPaise)} note={tr("{a} vs {b}", { a: change(r.billedPaise, p.billedPaise), b: prevName })} tone={delta(r.billedPaise, p.billedPaise)} />
            <RTile k={tr("Collected")} v={formatPaise(r.collectedPaise)} note={r.billedPaise ? tr("{a} of billed", { a: pct(r.collectedPaise, r.billedPaise) }) : undefined} />
            <RTile k={tr("Jobs done")} v={r.jobs} note={tr("{a} vs {b}", { a: `${r.jobs >= p.jobs ? "+" : "−"}${Math.abs(r.jobs - p.jobs)}`, b: prevName })} tone={delta(r.jobs, p.jobs)} />
            <RTile k={tr("Average bill")} v={formatPaise(r.avgBillPaise)} note={tr("{a} vs {b}", { a: change(r.avgBillPaise, p.avgBillPaise), b: prevName })} tone={delta(r.avgBillPaise, p.avgBillPaise)} />
            <RTile k={tr("GST collected")} v={formatPaise(r.taxPaise)} note={tr("CGST and SGST together")} />
            <RTile k={tr("Pay later given")} v={formatPaise(r.unpaidPaise)} note={r.billedPaise ? tr("{a} of billed", { a: pct(r.unpaidPaise, r.billedPaise) }) : undefined} tone={r.unpaidPaise > 0 ? "bad" : undefined} />
          </RTiles>
          <div className="flex flex-wrap items-start gap-5">
            <RSection id="d-h" title={tr("Billed each day")}>
              {r.perDay.length === 0 ? <p className="text-sm text-ink-2">{tr("No bills in these dates.")}</p> : (
                <div role="img" aria-label={`${tr("Bar chart of the amount billed each day from {a} to {b}.", { a: fmtDate(from), b: fmtDate(to) })}${peak ? tr(" Best day {a}.", { a: fmtDate(peak.date) }) : ""}`} className="flex h-[190px] items-end gap-1 overflow-x-auto pt-2">
                  {r.perDay.map((d) => (
                    <div key={d.date} title={`${fmtDate(d.date)}: ${formatPaise(d.billedPaise)}`} className="flex min-w-3 flex-1 flex-col items-center gap-1">
                      <div className="w-full rounded-t" style={{ height: `${Math.max(2, (d.billedPaise / maxDay) * 150)}px`, background: d === peak ? "#c2410c" : "#d4cec2" }} />
                      <span className="h-3.5 text-[11px] text-muted">{new Date(`${d.date}T00:00:00Z`).getUTCDate() % 5 === 0 || d.date.endsWith("-01") ? new Date(`${d.date}T00:00:00Z`).getUTCDate() : ""}</span>
                    </div>))}
                </div>
              )}
              {peak && <span className="text-[13px] text-muted">{tr("Best day was {a} at {b}. Sundays are quieter. Totals include GST.", { a: fmtDate(peak.date), b: formatPaise(peak.billedPaise) })}</span>}
            </RSection>
            <RSection id="m-h" title={tr("How it was paid")}>
              {paid.length === 0 ? <p className="text-sm text-ink-2">{tr("No bills in these dates.")}</p> : <ShareBar parts={paid} />}
              <div className="flex justify-between border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>{tr("Billed")}</span><span className="tabular-nums">{formatPaise(r.billedPaise)}</span></div>
              <span className="text-[13px] text-muted">{tr("UPI went straight to")} {me.data?.garage.upiId ?? tr("your UPI ID")}{tr(". KEPLIX took ₹0. See who owes you in")} <Link href="/app/reports/udhaar" className="underline">{tr("Dues ageing")}</Link>.</span>
            </RSection>
          </div>
          <div className="flex flex-wrap items-start gap-5">
            <RSection id="c-h" title={tr("Labour and parts")}>
              <ShareBar parts={[{ label: tr("Labour"), paise: r.labourPaise, color: "#c2410c" }, { label: tr("Parts"), paise: r.partsPaise, color: "#17140f" }, ...(r.otherPaise > 0 ? [{ label: tr("Other, no breakdown"), paise: r.otherPaise, color: "#7c7466" }] : []), { label: "GST", paise: r.taxPaise, color: "#b3ab9e" }]} />
              <div className="flex justify-between border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>{tr("Billed with GST")}</span><span className="tabular-nums">{formatPaise(labourPartsTotal + r.taxPaise)}</span></div>
              <span className="text-[13px] text-muted">{tr("Labour is what your mechanics earn you.")}{r.otherPaise > 0 ? tr(" Other is money on older bills that have no line items.") : ""} {tr("GST is the grey slice, and the part of the bill that goes to the government, not to you.")}</span>
            </RSection>
            <RSection id="s-h" title={tr("Top services")}>
              {r.topServices.length === 0 ? <p className="text-sm text-ink-2">{tr("No labour billed in these dates.")}</p> : (
                <DataTable label={tr("Top services")} min={520} rows={r.topServices} rowKey={(s) => s.name} cols={[
                  { header: "Service", w: "minmax(0,1.6fr)", cell: (s) => s.name }, { header: "Jobs", w: "70px", right: true, cell: (s) => s.jobs },
                  { header: "Billed", w: "110px", right: true, cell: (s) => formatPaise(s.amountPaise) }, { header: "Avg per job", w: "110px", right: true, cell: (s) => formatPaise(Math.round(s.amountPaise / Math.max(1, s.jobs))) },
                  { header: "Share", w: "minmax(0,1fr)", cell: (s) => <span className="block h-2.5 rounded-full bg-chip"><span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round((s.amountPaise / topMax) * 100)}%` }} /></span> },
                ]} />
              )}
            </RSection>
          </div>
          {moneyOk && mq.data && (
            <div className="flex flex-wrap items-start gap-5">
              <RSection id="ud-h" title={tr("Dues in {a}", { a: monthName(mo) })}>
                {[[tr("Owed on 1 ") + monthName(mo), mq.data.udhaar.openingPaise, ""], [tr("New pay later given"), mq.data.udhaar.newPaise, "+ "], [tr("Recovered"), mq.data.udhaar.recoveredPaise, "− "]].map(([k, v, pre]) => <div key={k as string} className="flex justify-between text-[15px]"><span>{k}</span><span className="tabular-nums">{pre}{formatPaise(v as number)}</span></div>)}
                {(mq.data.udhaar.waitingForCheckPaise ?? 0) > 0 && <div className="flex justify-between text-[15px] text-[#7a4b05]"><span>{tr("Waiting for check (UPI not confirmed yet)")}</span><span className="tabular-nums">{formatPaise(mq.data.udhaar.waitingForCheckPaise ?? 0)}</span></div>}
                <div className="flex justify-between border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>{tr("Owed at month end")}</span><span className="tabular-nums">{formatPaise(mq.data.udhaar.closingPaise)}</span></div>
                <span className="text-[13px] text-muted">{tr("This is the whole month of")} {monthName(mo)}{tr(", whatever dates you picked.")} <Link href="/app/reports/udhaar" className="font-semibold underline">{tr("See the ageing report")}</Link>.</span>
              </RSection>
              <RSection id="ex-h" title={tr("Expenses in {a} · {b}", { a: monthName(mo), b: formatPaise(mq.data.expensesTotalPaise) })}>
                <DataTable<(typeof mq.data.expenses)[number]> label={tr("Expenses")} min={360} rows={mq.data.expenses} rowKey={(e) => e.categoryId} empty={tr("No expenses this month.")}
                  cols={[{ header: "Kind", w: "minmax(0,2fr)", cell: (e) => e.name }, { header: "Amount", right: true, w: "110px", cell: (e) => formatPaise(e.amountPaise) }]} />
                {!!mq.data.expensesGstClaimedPaise && <p className="mt-2 text-[13px] leading-normal text-ink-2">{tr("{a} after the {b} GST you can claim back", { a: formatPaise(mq.data.expensesNetPaise ?? 0), b: formatPaise(mq.data.expensesGstClaimedPaise) })}</p>}
              </RSection>
            </div>
          )}
          <RSection id="x-h" title={tr("Compared with {a}", { a: prevName })}>
            <DataTable label={tr("Comparison")} min={520} rows={[
              { k: tk("Billed (with GST)"), a: formatPaise(p.billedPaise), b: formatPaise(r.billedPaise), d: change(r.billedPaise, p.billedPaise), up: r.billedPaise >= p.billedPaise },
              { k: tk("Collected"), a: formatPaise(p.collectedPaise), b: formatPaise(r.collectedPaise), d: change(r.collectedPaise, p.collectedPaise), up: r.collectedPaise >= p.collectedPaise },
              { k: tk("Jobs"), a: String(p.jobs), b: String(r.jobs), d: change(r.jobs, p.jobs), up: r.jobs >= p.jobs },
              { k: tk("Average bill"), a: formatPaise(p.avgBillPaise), b: formatPaise(r.avgBillPaise), d: change(r.avgBillPaise, p.avgBillPaise), up: r.avgBillPaise >= p.avgBillPaise },
            ]} rowKey={(x) => x.k} cols={[
              { header: "Measure", cell: (x) => tr(x.k) }, { header: prevName === "the " + len + " days before" ? tr("Before") : monthOf(p.from), right: true, cell: (x) => x.a },
              { header: thisName, right: true, cell: (x) => x.b }, { header: "Change", right: true, cell: (x) => <b className={x.up ? "text-money-in" : "text-bad"}>{x.d}</b> },
            ]} />
            <span className="text-[13px] text-muted">{tr("Change the dates above and everything on this page updates.")}</span>
          </RSection>
        </>
      )}
    </div>
  );
}
