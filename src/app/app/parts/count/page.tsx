"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useIsOwner, useMe } from "@/hooks/useMe";
import { fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Button, Crumb, EmptyState, ErrorNote, ErrorState, Loading, NoAccess, PageHeader, StatTile, TileGrid, ViewOnly } from "@/components/ui";

const ST = { counting: ["Counting", "bg-[#dde8fd] text-[#1d3f99]"], waiting: ["Waiting for approval", "bg-[#fdf0c8] text-[#7a4b05]"], approved: ["Approved", "bg-[#d8f3e1] text-[#135c32]"] } as const;
const sign = (n: number) => (n > 0 ? `+${fmtQty(n)}` : n < 0 ? `−${fmtQty(Math.abs(n))}` : "0");

/**
 * Stock count board. Read: stock.edit or stock.costs. Count and send for approval: stock.edit. Approve / send back to recount: Owner
 * only (the server refuses everyone else). Rupee values need stock.costs. Differences are posted as audited adjustments on approval.
 */
export default function StockCount() {
  const can = useCan(); const me = useMe(); const owner = useIsOwner(); const qc = useQueryClient();
  const ok = can(["stock.edit", "stock.costs"]); const edit = can("stock.edit");
  const [rack, setRack] = useState("All racks");
  const list = useQuery({ queryKey: ["counts"], queryFn: api.stockCounts, enabled: ok });
  const latest = list.data?.[0];
  const doc = useQuery({ queryKey: ["count", latest?.id], queryFn: () => api.stockCount(latest!.id), enabled: ok && !!latest });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["counts"] }); void qc.invalidateQueries({ queryKey: ["count"] }); void qc.invalidateQueries({ queryKey: ["parts"] }); void qc.invalidateQueries({ queryKey: ["movements"] }); };
  const start = useMutation({ mutationFn: api.startStockCount, onSuccess: refresh });
  const line = useMutation({ mutationFn: (v: { partId: string; qty: number }) => api.countLine(latest!.id, v.partId, v.qty), onSuccess: (d) => qc.setQueryData(["count", latest?.id], d) });
  const act = useMutation({ mutationFn: (a: "submit" | "approve" | "recount") => api.countAction(latest!.id, a), onSuccess: refresh });
  if (!ok) return <NoAccess need="See stock counts" person={me.data?.user.name} role={me.data?.role.name} />;
  const c = doc.data;
  const racks = ["All racks", ...[...new Set((c?.lines ?? []).map((l) => l.rack?.[0]?.toUpperCase()).filter(Boolean) as string[])].sort().map((r) => `Rack ${r}`)];
  const shown = (c?.lines ?? []).filter((l) => rack === "All racks" || l.rack?.[0]?.toUpperCase() === rack.replace("Rack ", ""));
  const locked = !c || c.status !== "counting" || !edit;
  const open = c && c.status !== "approved";
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/parts" label="Inventory" here={c ? `Stock count ${c.label}` : "Stock count"} />
      <PageHeader title={c ? `Stock count ${c.label}` : "Stock count"} subtitle="Count what is really on the shelf, rack by rack. Differences are posted as an adjustment once the Owner approves.">
        {!edit && <ViewOnly />}
        {c && <span className={`rounded-full px-3 py-1 text-sm font-[650] ${ST[c.status][1]}`}>{ST[c.status][0]}</span>}
        {edit && (!c || c.status === "approved") && <Button onClick={() => start.mutate()} disabled={start.isPending}>Start a stock count</Button>}
      </PageHeader>
      <ErrorNote error={start.error ?? line.error ?? act.error} />
      {(list.isLoading || doc.isLoading) && <Loading />}
      {list.error && <ErrorState what="stock counts" error={list.error} onRetry={() => list.refetch()} />}
      {list.data && list.data.length === 0 && <EmptyState title="No stock count yet" body="Start a count to compare the shelf with what the app expects. Nothing changes until the Owner approves." />}
      {c && (
        <>
          <TileGrid>
            <StatTile label="Parts counted" value={`${c.lines.filter((l) => l.countedQty !== null).length} of ${c.summary.parts}`} note={`${racks.length - 1} racks`} />
            <StatTile label="With a difference" value={c.summary.withDifference} note={c.summary.withDifference ? "Check these again" : "Everything matches"} tone={c.summary.withDifference ? "owed" : "in"} />
            {c.summary.netPaise !== undefined && <StatTile label="Net difference" value={`${c.summary.netPaise < 0 ? "−" : c.summary.netPaise > 0 ? "+" : ""}${formatPaise(Math.abs(c.summary.netPaise))}`} note="At buy price" />}
          </TileGrid>
          <div className="flex flex-wrap items-start gap-5">
            <section className="min-w-0 flex-[999_1_640px] overflow-x-auto rounded-2xl border border-line bg-card p-[18px]">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div role="group" aria-label="Rack" className="inline-flex gap-1 rounded-full bg-sunken p-1">{racks.map((r) => <button key={r} type="button" aria-pressed={rack === r} onClick={() => setRack(r)} className={`min-h-10 rounded-full px-4 text-sm font-[650] ${rack === r ? "bg-white text-ink" : "text-ink-2"}`}>{r}</button>)}</div>
                <span className="text-sm text-ink-2">Counted by {c.startedBy ?? "your team"} · started {new Date(c.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}</span>
              </div>
              <div role="table" aria-label="Count" className="min-w-[640px]">
                <div role="row" className="grid grid-cols-[minmax(0,2fr)_70px_80px_160px_90px_90px] gap-2.5 px-1 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2"><span>Part</span><span>Rack</span><span className="text-right">Expected</span><span className="text-center">Counted</span><span className="text-right">Difference</span>{c.summary.netPaise !== undefined && <span className="text-right">Value</span>}</div>
                {shown.map((l) => { const cnt = l.countedQty ?? l.expectedQty; return (
                  <div role="row" key={l.id} className={`grid grid-cols-[minmax(0,2fr)_70px_80px_160px_90px_90px] items-center gap-2.5 border-t border-line-soft px-1 py-2 text-[15px] ${l.diffQty ? "bg-[#fff8f2]" : ""}`}>
                    <span className="flex flex-col"><span>{l.name}</span><span className="text-xs text-muted">{l.partNo}</span></span><span>{l.rack ? `Rack ${l.rack}` : "—"}</span><span className="text-right tabular-nums">{fmtQty(l.expectedQty)}</span>
                    <span className="flex items-center justify-center gap-2"><Button variant="ghost" size="sm" aria-label={`Less ${l.name}`} disabled={locked || cnt <= 0 || line.isPending} onClick={() => line.mutate({ partId: l.partId, qty: cnt - 1 })}>−</Button><span className="w-10 text-center font-bold tabular-nums">{fmtQty(cnt)}</span><Button variant="ghost" size="sm" aria-label={`More ${l.name}`} disabled={locked || line.isPending} onClick={() => line.mutate({ partId: l.partId, qty: cnt + 1 })}>+</Button></span>
                    <span className={`text-right font-bold tabular-nums ${l.diffQty < 0 ? "text-bad" : l.diffQty > 0 ? "text-ok" : "text-ink-2"}`}>{sign(l.diffQty)}</span>
                    {c.summary.netPaise !== undefined && <span className="text-right tabular-nums">{l.diffQty ? `${l.diffQty < 0 ? "−" : "+"}${formatPaise(Math.abs(l.valuePaise ?? 0))}` : "—"}</span>}
                  </div>); })}
              </div>
            </section>
            <aside className="flex min-w-[260px] flex-1 flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]">
              <h2 className="text-lg font-bold">Finish this count</h2>
              {[["1", "Count every part", "Type what you really see on each rack.", true], ["2", "Send for approval", "Differences are listed with their value.", c.status !== "counting"], ["3", "Owner approves", "Stock is corrected and logged.", c.status === "approved"]].map(([n, t, d, done]) => (
                <div key={String(n)} className="flex gap-3"><span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${done ? "bg-[#135c32] text-white" : "bg-[#f2efe8]"}`}>{n}</span><span className="flex flex-col"><span className="font-semibold">{t}</span><span className="text-[13px] text-ink-2">{d}</span></span></div>))}
              {c.status === "counting" && edit && <Button onClick={() => act.mutate("submit")} disabled={act.isPending}>Send for approval</Button>}
              {c.status === "waiting" && owner && <><Button onClick={() => act.mutate("approve")} disabled={act.isPending}>Approve and post adjustment</Button><Button variant="ghost" onClick={() => act.mutate("recount")} disabled={act.isPending}>Send back to recount</Button></>}
              {c.status === "waiting" && !owner && <span className="text-sm text-ink-2">Waiting for the Owner to approve. The Manager cannot approve a count.</span>}
              {c.status === "approved" && <span className="text-sm font-semibold text-ok">Approved by {c.approvedBy ?? "the Owner"}. {c.summary.withDifference} adjustments posted, see <Link href="/app/parts/movements" className="underline">Stock movements</Link>.</span>}
              {open && c.status === "counting" && !edit && <span className="text-sm text-ink-2">Only Owner and Manager can count.</span>}
            </aside>
          </div>
        </>
      )}
      <p className="text-[13px] text-muted">Adjustments are kept with {c?.label ?? "the count"}, the name of who counted and who approved.</p>
    </div>
  );
}
