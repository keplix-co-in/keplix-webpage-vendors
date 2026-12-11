"use client";
import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, type StockMovement } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { formatPlate } from "@/lib/plate";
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
const GRID = "grid grid-cols-[72px_72px_minmax(0,1fr)_56px_64px_80px] items-center gap-2.5";
const SEC = "rounded-2xl border border-line bg-card p-[18px]";
const dShort = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" });

export default function PartPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan();
  const me = useMe();
  const q = useQuery({ queryKey: ["part", id], queryFn: () => api.part(id), enabled: can("stock.view") });
  if (!can("stock.view")) return <NoAccess need="View stock" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorState what="this part" error={q.error} onRetry={() => q.refetch()} />;
  const { part: p, movements, usedOnJobs, usedToday, suppliers, lastBuy } = q.data;
  const canEdit = can("stock.edit"); const canBuy = can("stock.costs");
  const canSell = can(["jobs.prices", "stock.edit", "stock.costs"]);
  const isMechanic = !canEdit && !canBuy;
  const state = p.negative ? { l: "Negative", c: "bg-bad-soft text-bad-ink" } : p.onHand <= 0 ? { l: "Out of stock", c: "bg-bad-soft text-bad-ink" } : p.low ? { l: "Low", c: "bg-[#fdf0c8] text-[#7a4b05]" } : { l: "In stock", c: "bg-[#d8f3e1] text-[#135c32]" };
  const marginPct = canBuy && p.buyPaise != null && p.sellPaise > 0 ? Math.round(((p.sellPaise - p.buyPaise) / p.sellPaise) * 100) : null;
  const lastRef = lastBuy ? (lastBuy.entryNo ? `PB-${String(lastBuy.entryNo).padStart(4, "0")}` : lastBuy.billNo) : null;
  const facts: [string, string][] = [["Brand", p.brand ?? "—"], ["Category", p.category ?? "—"], ["Unit", p.unit], ["HSN code", p.hsn ?? "—"], ["GST", `${p.gstRate}%`]];
  if (canSell) facts.push(["MRP", p.mrpPaise ? formatPaise(p.mrpPaise) : "—"]);
  facts.push(["Rack", p.rack ? `Rack ${p.rack}` : "—"], ["Barcode", p.barcode ?? "Not made yet"]);
  const note = isMechanic ? "You can see how many are on the shelf and where. Prices stay with the Owner and Manager. Use Ask for this part and the counter will order it."
    : !canBuy ? "Managers see the sell price and the stock. Buy price and margin stay with the Owner and Accountant."
    : !canEdit ? "Accountant can view stock and prices but cannot change them."
    : "Every change to this part is written to the audit log with your name.";
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-ink-2"><Link href="/app/parts" className="font-semibold">Inventory</Link><span aria-hidden>/</span><span>{p.name}</span></nav>
      <PageHeader title={p.name} subtitle={<>{[p.brand, p.partNo && "part no"].filter(Boolean).join(" · ")}{p.partNo && <> <span className="font-mono">{p.partNo}</span></>}</>}>
        {!canEdit && can("stock.view") && !isMechanic && <ViewOnly />}
        {isMechanic && <LinkButton href="/app/purchases/orders" variant="ghost">Ask for this part</LinkButton>}
        {canEdit && <LinkButton href={`/app/parts/${id}/label`} variant="ghost">Print label</LinkButton>}
        {canEdit && <LinkButton href="/app/parts" variant="ghost">Adjust stock</LinkButton>}
        {can("purchases.manage") && <LinkButton href={`/app/purchases/new?partId=${id}`} variant="ghost">Buy this part</LinkButton>}
        {canEdit && <LinkButton href={`/app/parts/${id}/edit`}>Edit part</LinkButton>}
      </PageHeader>
      <div className="flex flex-wrap gap-2">
        <span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${state.c}`}>{state.l}</span>
        {p.category && <span className="rounded-full bg-chip px-2.5 py-[3px] text-xs font-[650] text-[#4a443b]">{p.category}</span>}
        {usedToday && <span className="rounded-full bg-[#dde8fd] px-2.5 py-[3px] text-xs font-[650] text-[#1d3f99]">Used on a job today</span>}
        {!p.active && <span className="rounded-full bg-chip px-2.5 py-[3px] text-xs font-[650] text-[#4a443b]">Not active</span>}
      </div>
      <TileGrid>
        <StatTile label="In stock now" value={`${fmtQty(p.onHand)} ${p.unit}`} note={p.rack ? `Rack ${p.rack}` : undefined} tone={p.negative || p.onHand <= 0 ? "owed" : undefined} />
        <StatTile label="Reorder level" value={fmtQty(p.reorderLevel)} note="Alert when stock drops below this" />
        {canBuy && <StatTile label="Buy price" value={formatPaise(p.buyPaise)} note={lastBuy ? `Last bill ${lastRef}, ${dShort(lastBuy.at)}` : undefined} />}
        {canSell && <StatTile label="Sell price" value={formatPaise(p.sellPaise)} note={`Before GST ${p.gstRate}%`} />}
        {marginPct !== null && <StatTile label="Margin" value={`${marginPct}%`} note={`${formatPaise(p.sellPaise - (p.buyPaise ?? 0))} on each ${p.unit}`} tone="in" />}
      </TileGrid>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <section aria-labelledby="mv-h" className={`${SEC} overflow-x-auto`}>
            <div className="mb-2.5 flex items-baseline justify-between gap-3"><h2 id="mv-h" className="font-sans text-[17px] font-[650]">Movement history</h2><Link href="/app/daybook" className="text-sm font-semibold underline">See every movement</Link></div>
            {movements.length === 0 ? <p className="py-4 text-sm text-ink-2">No movements yet.</p> : (
              <div role="table" aria-label="Movement history" className="min-w-[600px]">
                <div role="row" className={`${GRID} px-1 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2`}><span role="columnheader">Date</span><span role="columnheader">Type</span><span role="columnheader">Reference</span><span role="columnheader" className="text-right">Qty</span><span role="columnheader" className="text-right">Balance</span><span role="columnheader">By</span></div>
                {movements.map((m) => {
                  const href = movementLink(m); const t = TYPE[m.type]; const label = m.refLabel ?? REF[m.refType];
                  return (
                    <div key={m.id} role="row" className={`${GRID} border-t border-line-soft px-1 py-2.5 text-sm`}>
                      <span role="cell">{dShort(m.createdAt)}</span>
                      <span role="cell"><span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${t.cls}`}>{t.label}</span></span>
                      <span role="cell" className="flex min-w-0 flex-col">{href ? <Link href={href} className="font-semibold underline">{label}</Link> : <span className="font-semibold">{label}</span>}{(m.refDetail || m.note) && <span className="truncate text-[13px] text-muted">{m.refDetail ?? m.note}</span>}</span>
                      <span role="cell" className={`text-right font-semibold tabular-nums ${m.qty > 0 ? "text-money-in" : m.qty === 0 ? "text-muted" : ""}`}>{m.qty > 0 ? "+" : m.qty < 0 ? "−" : ""}{fmtQty(Math.abs(m.qty))}</span>
                      <span role="cell" className={`text-right tabular-nums ${m.negative ? "text-bad" : ""}`}>{fmtQty(m.balanceAfter)}</span>
                      <span role="cell" className="truncate text-ink-2">{m.by ?? "—"}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          <section aria-labelledby="job-h" className={SEC}>
            <h2 id="job-h" className="mb-2.5 font-sans text-[17px] font-[650]">Used on jobs</h2>
            {usedOnJobs.length === 0 ? <p className="py-2 text-sm text-ink-2">Not used on a job yet.</p> : usedOnJobs.map((j) => (
              <div key={`${j.jobId}-${j.at}`} className="flex items-start justify-between gap-3 border-t border-line-soft py-2.5 first:border-t-0 text-sm">
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2"><Link href={`/app/jobs/${j.jobId}`} className="font-semibold underline">J-{j.number}</Link>{j.plate && <span className="inline-flex items-center overflow-hidden rounded-md border border-ink text-[11px] font-bold"><span className="bg-[#1d3f99] px-1 text-white">IND</span><span className="px-1.5">{formatPlate(j.plate)}</span></span>}</span>
                  <span className="truncate text-ink-2">{[j.what, j.customer].filter(Boolean).join(", ")}</span>
                </span>
                <span className="shrink-0 text-ink-2">{dShort(j.at)}</span>
              </div>
            ))}
          </section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <section aria-labelledby="in-h" className={SEC}>
            <h2 id="in-h" className="mb-2 font-sans text-[17px] font-[650]">Details</h2>
            {facts.map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-t border-line-soft py-2 text-sm first:border-t-0"><span className="text-ink-2">{k}</span><span className="font-semibold">{v}</span></div>)}
          </section>
          <section aria-labelledby="fit-h" className={SEC}>
            <h2 id="fit-h" className="mb-2.5 font-sans text-[17px] font-[650]">Fits these vehicles</h2>
            {(p.fits ?? []).length === 0 ? <p className="text-sm text-ink-2">Not filled in yet.</p> : <div className="flex flex-wrap gap-2">{(p.fits ?? []).map((t) => <span key={t} className="rounded-full bg-chip px-3 py-1 text-[13px] font-semibold text-[#4a443b]">{t}</span>)}</div>}
          </section>
          {canBuy && (
            <section aria-labelledby="sp-h" className={SEC}>
              <div className="mb-2 flex items-baseline justify-between gap-3"><h2 id="sp-h" className="font-sans text-[17px] font-[650]">Suppliers</h2><Link href="/app/suppliers" className="text-sm font-semibold underline">All suppliers</Link></div>
              {(suppliers ?? []).length === 0 ? <p className="text-sm text-ink-2">Not bought from a supplier yet.</p> : (suppliers ?? []).map((s) => (
                <div key={s.supplierId} className="flex items-start justify-between gap-3 border-t border-line-soft py-2.5 first:border-t-0 text-sm">
                  <span className="flex flex-col"><Link href={`/app/suppliers/${s.supplierId}`} className="font-semibold hover:underline">{s.name}</Link><span className="text-[13px] text-muted">Last bought {dShort(s.at)} on {s.billNo}</span></span>
                  <span className="font-semibold tabular-nums">{formatPaise(s.ratePaise)}</span>
                </div>
              ))}
            </section>
          )}
          <p className="text-[13px] leading-normal text-ink-2">{note}</p>
        </aside>
      </div>
    </div>
  );
}
