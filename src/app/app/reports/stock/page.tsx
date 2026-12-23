"use client";
import { useT } from "@/lib/i18n";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, type StockPart } from "@/lib/api";
import { useRange } from "@/components/DateRange";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { RSection, RTile, RTiles, ReportHead, downloadCsv } from "@/components/reports";
import { DataTable, ErrorState, Loading, NoAccess } from "@/components/ui";

/** Stock report: what the shelf is worth, what is low, what sells fast or sits. The server drops every value for roles without stock.costs. */
export default function StockReport() {
  const tr = useT();
  const can = useCan(); const me = useMe();
  const { from, to, picker } = useRange();
  const allowed = can(["reports.view", "stock.edit"]);
  const q = useQuery({ queryKey: ["report", "stock", from, to], queryFn: () => api.stockReport({ from, to }), enabled: allowed });
  if (!allowed) return <NoAccess need={tr("Stock report")} person={me.data?.user.name} role={me.data?.role.name} />;
  const r = q.data; const money = r?.valuePaise !== undefined;
  const maxG = Math.max(1, ...(r?.groups.map((g) => g.valuePaise ?? 0) ?? []));
  const csv = r ? () => downloadCsv(`low-stock-${r.asOf}`, [["Part", "In stock", "Minimum", "Supplier"], ...r.low.map((p) => [p.name, p.onHand, p.min, p.supplier ?? ""])]) : undefined;
  const lastSold = (p: StockPart) => (p.lastSold ? fmtDate(p.lastSold) : tr("Never"));
  return (
    <div className="flex flex-col gap-6">
      <ReportHead title={tr("Stock report")} subtitle={tr("What your parts are worth, what is running low, and what sells fast or sits on the shelf. Sold between {a} and {b}.", { a: fmtDate(from), b: fmtDate(to) })} csv={csv} />
      {picker}
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what={tr("the stock report")} error={q.error} onRetry={() => q.refetch()} />}
      {r && (
        <>
          <RTiles>
            {money && <RTile k={tr("Stock value")} v={formatPaise(r.valuePaise!)} note={tr("At the price you paid")} />}
            <RTile k={tr("Parts in stock")} v={r.partCount} note={tr("Different parts")} />
            <RTile k={tr("Low stock")} v={r.lowCount} note={tr("At or below the minimum")} tone={r.lowCount ? "bad" : "good"} />
            <RTile k={tr("Out of stock")} v={r.outCount} note={tr("Need to buy")} tone={r.outCount ? "bad" : "good"} />
            {money && <RTile k={tr("Not sold in 90 days")} v={formatPaise(r.slowValuePaise ?? 0)} note={tr("Money lying on the shelf")} />}
          </RTiles>
          {money && (
            <RSection id="g-h" title={tr("Stock value by group")}>
              {r.groups.length === 0 ? <p className="text-sm text-ink-2">{tr("No parts yet.")}</p> : r.groups.map((g) => (
                <div key={g.group} className="flex items-center gap-3 text-sm"><span className="w-36 truncate">{g.group}</span><span className="h-2.5 flex-1 rounded-full bg-chip"><span className="block h-full rounded-full bg-accent" style={{ width: `${((g.valuePaise ?? 0) / maxG) * 100}%` }} /></span><b className="w-24 text-right tabular-nums">{formatPaise(g.valuePaise ?? 0)}</b></div>))}
              <span className="text-[13px] text-muted">{tr("Value is at cost price, as on {a}.", { a: fmtDate(r.asOf) })}</span>
            </RSection>
          )}
          <RSection id="l-h" title={tr("Low stock: buy these")}>
            <DataTable label={tr("Low stock")} min={520} rows={r.low} rowKey={(p) => p.id} empty={tr("Nothing is low.")}
              cols={[{ header: "Part", w: "minmax(0,1.6fr)", cell: (p) => p.name }, { header: "In stock", right: true, w: "90px", cell: (p) => p.onHand }, { header: "Minimum", right: true, w: "90px", cell: (p) => p.min }, { header: "Supplier", w: "minmax(0,1fr)", cell: (p) => p.supplier ?? "—" }]} />
            <span className="text-[13px] text-muted">{r.lowCount} {tr("parts are low. The full list is in")} <Link href="/app/parts" className="underline">{tr("Stock")}</Link>.</span>
          </RSection>
          <div className="flex flex-wrap items-start gap-5">
            <RSection id="f-h" title={tr("Fast parts")}>
              <DataTable label={tr("Fast parts")} min={380} rows={r.fast} rowKey={(p) => p.id} empty={tr("Nothing sold in these dates.")}
                cols={[{ header: "Part", w: "minmax(0,1.6fr)", cell: (p) => p.name }, { header: "Sold", right: true, w: "70px", cell: (p) => p.sold }, { header: "Stock lasts", right: true, w: "110px", cell: (p) => tr("{a} days", { a: p.lastsDays }) }]} />
              <span className="text-[13px] text-muted">{tr("Stock lasts is how many days it holds at this speed.")}</span>
            </RSection>
            <RSection id="s-h" title={tr("Slow parts")}>
              <DataTable label={tr("Slow parts")} min={420} rows={r.slow} rowKey={(p) => p.id} empty={tr("Nothing is sitting.")}
                cols={[{ header: "Part", w: "minmax(0,1.6fr)", cell: (p) => p.name }, { header: "In stock", right: true, w: "80px", cell: (p) => p.onHand }, { header: "Last sold", right: true, w: "110px", cell: lastSold },
                  ...(money ? [{ header: "Value", right: true, w: "90px", cell: (p: StockPart) => formatPaise(p.valuePaise ?? 0) }] : [])]} />
              <span className="text-[13px] text-muted">{tr("Not sold for 90 days or more. Think about a discount, or send them back to the supplier.")}</span>
            </RSection>
          </div>
        </>
      )}
    </div>
  );
}
