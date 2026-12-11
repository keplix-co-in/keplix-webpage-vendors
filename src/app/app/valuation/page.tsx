"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Button, Crumb, EmptyState, ErrorState, Loading, NoAccess, PageHeader, StatTile, TileGrid } from "@/components/ui";

const SEC = "flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]";
const TH = "text-xs font-[650] uppercase tracking-[0.06em] text-ink-2";
const lastMoved = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "Never");

/** Stock value board. Needs stock.view + stock.costs (it shows buying prices): Owner and Accountant. */
export default function Valuation() {
  const can = useCan(); const me = useMe();
  const q = useQuery({ queryKey: ["valuation"], queryFn: api.valuation, enabled: can("stock.costs") });
  if (!can("stock.costs")) return <NoAccess need="See stock value" person={me.data?.user.name} role={me.data?.role.name} />;
  const d = q.data;
  const max = d?.categories[0]?.valuePaise || 1;
  function download() {
    if (!d) return;
    const rows = [["Part", "Category", "In stock", "Unit", "Buy price", "Value"], ...[...d.parts].sort((a, b) => b.valuePaise - a.valuePaise).map((p) => [p.name, p.category ?? "", fmtQty(p.onHand), p.unit, p.buyPaise / 100, p.valuePaise / 100])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "stock-value.csv"; a.click(); URL.revokeObjectURL(a.href);
  }
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3.5">
        <Crumb href="/app/parts" label="Inventory" />
        <PageHeader title="Stock value" subtitle="How much money is sitting on your shelves, what is not selling and what runs out first.">
          <Button variant="ghost" onClick={download} disabled={!d || d.parts.length === 0}>Download report</Button>
        </PageHeader>
      </div>
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="stock value" error={q.error} onRetry={() => q.refetch()} />}
      {d && d.parts.length === 0 && <EmptyState title="No parts added yet" body="Add the parts you use most, with buy and sell price."><Link href="/app/parts/new" className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-card px-[18px] text-[15px] font-semibold">Add first part</Link></EmptyState>}
      {d && d.parts.length > 0 && (
        <>
          <TileGrid>
            <StatTile label="Stock value at cost" value={formatPaise(d.totalValuePaise)} note={`${d.parts.length} parts · ${fmtQty(d.pieces)} pieces`} />
            <StatTile label="Dead stock" value={formatPaise(d.deadTotalPaise)} note={`${d.totalValuePaise ? Math.round((d.deadTotalPaise / d.totalValuePaise) * 100) : 0}% of stock value`} tone={d.deadTotalPaise ? "owed" : "in"} />
            <StatTile label="Stock turnover" value={d.turnoverPerYear != null ? `${d.turnoverPerYear}x` : "—"} note="Per year, from the last 90 days" />
            <StatTile label="Out of stock" value={d.outOfStock.length} note={d.outOfStock.length ? d.outOfStock.slice(0, 2).map((p) => p.name).join(", ") : "Nothing is out"} tone={d.outOfStock.length ? "owed" : "in"} href="/app/parts" />
          </TileGrid>
          <div className="flex flex-wrap items-start gap-5">
            <section aria-labelledby="sv-c" className={`${SEC} min-w-0 flex-[1_1_420px]`}>
              <h2 id="sv-c" className="font-sans text-[17px] font-[650]">Value by category (at cost)</h2>
              <div className="flex flex-col gap-2.5">
                {d.categories.map((c) => (
                  <div key={c.name} className="grid grid-cols-[minmax(0,1fr)_minmax(60px,2fr)_84px] items-center gap-3 text-sm sm:grid-cols-[minmax(0,1fr)_2fr_96px]">
                    <span className="truncate font-semibold">{c.name}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-sunken"><span className="block h-2.5 rounded-full bg-accent" style={{ width: `${Math.round((c.valuePaise / max) * 100)}%` }} /></span>
                    <span className="text-right font-semibold tabular-nums">{formatPaise(c.valuePaise)}</span>
                  </div>
                ))}
              </div>
              <span className="text-[13px] text-muted">Stock count × what you paid.{d.outOfStock.length ? ` ${d.outOfStock[0].name} is out of stock so it adds nothing today.` : ""}</span>
            </section>
            <section aria-labelledby="sv-d" className={`${SEC} min-w-0 flex-[1_1_420px]`}>
              <h2 id="sv-d" className="font-sans text-[17px] font-[650]">Dead stock: nothing used in 90 days</h2>
              <div className="overflow-x-auto"><div role="table" aria-label="Dead stock" className="min-w-[380px]">
                <div role="row" className={`grid grid-cols-[minmax(0,1.6fr)_50px_80px_90px] gap-2.5 px-1 py-2 ${TH}`}><span role="columnheader">Part</span><span role="columnheader" className="text-right">Qty</span><span role="columnheader">Last moved</span><span role="columnheader" className="text-right">Value</span></div>
                {d.dead.length === 0 && <p className="border-t border-line-soft py-4 text-sm text-ink-2">Nothing is stuck on the shelf.</p>}
                {d.dead.map((r) => (
                  <div key={r.id} role="row" className="grid grid-cols-[minmax(0,1.6fr)_50px_80px_90px] items-center gap-2.5 border-t border-line-soft px-1 py-2.5 text-sm">
                    <Link role="cell" href={`/app/parts/${r.id}`} className="truncate font-semibold hover:underline">{r.name}</Link><span role="cell" className="text-right tabular-nums">{fmtQty(r.onHand)}</span><span role="cell">{lastMoved(r.lastMovedAt)}</span><span role="cell" className="text-right font-semibold tabular-nums">{formatPaise(r.valuePaise)}</span>
                  </div>
                ))}
              </div></div>
              <div className="flex items-center justify-between rounded-xl bg-paper px-3 py-2.5 text-sm"><span>Money stuck</span><strong className="text-bad">{formatPaise(d.deadTotalPaise)}</strong></div>
              <span className="text-[13px] text-muted">Try a discount in the next estimate, or return to the supplier with a debit note. <Link href="/app/purchases/return" className="underline">Return to supplier</Link></span>
            </section>
          </div>
          <section aria-labelledby="sv-f" className={SEC}>
            <h2 id="sv-f" className="font-sans text-[17px] font-[650]">Fast movers</h2>
            <div className="overflow-x-auto"><div role="table" aria-label="Fast movers" className="min-w-[480px]">
              <div role="row" className={`grid grid-cols-[32px_minmax(0,2fr)_110px_80px_90px] gap-2.5 px-1 py-2 ${TH}`}><span role="columnheader">#</span><span role="columnheader">Part</span><span role="columnheader" className="text-right">Used in 90 days</span><span role="columnheader" className="text-right">In stock</span><span role="columnheader" className="text-right">Cover</span></div>
              {d.fast.length === 0 && <p className="border-t border-line-soft py-4 text-sm text-ink-2">No parts used in the last 90 days.</p>}
              {d.fast.map((r, i) => (
                <div key={r.id} role="row" className="grid grid-cols-[32px_minmax(0,2fr)_110px_80px_90px] items-center gap-2.5 border-t border-line-soft px-1 py-2.5 text-sm">
                  <span role="cell" className="text-ink-2">{i + 1}</span><Link role="cell" href={`/app/parts/${r.id}`} className="truncate font-semibold hover:underline">{r.name}</Link><span role="cell" className="text-right tabular-nums">{fmtQty(r.used90)}</span><span role="cell" className="text-right tabular-nums">{fmtQty(r.onHand)}</span>
                  <span role="cell" className={`text-right font-semibold tabular-nums ${r.coverDays == null || r.coverDays < 15 ? "text-bad" : "text-ok"}`}>{r.coverDays == null ? "Out" : `${r.coverDays} days`}</span>
                </div>
              ))}
            </div></div>
            <span className="text-[13px] text-muted">Cover = days the stock lasts at the 90-day pace. Under 15 days: order soon. <Link href="/app/parts?low=1" className="underline">Open Low stock</Link></span>
          </section>
          <p className="text-[13px] text-ink-2">Only Owner and Accountant see stock value, because it shows buying prices. Manager and Mechanic do not.</p>
        </>
      )}
    </div>
  );
}
