"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PartsExtra } from "@/lib/team";
import { useRange } from "@/components/DateRange";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { RSection, RTile, RTiles, ReportHead, ShareBar, downloadCsv, pct } from "@/components/reports";
import { DataTable, EmptyState, ErrorState, Loading, NoAccess } from "@/components/ui";

export default function PartsReport() {
  const can = useCan(); const me = useMe();
  const { from, to, picker } = useRange();
  const q = useQuery({ queryKey: ["report", "parts", from, to], queryFn: () => api.partsReport({ from, to }) as Promise<Awaited<ReturnType<typeof api.partsReport>> & PartsExtra>, enabled: can("reports.view") });
  const sales = useQuery({ queryKey: ["report", "sales", from, to], queryFn: () => api.salesReport({ from, to }), enabled: can("reports.view") });
  if (!can("reports.view")) return <NoAccess need="Parts sales report" person={me.data?.user.name} role={me.data?.role.name} />;
  const r = q.data; const costs = r?.costPaise != null;
  const qty = r ? r.parts.reduce((s, x) => s + x.qty, 0) : 0;
  const rows = r ? [...r.parts].sort((a, b) => b.revenuePaise - a.revenuePaise) : [];
  const mp = (x: { revenuePaise: number; marginPaise?: number }) => (x.marginPaise != null && x.revenuePaise ? Math.round((x.marginPaise / x.revenuePaise) * 100) : null);
  const s = sales.data;
  return (
    <div className="flex flex-col gap-6">
      <ReportHead title="Parts sales" subtitle={`Which parts you sold between ${fmtDate(from)} and ${fmtDate(to)}${costs ? ", what they cost you, and what you kept" : ""}. Amounts are before GST.`}
        csv={r ? () => downloadCsv(`parts-${from}-${to}`, [["Part", "Qty", "Revenue", ...(costs ? ["Cost", "Margin"] : [])], ...rows.map((x) => [x.name, x.qty, x.revenuePaise / 100, ...(costs ? [(x.costPaise ?? 0) / 100, (x.marginPaise ?? 0) / 100] : [])])]) : undefined} />
      {picker}
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="the parts report" error={q.error} onRetry={() => q.refetch()} />}
      {r && r.parts.length === 0 && <EmptyState title="No parts sold in these dates" body="Parts you add to job cards and bill show up here." />}
      {r && r.parts.length > 0 && (
        <>
          <RTiles>
            <RTile k="Parts revenue" v={formatPaise(r.revenuePaise)} note={s && s.labourPaise + s.partsPaise ? `${pct(s.partsPaise, s.labourPaise + s.partsPaise)} of sales before GST` : undefined} />
            <RTile k="Parts sold" v={fmtQty(qty)} note={`across ${r.billCount ?? 0} ${r.billCount === 1 ? "job" : "jobs"}`} />
            {costs && <RTile k="Cost of parts" v={formatPaise(r.costPaise)} note="paid to suppliers" />}
            {costs && <RTile k="Margin kept" v={formatPaise(r.marginPaise)} note={`${pct(r.marginPaise ?? 0, r.revenuePaise)} of parts revenue`} tone="good" />}
          </RTiles>
          <RSection id="tp-h" title="Top parts">
            <DataTable label="Top parts" min={costs ? 680 : 420} rows={rows} rowKey={(x) => x.partId} cols={[
              { header: "Part", w: "minmax(0,2fr)", cell: (x) => <Link href={`/app/parts/${x.partId}`} className="font-semibold underline">{x.name}</Link> },
              { header: "Qty", right: true, w: "70px", cell: (x) => `${fmtQty(x.qty)} ${x.unit}` },
              { header: "Revenue", right: true, w: "110px", cell: (x) => formatPaise(x.revenuePaise) },
              ...(costs ? [
                { header: "Cost", right: true, w: "110px", cell: (x: (typeof rows)[number]) => formatPaise(x.costPaise) },
                { header: "Margin", right: true, w: "110px", cell: (x: (typeof rows)[number]) => formatPaise(x.marginPaise) },
                { header: "Margin %", w: "130px", cell: (x: (typeof rows)[number]) => { const m = mp(x); return m == null ? "—" : <span className="flex items-center gap-2"><span className="h-2 flex-1 overflow-hidden rounded-full bg-sunken"><span className="block h-2 rounded-full bg-money-in" style={{ width: `${Math.max(0, Math.min(100, m))}%` }} /></span><span className="w-9 text-right tabular-nums">{m}%</span></span>; } },
              ] : []),
            ]} />
            <div className="flex flex-wrap justify-between gap-3 border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>All parts</span><span className="tabular-nums">{fmtQty(qty)} · {formatPaise(r.revenuePaise)}{costs ? ` · margin ${formatPaise(r.marginPaise)}` : ""}</span></div>
            <span className="text-[13px] text-muted">{costs ? "Margin is selling price minus what you paid the supplier. Low margins are worth a second look. " : ""}{can("stock.costs") && <Link href="/app/valuation" className="underline">Stock value</Link>}{can("stock.costs") && " shows what is still on the shelf."}</span>
          </RSection>
          {(r.brands?.length ?? 0) > 0 && (
            <RSection id="br-h" title="By brand">
              <div role="img" aria-label={r.brands!.map((b) => `${b.brand} ${pct(b.revenuePaise, r.revenuePaise)}`).join(", ")} className="flex flex-col gap-2">
                {r.brands!.map((b) => (
                  <div key={b.brand} className="grid grid-cols-[minmax(0,140px)_minmax(0,1fr)_90px] items-center gap-3 text-sm">
                    <span className="truncate">{b.brand}</span>
                    <span className="h-3 rounded-full bg-chip"><span className="block h-full rounded-full bg-night" style={{ width: `${Math.round((b.revenuePaise / (r.brands[0]?.revenuePaise || 1)) * 100)}%` }} /></span>
                    <span className="text-right font-semibold tabular-nums">{formatPaise(b.revenuePaise)}</span>
                  </div>))}
              </div>
              <span className="text-[13px] text-muted">Brands come from the brand you set on each part. Parts with no brand are grouped together.</span>
            </RSection>
          )}
          {s && (
            <RSection id="pl-h" title="Parts against labour">
              <ShareBar parts={[{ label: "Parts", paise: s.partsPaise, color: "#17140f" }, { label: "Labour", paise: s.labourPaise, color: "#c2410c" }]} />
              <div className="flex justify-between border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>Before GST</span><span className="tabular-nums">{formatPaise(s.partsPaise + s.labourPaise)}</span></div>
              <span className="text-[13px] text-muted">Same split as the <Link href="/app/reports/sales" className="underline">Sales report</Link>.</span>
            </RSection>
          )}
        </>
      )}
    </div>
  );
}
