"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PoStatus } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Button, ErrorNote, ErrorState, Input, LinkButton, Loading, NoAccess, PageHeader, StatTile, TileGrid, ViewOnly } from "@/components/ui";

const SEC = "rounded-2xl border border-line bg-card p-[18px]";
const CHIP: Record<PoStatus, { l: string; cls: string }> = {
  sent: { l: "Sent", cls: "bg-[#fdf0c8] text-[#7a4b05]" }, partial: { l: "Partly received", cls: "bg-[#dde8fd] text-[#1d3f99]" },
  received: { l: "Received", cls: "bg-[#d8f3e1] text-[#135c32]" }, cancelled: { l: "Cancelled", cls: "bg-[#fde0dc] text-[#9b1c1c]" },
};
const DOT: Record<string, string> = { received: "bg-[#15803d]", sent: "bg-[#1d3f99]", cancelled: "bg-[#b42318]", info: "bg-[#b8b1a3]" };
const stamp = (d: string) => { const t = new Date(d); const o = { timeZone: "Asia/Kolkata" } as const; return `${t.toLocaleDateString("en-IN", { ...o, day: "numeric", month: "short" })} ${t.toLocaleTimeString("en-IN", { ...o, hour: "numeric", minute: "2-digit" })}`; };
export const poNo = (n: number) => `PO-${String(n).padStart(4, "0")}`;

