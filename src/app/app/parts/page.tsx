import { PhoneSplit } from "@/components/phone";
import { PhStock } from "@/components/phone/PhStock";
"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Part } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Button, EmptyState, ErrorNote, ErrorState, LinkButton, Loading, NoAccess, PageHeader, StatTile, TileGrid, ViewOnly } from "@/components/ui";

const REASONS = ["Purchase received", "Used on a job", "Damaged or lost", "Count correction"];

function isLow(p: Part) { return p.low || p.negative || p.onHand <= 0; }

/** Inventory board: tiles, All/Low filter, stock table, Adjust panel. */
function PartsDesk() {
  const can = useCan();
  const me = useMe();
  const qc = useQueryClient();
  const [low, setLow] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("low") === "1");
  const [selId, setSelId] = useState<string | null>(null);
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const list = useQuery({ queryKey: ["parts", "all"], queryFn: () => api.parts({}), enabled: can("stock.view") });
  const canEdit = can("stock.edit");
  const canBuy = can("stock.costs");
  const parts = useMemo(() => list.data ?? [], [list.data]);
  const shown = low ? parts.filter(isLow) : parts;
  const sel = parts.find((p) => p.id === selId) ?? parts.find(isLow) ?? parts[0];
  const adjust = useMutation({
    mutationFn: () => api.adjustPart(sel!.id, { qty: delta, note: reason }),
    onSuccess: () => {
      setMsg(`${sel!.name}: ${reason}, saved by ${me.data?.user.name ?? "you"}.`); setDelta(0); setReason("");
      void qc.invalidateQueries({ queryKey: ["parts"] }); void qc.invalidateQueries({ queryKey: ["part"] });
    },
  });
  if (!can("stock.view")) return <NoAccess need="View stock" phone="Stock is not available to your role. Ask the owner if you need it. Roles are set in Staff and roles." person={me.data?.user.name} role={me.data?.role.name} />;

  const racks = new Set(parts.map((p) => p.rack).filter(Boolean)).size;
  const value = parts.reduce((s, p) => s + Math.max(p.onHand, 0) * (p.buyPaise ?? 0), 0);
  const lowCount = parts.filter(isLow).length;
  const grid = canBuy ? "minmax(0,2fr) 120px 90px 50px 70px 80px 80px 60px 90px" : "minmax(0,2fr) 120px 90px 50px 70px 80px 60px 90px";

  function download() {
    const head = ["Part", "Part no", "Brand", "In stock", "Min", "Rack", ...(canBuy ? ["Buy"] : []), "Sell", "GST"];
    const rows = parts.map((p) => [p.name, p.partNo ?? "", p.brand ?? "", fmtQty(p.onHand), fmtQty(p.reorderLevel), p.rack ?? "", ...(canBuy ? [String((p.buyPaise ?? 0) / 100)] : []), String(p.sellPaise / 100), `${p.gstRate}%`]);
    const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "stock-list.csv"; a.click(); URL.revokeObjectURL(a.href);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Inventory" subtitle="Parts in the shelf, how many are left and where they are kept.">
        {!canEdit && <ViewOnly />}
        <LinkButton href="/app/parts/low" variant="ghost">Low stock</LinkButton>
        <LinkButton href="/app/parts/movements" variant="ghost">Stock movements</LinkButton>
        {can("stock.costs") && <LinkButton href="/app/valuation" variant="ghost">Stock value</LinkButton>}
        {can("purchases.manage") && <LinkButton href="/app/purchases/new" variant="ghost">Enter purchase</LinkButton>}
        {canEdit && <LinkButton href="/app/parts/new">New part</LinkButton>}
        <Button variant="ghost" onClick={download} disabled={parts.length === 0}>Download stock list</Button>
      </PageHeader>
      {list.isLoading && <Loading />}
      {list.error && <ErrorState what="parts" error={list.error} onRetry={() => list.refetch()} />}
      {list.data && parts.length === 0 && <EmptyState title="No parts added yet" body="Add the parts you use most, with buy and sell price. Stock then goes down by itself on every job.">{canEdit && <LinkButton href="/app/parts/new" variant="ghost">Add first part</LinkButton>}</EmptyState>}
      {parts.length > 0 && (
        <>
          <TileGrid>
            <StatTile label="Parts in stock" value={parts.length} note="Different parts on the shelf" />
            <StatTile label="Low or out" value={lowCount} note="At or below the minimum" tone={lowCount ? "owed" : "in"} />
            <StatTile label="Racks" value={racks} note={[...new Set(parts.map((p) => p.rack?.[0]?.toUpperCase()).filter(Boolean))].sort().join(", ") || "Different racks in use"} />
            {canBuy && <StatTile label="Stock value" value={formatPaise(value)} note="Count times buy price" />}
          </TileGrid>
          <div className="flex flex-wrap items-center gap-3">
            <div role="group" aria-label="Filter" className="inline-flex gap-1 rounded-full bg-sunken p-1">
              {[["All parts", false], ["Low stock only", true]].map(([l, v]) => (
                <button key={String(l)} type="button" aria-pressed={low === v} onClick={() => setLow(v as boolean)}
                  className={`min-h-10 rounded-full px-4 text-sm font-[650] ${low === v ? "bg-white text-ink" : "text-ink-2"}`}>{String(l)}</button>
              ))}
            </div>
            <span className="text-sm text-ink-2">{shown.length} of {parts.length} parts</span>
          </div>
          <div className="flex flex-wrap items-start gap-5">
            <section aria-label="Stock table" className="min-w-0 flex-[999_1_700px] overflow-x-auto rounded-2xl border border-line bg-card p-[18px]">
              <div role="table" aria-label="Stock" className="min-w-[880px]">
                <div role="row" style={{ gridTemplateColumns: grid }} className="grid gap-2.5 px-1 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2">
                  <span role="columnheader">Part</span><span role="columnheader">Brand</span><span role="columnheader" className="text-right">In stock</span><span role="columnheader" className="text-right">Min</span><span role="columnheader">Rack</span>
                  {canBuy && <span role="columnheader" className="text-right">Buy</span>}<span role="columnheader" className="text-right">Sell</span><span role="columnheader" className="text-right">GST</span><span role="columnheader"><span className="sr-only">Action</span></span>
                </div>
                {shown.length === 0 && <p className="border-t border-line-soft py-6 text-center text-sm text-ink-2">Nothing is low on stock.</p>}
                {shown.map((p) => (
                  <div key={p.id} role="row" style={{ gridTemplateColumns: grid }} className={`grid items-center gap-2.5 border-t border-line-soft px-1 py-[11px] text-[15px] ${p.id === sel?.id ? "bg-[#fff8f2]" : ""}`}>
                    <span role="cell" className="flex min-w-0 flex-col gap-0.5"><Link href={`/app/parts/${p.id}`} className="truncate font-semibold hover:underline">{p.name}</Link><span className="text-xs text-muted">{p.partNo ?? ""}</span></span>
                    <span role="cell" className="truncate text-ink-2">{p.brand ?? "—"}</span>
                    <span role="cell" className="flex flex-col items-end gap-[3px] tabular-nums">
                      <span className={`font-[650] ${isLow(p) ? "text-bad" : ""}`}>{fmtQty(p.onHand)}</span>
                      {isLow(p) && <span className={`rounded-full px-2 py-px text-xs font-[650] ${p.onHand <= 0 ? "bg-bad-soft text-bad-ink" : "bg-[#fdf0c8] text-[#7a4b05]"}`}>{p.negative ? "Negative" : p.onHand === 0 ? "Out of stock" : "Low"}</span>}
                    </span>
                    <span role="cell" className="text-right tabular-nums text-ink-2">{fmtQty(p.reorderLevel)}</span>
                    <span role="cell" className="text-sm">{p.rack ? `Rack ${p.rack}` : "—"}</span>
                    {canBuy && <span role="cell" className="text-right tabular-nums">{formatPaise(p.buyPaise)}</span>}
                    <span role="cell" className="text-right font-semibold tabular-nums">{formatPaise(p.sellPaise)}</span>
                    <span role="cell" className="text-right tabular-nums text-ink-2">{p.gstRate}%</span>
                    <span role="cell" className="text-right"><button type="button" disabled={!canEdit} onClick={() => { setSelId(p.id); setDelta(0); setReason(""); setMsg(""); }} className="min-h-10 rounded-[10px] border border-line-strong bg-white px-3 text-sm font-semibold disabled:opacity-50">Adjust</button></span>
                  </div>
                ))}
              </div>
            </section>
            {sel && (
              <aside aria-labelledby="adj-h" className="flex min-w-0 flex-[1_1_320px] flex-col gap-3.5 rounded-2xl border border-line bg-card p-5">
                <h2 id="adj-h" className="font-sans text-[17px] font-[650]">Adjust stock</h2>
                <div className="flex flex-col gap-0.5 rounded-xl border border-line-soft bg-paper p-3"><span className="text-[15px] font-semibold">{sel.name}</span><span className="text-[13px] text-muted">{[sel.partNo, sel.rack && `Rack ${sel.rack}`, `now ${fmtQty(sel.onHand)}, minimum ${fmtQty(sel.reorderLevel)}`].filter(Boolean).join(" · ")}</span></div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button type="button" aria-label="Take one out" disabled={!canEdit} onClick={() => setDelta(delta - 1)} className="h-11 w-11 rounded-xl border border-line-strong bg-white text-[22px] disabled:opacity-50">−</button>
                  <span className="min-w-16 text-center text-[28px] font-bold tabular-nums">{delta > 0 ? "+" : delta < 0 ? "−" : ""}{Math.abs(delta)}</span>
                  <button type="button" aria-label="Add one" disabled={!canEdit} onClick={() => setDelta(delta + 1)} className="h-11 w-11 rounded-xl border border-line-strong bg-white text-[22px] disabled:opacity-50">+</button>
                  <span className="text-[13px] text-muted">New count: <strong className="text-ink">{fmtQty(sel.onHand + delta)}</strong></span>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-[13px] font-semibold text-ink-2">Reason (required)</span>
                  <div className="flex flex-wrap gap-2">
                    {REASONS.map((r) => <button key={r} type="button" aria-pressed={reason === r} disabled={!canEdit} onClick={() => setReason(r)} className={`min-h-10 rounded-[10px] border px-3 text-[13px] font-semibold disabled:opacity-50 ${reason === r ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{r}</button>)}
                  </div>
                </div>
                <Button disabled={!canEdit || adjust.isPending} onClick={() => { if (delta !== 0 && reason) adjust.mutate(); else setMsg("Choose a change and a reason first."); }}>Save adjustment</Button>
                <ErrorNote error={adjust.error} />
                {msg && <span role="status" className={`text-sm font-semibold ${msg.startsWith("Choose") ? "text-ink-2" : "text-ok"}`}>{msg}</span>}
                <span className="text-[13px] text-muted">Every change is kept with your name, the reason and the time.</span>
              </aside>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function Parts() { return <PhoneSplit phone={<PhStock />}><PartsDesk /></PhoneSplit>; }
