"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Button, Crumb, EmptyState, ErrorState, Loading, NoAccess, PageHeader, StatTile, TileGrid } from "@/components/ui";

/** Stock value board. Needs stock.costs (buy prices). Dead stock, fast movers, categories and turnover need usage data the API does not return, so they are left out. */
export default function Valuation() {
  const can = useCan(); const me = useMe();
  const q = useQuery({ queryKey: ["valuation"], queryFn: api.valuation, enabled: can("stock.costs") });
  if (!can("stock.costs")) return <NoAccess need="See stock value" person={me.data?.user.name} role={me.data?.role.name} />;
  const d = q.data;
  const sorted = d ? [...d.parts].sort((a, b) => b.valuePaise - a.valuePaise) : [];
  const max = sorted[0]?.valuePaise || 1;
  const pieces = d ? d.parts.reduce((s, p) => s + Math.max(p.onHand, 0), 0) : 0;
  const out = d ? d.parts.filter((p) => p.onHand <= 0) : [];
  function download() {
    const csv = [["Part", "In stock", "Unit", "Buy price", "Value"], ...sorted.map((p) => [p.name, fmtQty(p.onHand), p.unit, p.buyPaise / 100, p.valuePaise / 100])].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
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
            <StatTile label="Stock value at cost" value={formatPaise(d.totalValuePaise)} note={`${d.parts.length} parts · ${fmtQty(pieces)} pieces`} />
            <StatTile label="Out of stock" value={out.length} note={out.length ? out.slice(0, 2).map((p) => p.name).join(", ") : "Nothing is out"} tone={out.length ? "owed" : "in"} />
            {d.negativeCount > 0 && <StatTile label="Negative stock" value={d.negativeCount} note="Counted as 0 in the value" tone="owed" href="/app/parts" />}
          </TileGrid>
          <section className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
            <h2 className="font-sans text-[17px] font-[650]">Value by part (at cost)</h2>
            <div className="flex flex-col gap-2.5">
              {sorted.map((p) => (
                <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_minmax(60px,2fr)_84px] items-center gap-3 text-sm sm:grid-cols-[minmax(0,1.2fr)_2fr_96px]">
                  <Link href={`/app/parts/${p.id}`} className="truncate font-semibold hover:underline">{p.name}</Link>
                  <span className="h-2.5 overflow-hidden rounded-full bg-sunken"><span className="block h-2.5 rounded-full bg-accent" style={{ width: `${Math.round((p.valuePaise / max) * 100)}%` }} /></span>
                  <span className="text-right font-semibold tabular-nums">{formatPaise(p.valuePaise)}</span>
                </div>
              ))}
            </div>
            <span className="text-[13px] text-muted">Stock count × what you paid. Parts that are out of stock add nothing.</span>
          </section>
          <p className="text-[13px] text-ink-2">Only roles that can see buying prices see stock value.</p>
        </>
      )}
    </div>
  );
}
