"use client";
import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, type StockMovement } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { ErrorState, Loading, LinkButton, NoAccess, PageHeader, StatTile, TileGrid, ViewOnly } from "@/components/ui";

/** Where a movement came from: one click to the purchase / bill / job that caused it. */
export function movementLink(m: StockMovement): string | null {
  if (!m.refId) return null;
  if (m.refType === "purchase") return `/app/purchases/${m.refId}`;
  if (m.refType === "bill") return `/app/bills/${m.refId}`;
  if (m.refType === "job") return `/app/jobs/${m.refId}`;
  return null;
}
const TYPE: Record<StockMovement["type"], { label: string; cls: string }> = {
  in: { label: "In", cls: "bg-[#d8f3e1] text-[#135c32]" }, out: { label: "Out", cls: "bg-[#dde8fd] text-[#1d3f99]" },
  adjust: { label: "Adjust", cls: "bg-[#fdf0c8] text-[#7a4b05]" }, return: { label: "Return", cls: "bg-chip text-[#4a443b]" },
};
const REF: Record<StockMovement["refType"], string> = { purchase: "Purchase", job: "Job", bill: "Bill", count: "Stock count", manual: "Adjustment" };
const GRID = "grid grid-cols-[84px_84px_minmax(0,1fr)_64px_72px] items-center gap-2.5";

export default function PartPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan();
  const me = useMe();
  const q = useQuery({ queryKey: ["part", id], queryFn: () => api.part(id), enabled: can("stock.view") });
  if (!can("stock.view")) return <NoAccess need="View stock" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorState what="this part" error={q.error} onRetry={() => q.refetch()} />;
  const { part: p, movements } = q.data;
  const canEdit = can("stock.edit"); const canBuy = can("stock.costs");
  const state = p.negative ? { l: "Negative", c: "bg-bad-soft text-bad-ink" } : p.onHand <= 0 ? { l: "Out of stock", c: "bg-bad-soft text-bad-ink" } : p.low ? { l: "Low", c: "bg-[#fdf0c8] text-[#7a4b05]" } : { l: "In stock", c: "bg-[#d8f3e1] text-[#135c32]" };
  const marginPct = canBuy && p.buyPaise != null && p.sellPaise > 0 ? Math.round(((p.sellPaise - p.buyPaise) / p.sellPaise) * 100) : null;
  const facts: [string, string][] = [["Brand", p.brand ?? "—"], ["Unit", p.unit], ["HSN code", p.hsn ?? "—"], ["GST", `${p.gstRate}%`], ["Rack", p.rack ? `Rack ${p.rack}` : "—"]];
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-ink-2"><Link href="/app/parts" className="font-semibold">Inventory</Link><span aria-hidden>/</span><span>{p.name}</span></nav>
      <PageHeader title={p.name} subtitle={<>{[p.brand, p.partNo && "part no"].filter(Boolean).join(" · ")}{p.partNo && <> <span className="font-mono">{p.partNo}</span></>}</>}>
        {!canEdit && <ViewOnly />}
        {canEdit && <LinkButton href="/app/parts" variant="ghost">Adjust stock</LinkButton>}
        {can("purchases.manage") && <LinkButton href={`/app/purchases/new?partId=${id}`} variant="ghost">Buy this part</LinkButton>}
        {canEdit && <LinkButton href={`/app/parts/${id}/edit`}>Edit part</LinkButton>}
      </PageHeader>
      <div><span className={`inline-block rounded-full px-2.5 py-[3px] text-xs font-[650] ${state.c}`}>{state.l}</span>{!p.active && <span className="ml-2 inline-block rounded-full bg-chip px-2.5 py-[3px] text-xs font-[650] text-[#4a443b]">Not active</span>}</div>
      <TileGrid>
        <StatTile label="In stock now" value={`${fmtQty(p.onHand)} ${p.unit}`} note={p.rack ? `Rack ${p.rack}` : undefined} tone={p.negative || p.onHand <= 0 ? "owed" : undefined} />
        <StatTile label="Reorder level" value={fmtQty(p.reorderLevel)} note="Alert when stock drops below this" />
        {canBuy && <StatTile label="Buy price" value={formatPaise(p.buyPaise)} />}
        <StatTile label="Sell price" value={formatPaise(p.sellPaise)} note={`Before GST ${p.gstRate}%`} />
        {marginPct !== null && <StatTile label="Margin" value={`${marginPct}%`} note={`${formatPaise(p.sellPaise - (p.buyPaise ?? 0))} on each ${p.unit}`} tone="in" />}
      </TileGrid>
      <div className="flex flex-wrap items-start gap-5">
        <section aria-labelledby="mv-h" className="min-w-0 flex-[999_1_560px] overflow-x-auto rounded-2xl border border-line bg-card p-[18px]">
          <h2 id="mv-h" className="mb-2.5 font-sans text-[17px] font-[650]">Movement history</h2>
          {movements.length === 0 ? <p className="py-4 text-sm text-ink-2">No movements yet.</p> : (
            <div role="table" aria-label="Movements" className="min-w-[520px]">
              <div role="row" className={`${GRID} px-1 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2`}><span role="columnheader">Date</span><span role="columnheader">Type</span><span role="columnheader">Reference</span><span role="columnheader" className="text-right">Qty</span><span role="columnheader" className="text-right">Balance</span></div>
              {movements.map((m) => {
                const href = movementLink(m); const t = TYPE[m.type];
                return (
                  <div key={m.id} role="row" className={`${GRID} border-t border-line-soft px-1 py-2.5 text-sm`}>
                    <span role="cell">{fmtDate(m.createdAt)}</span>
                    <span role="cell"><span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${t.cls}`}>{t.label}</span></span>
                    <span role="cell" className="flex min-w-0 flex-col">{href ? <Link href={href} className="font-semibold underline">{REF[m.refType]}</Link> : <span className="font-semibold">{REF[m.refType]}</span>}{m.note && <span className="truncate text-[13px] text-muted">{m.note}</span>}</span>
                    <span role="cell" className={`text-right font-semibold tabular-nums ${m.qty > 0 ? "text-money-in" : m.qty === 0 ? "text-muted" : ""}`}>{m.qty > 0 ? "+" : m.qty < 0 ? "−" : ""}{fmtQty(Math.abs(m.qty))}</span>
                    <span role="cell" className={`text-right tabular-nums ${m.negative ? "text-bad" : ""}`}>{fmtQty(m.balanceAfter)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <section aria-labelledby="in-h" className="rounded-2xl border border-line bg-card p-[18px]">
            <h2 id="in-h" className="mb-2 font-sans text-[17px] font-[650]">Details</h2>
            {facts.map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-t border-line-soft py-2 text-sm first:border-t-0"><span className="text-ink-2">{k}</span><span className="font-semibold">{v}</span></div>)}
          </section>
          <p className="text-[13px] leading-normal text-ink-2">{canEdit ? "Every change to this part is written to the audit log with your name." : "You can see this part but not change it."}</p>
        </aside>
      </div>
    </div>
  );
}
