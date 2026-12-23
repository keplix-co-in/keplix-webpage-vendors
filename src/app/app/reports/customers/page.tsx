"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { callablePhone } from "@/lib/phone";
import { useQuery } from "@tanstack/react-query";
import { team2, monthName, type CustRow } from "@/lib/team2";
import { useCan, useMe } from "@/hooks/useMe";
import { monthIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { waLink } from "@/lib/team";
import { DataTable, ErrorState, Loading, NoAccess, PlateChip } from "@/components/ui";
import { RSection, RTile, RTiles, ReportHead } from "@/components/reports";

const fd = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const VISIT_LABEL: Record<string, string> = { "1": tk("1 visit"), "2": tk("2 visits"), "3-4": tk("3 or 4 visits"), "5+": tk("5 or more") };

/** Customer report: new and returning, visit counts, top spenders, customers who went quiet. Owner and Accountant. */
export default function CustomerReport() {
  const tr = useT();
  const me = useMe(); const can = useCan(); const month = monthIST();
  const allowed = me.data?.role.key === "owner" || (can("money.view") && can("reports.view"));
  const q = useQuery({ queryKey: ["customer-report", month], queryFn: () => team2.customers(month), enabled: !!allowed });
  if (me.isLoading) return <Loading />;
  if (!allowed) return <NoAccess need={tr("View the customer report")} person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorState what={tr("the customer report")} error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data; const t = d.tiles;
  const maxM = Math.max(1, ...d.newReturning.map((m) => m.newCustomers + m.returning));
  const maxV = Math.max(1, ...Object.values(d.visits));
  const name = (c: CustRow) => <span className="flex flex-col"><span className="font-semibold">{c.customer.name}</span><span className="text-[13px] text-muted">{c.customer.phone}</span></span>;
  return (
    <div className="flex flex-col gap-6">
      <ReportHead title={tr("Customer report")} subtitle={tr("Who is new, who keeps coming back, and who has gone quiet. {a} {b}.", { a: monthName(month), b: month.slice(0, 4) })} />
      <RTiles>
        <RTile k={tr("Customers")} v={t.customers} note={tr("With at least one bill")} />
        <RTile k={tr("New in {a}", { a: monthName(month) })} v={t.newThisMonth} note={tr("{a}{b} vs last month", { a: t.newChange >= 0 ? "+" : "−", b: Math.abs(t.newChange) })} tone={t.newChange >= 0 ? "good" : "bad"} />
        <RTile k={tr("Returning")} v={t.returningThisMonth} note={tr("Came back this month")} />
        <RTile k={tr("Not seen in 6 months")} v={t.lapsed} note={tr("A hello may bring them back")} tone={t.lapsed ? "bad" : "good"} />
      </RTiles>
      <div className="flex flex-wrap gap-5">
        <RSection id="nr-h" title={tr("New and returning, last 3 months")}>
          <div className="flex h-[210px] items-end gap-6">{d.newReturning.map((m) => <div key={m.month} className="flex flex-1 flex-col items-center justify-end gap-1"><span className="text-[13px] font-semibold">{m.newCustomers + m.returning}</span><div className="flex w-full flex-col"><span className="w-full rounded-t-md bg-[#c2410c]" style={{ height: `${Math.round((m.newCustomers / maxM) * 170)}px` }} /><span className="w-full bg-[#17140f]" style={{ height: `${Math.round((m.returning / maxM) * 170)}px` }} /></div><span className="text-[13px] text-muted">{monthName(m.month)}</span></div>)}</div>
          <div className="flex gap-4 text-[13px]"><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#c2410c]" />{tr("New (first visit ever)")}</span><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#17140f]" />{tr("Returning")}</span></div>
          <span className="text-[13px] text-muted">{tr("Counts are people, not jobs.")}</span>
        </RSection>
        <RSection id="vp-h" title={tr("Visits per customer, last 12 months")}>
          {Object.entries(VISIT_LABEL).map(([k, l]) => <div key={k} className="flex items-center gap-3 text-sm"><span className="w-28">{tr(l)}</span><span className="h-3 flex-1 overflow-hidden rounded-full bg-sunken"><span className="block h-full bg-[#17140f]" style={{ width: `${Math.round(((d.visits[k] ?? 0) / maxV) * 100)}%` }} /></span><b className="w-10 text-right tabular-nums">{d.visits[k] ?? 0}</b></div>)}
          <span className="text-[13px] text-muted">{tr("Customers who come 3 or more times a year are the ones worth a thank-you call.")}</span>
        </RSection>
      </div>
      <RSection id="tc-h" title={tr("Top 10 customers by spend, last 12 months")}>
        <DataTable<CustRow & { n: number }> label={tr("Top customers")} min={720} rows={d.top.map((c, i) => ({ ...c, n: i + 1 }))} rowKey={(c) => c.customer.id} empty={tr("No bills in the last 12 months.")}
          cols={[{ header: "#", w: "36px", cell: (c) => c.n }, { header: "Customer", w: "minmax(0,1.6fr)", cell: (c) => <Link href={`/app/customers/${c.customer.id}`} className="kx-name underline">{name(c)}</Link> }, { header: "Main vehicle", w: "140px", cell: (c) => <PlateChip plate={c.plate} /> }, { header: "Visits", right: true, w: "70px", cell: (c) => c.visits }, { header: "Spent", right: true, w: "110px", cell: (c) => formatPaise(c.spentPaise) }, { header: "Last visit", right: true, w: "120px", cell: (c) => fd(c.last) }]} />
        <span className="text-[13px] text-muted">{tr("Spend includes GST.")}</span>
      </RSection>
      <RSection id="lq-h" title={tr("Not seen in 6 months")}>
        <DataTable<CustRow> label={tr("Customers not seen in 6 months")} min={760} rows={d.lapsed} rowKey={(c) => c.customer.id} empty={tr("Nobody has gone quiet. Good.")}
          cols={[{ header: "Customer", w: "minmax(0,1.5fr)", cell: (c) => name(c) }, { header: "Vehicle", w: "minmax(0,1.3fr)", cell: (c) => <span className="flex flex-col"><span>{c.car}</span><PlateChip plate={c.plate} /></span> }, { header: "Last visit", w: "110px", cell: (c) => fd(c.last) }, { header: "Months away", right: true, w: "100px", cell: (c) => c.monthsAway }, { header: "Spent before", right: true, w: "110px", cell: (c) => formatPaise(c.spentPaise) },
            { header: "", w: "110px", cell: (c) => (d.canSend && callablePhone(c.customer.phone) ? <a className="text-sm font-semibold underline" target="_blank" rel="noopener noreferrer" href={waLink(c.customer.phone, `Namaste ${c.customer.name.split(" ")[0]}, we have not seen you in a while. Your car is welcome back for a check-up.`)}>{tr("Send a hello")}</a> : null) }]} />
        <span className="text-[13px] text-muted">{tr("Showing {a} of {b} customers. Last-visit dates are the date of their last bill.", { a: d.lapsed.length, b: d.lapsedTotal })}</span>
      </RSection>
      <p className="text-[13px] text-muted">{tr("Only the Owner sends messages. Accountant can see this list. Service reminders are set up in")} <Link href="/app/reminders" className="font-semibold underline">{tr("Reminders")}</Link>.</p>
    </div>
  );
}