/** Purchase order detail (PODetail board). View: purchases.manage or suppliers.view. Receive / cancel: purchases.manage. Rates need stock.costs. */
export default function PoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const allowed = can(["purchases.manage", "suppliers.view"]);
  const manage = can("purchases.manage"); const costs = can("stock.costs");
  const q = useQuery({ queryKey: ["purchase-order", id], queryFn: () => api.purchaseOrder(id), enabled: allowed });
  const [now, setNow] = useState<Record<string, string>>({});
  const [bill, setBill] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["purchase-order"] }); void qc.invalidateQueries({ queryKey: ["purchase-orders"] }); };
  const cancel = useMutation({ mutationFn: () => api.cancelPurchaseOrder(id), onSuccess: () => { setConfirmCancel(false); refresh(); } });
  const sent = useMutation({ mutationFn: () => api.markPoSent(id, "whatsapp"), onSuccess: refresh });
  if (!allowed) return <NoAccess need="View purchase orders" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  const o = q.data;
  if (!o) return <ErrorState what="this order" error={q.error} onRetry={() => q.refetch()} />;
  const open = o.status === "sent" || o.status === "partial";
  const canReceive = open && manage;
  const st = CHIP[o.status];
  const note = o.status === "sent" ? "Waiting for the supplier. Nothing has arrived yet."
    : o.status === "partial" ? `${fmtQty(o.receivedQty)} of ${fmtQty(o.orderedQty)} parts have arrived. The rest are still to come.`
    : o.status === "received" ? "Everything has arrived."
    : `Cancelled${o.cancelledAt ? ` on ${fmtDate(o.cancelledAt)}` : ""}.`;
  const entered = (l: (typeof o.lines)[number]) => Math.min(Math.max(Number(now[l.id] ?? l.pendingQty) || 0, 0), l.pendingQty);
  const q2 = o.lines.filter((l) => entered(l) > 0).map((l) => `${l.id}:${entered(l)}`).join(",");
  const recvHref = `/app/purchases/new?po=${id}&bill=${encodeURIComponent(bill)}&q=${q2}`;
  const GRID = costs ? "grid-cols-[minmax(0,2fr)_64px_72px_64px_92px_80px_90px]" : "grid-cols-[minmax(0,2fr)_64px_72px_64px_92px]";
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3.5">
        <Link href="/app/purchases/orders" className="text-sm font-semibold text-ink-2">← Parts orders</Link>
        <PageHeader title={poNo(o.poNo)} subtitle={`Purchase order to ${o.supplier?.name ?? "the supplier"}. Tick off what arrived and stock updates itself.`}>
          {!manage && <ViewOnly />}
          <Button variant="ghost" onClick={() => window.print()}>Download PDF</Button>
          {open && manage && !confirmCancel && <Button variant="ghost" onClick={() => setConfirmCancel(true)}>Cancel order</Button>}
          {confirmCancel && <><span className="text-sm font-semibold">Cancel this order?</span><Button variant="danger" disabled={cancel.isPending} onClick={() => cancel.mutate()}>Yes, cancel it</Button><Button variant="ghost" onClick={() => setConfirmCancel(false)}>Keep it</Button></>}
        </PageHeader>
      </div>
      <ErrorNote error={cancel.error ?? sent.error} />
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-card px-4 py-3"><span className="text-[13px] text-ink-2">Status</span><span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${st.cls}`}>{st.l}</span><span className="text-sm text-ink-2">{note}</span></div>
      <TileGrid>
        {costs && <StatTile label="Order value" value={formatPaise(o.valuePaise)} note="With GST" />}
        <StatTile label="Parts ordered" value={fmtQty(o.orderedQty)} note={`${o.lines.length} parts`} />
        <StatTile label="Parts pending" value={fmtQty(o.pendingQty)} note={o.status === "cancelled" ? "Order cancelled" : o.pendingQty ? "Still to arrive" : "Nothing pending"} tone={o.pendingQty ? undefined : "in"} />
      </TileGrid>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <section aria-labelledby="pd-a" className={`${SEC} flex flex-col gap-3.5`}>
            <h2 id="pd-a" className="font-sans text-[17px] font-[650]">Receive goods</h2>
            <div className="overflow-x-auto"><div role="table" aria-label="PO receive" className="min-w-[560px]">
              <div role="row" className={`grid ${GRID} gap-2.5 px-1 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2`}><span role="columnheader">Part</span><span role="columnheader" className="text-right">Ordered</span><span role="columnheader" className="text-right">Received</span><span role="columnheader" className="text-right">Pending</span><span role="columnheader" className="text-right">Receive now</span>{costs && <><span role="columnheader" className="text-right">Rate</span><span role="columnheader" className="text-right">Amount</span></>}</div>
              {o.lines.map((l) => (
                <div key={l.id} role="row" className={`grid ${GRID} items-center gap-2.5 border-t border-line-soft px-1 py-2.5 text-sm`}>
                  <span role="cell" className="font-semibold">{l.part?.name ?? "Part"}</span>
                  <span role="cell" className="text-right tabular-nums">{fmtQty(l.qty)}</span>
                  <span role="cell" className="text-right tabular-nums">{fmtQty(l.receivedQty)}</span>
                  <span role="cell" className="text-right tabular-nums">{o.status === "cancelled" ? 0 : fmtQty(l.pendingQty)}</span>
                  <span role="cell" className="text-right"><Input aria-label={`Receive now: ${l.part?.name}`} inputMode="decimal" disabled={!canReceive || l.pendingQty <= 0} value={canReceive && l.pendingQty > 0 ? (now[l.id] ?? String(l.pendingQty)) : "0"} onChange={(e) => setNow({ ...now, [l.id]: e.target.value })} className="min-h-10 text-right" /></span>
                  {costs && <><span role="cell" className="text-right tabular-nums">{formatPaise(l.ratePaise)}</span><span role="cell" className="text-right font-semibold tabular-nums">{formatPaise(Math.round(l.qty * (l.ratePaise ?? 0)))}</span></>}
                </div>
              ))}
            </div></div>
            {canReceive && (
              <>
                <div className="flex flex-wrap items-end gap-3">
                  <div className="min-w-56 flex-1"><label className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">Supplier bill no.</span><Input value={bill} onChange={(e) => setBill(e.target.value)} placeholder="GAP/2251" className="font-mono" /></label></div>
                  <LinkButton href={recvHref}>Receive and create purchase entry</LinkButton>
                </div>
                <span className="text-[13px] text-muted">This opens a purchase entry with these quantities filled in. Stock goes up when you save it.</span>
              </>
            )}
            {o.status === "received" && <span className="text-sm font-semibold text-ok">All parts received.{o.bills?.[0] && <> Purchase entry {o.bills[0].entryNo ? `PB-${String(o.bills[0].entryNo).padStart(4, "0")}` : o.bills[0].billNo} was created.</>} <Link href="/app/purchases" className="underline">Open purchases</Link></span>}
            {o.status === "cancelled" && <span className="text-sm text-ink-2">This order was cancelled{o.cancelledAt ? ` on ${fmtDate(o.cancelledAt)}` : ""}. Nothing was received and nothing is owed.</span>}
          </section>
          <section aria-labelledby="pd-b" className={SEC}>
            <h2 id="pd-b" className="mb-3 font-sans text-[17px] font-[650]">Order history</h2>
            <ol className="flex flex-col gap-3">
              {(o.events ?? []).map((h) => (
                <li key={h.id} className="flex items-start gap-3"><span aria-hidden className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[h.kind] ?? DOT.info}`} /><span className="flex flex-col"><span className="text-sm font-semibold">{h.what}</span><span className="text-[13px] text-muted">{stamp(h.at)}{h.by ? ` · ${h.by}` : ""}</span></span></li>
              ))}
            </ol>
          </section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <section aria-labelledby="pd-s" className={SEC}>
            <h2 id="pd-s" className="mb-2 font-sans text-[17px] font-[650]">Order details</h2>
            {([
              ["Supplier", o.supplier ? (can("suppliers.view") && costs ? <Link href={`/app/suppliers/${o.supplier.id}`} className="font-semibold underline">{o.supplier.name}</Link> : <b>{o.supplier.name}</b>) : "—"],
              ["Ordered on", `${fmtDate(o.createdAt)}${o.orderedBy ? `, by ${o.orderedBy}` : ""}`],
              ["Expected by", o.expectedOn ? fmtDate(o.expectedOn) : "—"],
              ["Sent on", o.sentAt ? `${o.sentVia === "whatsapp" ? "WhatsApp" : o.sentVia}, ${stamp(o.sentAt)}` : "Not sent yet"],
              ...(costs ? [["Order value (with GST)", formatPaise(o.valuePaise)] as [string, string]] : []),
            ] as [string, React.ReactNode][]).map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-t border-line-soft py-2 text-sm first:border-t-0"><span className="text-ink-2">{k}</span><span className="text-right font-semibold">{v}</span></div>)}
            {open && manage && !o.sentAt && <Button variant="ghost" size="sm" disabled={sent.isPending} onClick={() => sent.mutate()}>Mark as sent on WhatsApp</Button>}
          </section>
          <p className="text-[13px] leading-normal text-ink-2">Owner and Manager receive goods. Accountant can view and sees rates.</p>
        </aside>
      </div>
    </div>
  );
}
