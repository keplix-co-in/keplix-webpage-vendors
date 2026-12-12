"use client";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type Part } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Crumb, EmptyState, ErrorState, LinkButton, Loading, NoAccess, PageHeader, StatTile, TileGrid, ViewOnly } from "@/components/ui";

/** Suggested quantity brings a part back to about twice its level (board rule). */
const suggest = (p: Part) => Math.max(1, Math.ceil(p.reorderLevel * 2 - p.onHand));

/**
 * Low stock board: parts below their level, grouped by the supplier last bought from. Needs stock.view.
 * Order value uses buy price, so it needs stock.costs (Owner, Accountant). Creating the PO needs purchases.manage.
 */
export default function LowStock() {
  const can = useCan(); const me = useMe();
  const ok = can("stock.view"); const costs = can("stock.costs"); const manage = can("purchases.manage");
  const parts = useQuery({ queryKey: ["parts", "all"], queryFn: () => api.parts({}), enabled: ok });
  const suppliers = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers, enabled: ok && can("suppliers.view") });
  const low = useMemo(() => (parts.data ?? []).filter((p) => p.onHand < p.reorderLevel), [parts.data]);
  const watch = useMemo(() => (parts.data ?? []).filter((p) => p.reorderLevel > 0 && p.onHand === p.reorderLevel), [parts.data]);
  if (!ok) return <NoAccess need="See low stock" person={me.data?.user.name} role={me.data?.role.name} />;
  const total = low.reduce((s, p) => s + suggest(p) * (p.buyPaise ?? 0), 0);
  // The API does not say which supplier a part usually comes from, so parts are listed under one "Order from your supplier" group
  // and the PO page lets the owner pick the supplier. (Grouping by last-bought supplier needs a parts->supplier link.)
  const sup = suppliers.data?.filter((s) => s.active) ?? [];
  const grid = costs ? "minmax(0,2fr) 80px 70px 120px 100px" : "minmax(0,2fr) 80px 70px 120px";
  const prefill = low.map((p) => `${p.id}:${suggest(p)}`).join(",");
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/parts" label="Inventory" here="Low stock" />
      <PageHeader title="Low stock" subtitle="Parts that are below the level you set. Order them from the supplier you usually buy from.">
        {!manage && <ViewOnly />}
        <LinkButton href="/app/parts" variant="ghost">Open inventory</LinkButton>
      </PageHeader>
      {parts.isLoading && <Loading />}
      {parts.error && <ErrorState what="low stock" error={parts.error} onRetry={() => parts.refetch()} />}
      {parts.data && low.length === 0 && <EmptyState title="Everything is above its level. Nothing to order today." body="We check again every time stock changes." />}
      {low.length > 0 && (
        <>
          <TileGrid>
            <StatTile label="Parts below level" value={low.length} note={`Out of stock: ${low.filter((p) => p.onHand <= 0).length}`} tone="owed" />
            <StatTile label="Suppliers to call" value={1} note="Pick the supplier on the order" />
            {costs && <StatTile label="Order value" value={formatPaise(total)} note="At buy price, before GST" />}
          </TileGrid>
          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-[18px]">
            <div className="flex flex-wrap items-center justify-between gap-3"><span className="font-bold">Parts to order</span><span className="text-[13px] text-ink-2">{low.length} parts to order</span></div>
            <div role="table" aria-label="Low stock" className="overflow-x-auto"><div className="min-w-[560px]">
              <div role="row" style={{ display: "grid", gridTemplateColumns: grid, gap: 10 }} className="px-1 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2">
                <span role="columnheader">Part</span><span role="columnheader" className="text-right">In stock</span><span role="columnheader" className="text-right">Level</span><span role="columnheader" className="text-right">Suggested qty</span>{costs && <span role="columnheader" className="text-right">Cost</span>}
              </div>
              {low.map((p) => (
                <div role="row" key={p.id} style={{ display: "grid", gridTemplateColumns: grid, gap: 10 }} className="items-center border-t border-line-soft px-1 py-2.5 text-[15px]">
                  <span className="flex flex-wrap items-center gap-2">{p.name}<span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${p.onHand <= 0 ? "bg-[#fde0dc] text-[#9b1c1c]" : "bg-[#fdf0c8] text-[#7a4b05]"}`}>{p.onHand <= 0 ? "Out of stock" : "Low"}</span></span>
                  <span className="text-right tabular-nums">{fmtQty(p.onHand)}</span><span className="text-right tabular-nums">{fmtQty(p.reorderLevel)}</span><span className="text-right tabular-nums">{fmtQty(suggest(p))}</span>
                  {costs && <span className="text-right tabular-nums">{formatPaise(suggest(p) * (p.buyPaise ?? 0))}</span>}
                </div>
              ))}
            </div></div>
            {manage && <div><LinkButton href={`/app/purchases/orders/new?fill=${encodeURIComponent(prefill)}`}>Create PO ({low.length} parts)</LinkButton></div>}
          </section>
        </>
      )}
      {watch.length > 0 && (
        <section className="flex flex-col gap-1.5 rounded-2xl border border-line bg-card p-[18px]">
          <span className="font-bold">Right at the level, watch these</span>
          {watch.map((p) => <span key={p.id} className="text-sm text-ink-2">{p.name} · {fmtQty(p.onHand)} in stock, level {fmtQty(p.reorderLevel)}</span>)}
        </section>
      )}
      <p className="text-[13px] text-muted">Suggested quantity brings each part back to about twice its level. Change the numbers on the purchase order. {manage ? "Owner and Manager can create purchase orders." : "You can see this list but not create orders."}</p>
    </div>
  );
}
