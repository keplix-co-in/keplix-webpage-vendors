"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PartDetail, type StockMovement } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { useLocked } from "@/hooks/useLocked";
import { fmtQty } from "@/lib/dates";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { ErrorNote, ErrorState, Loading } from "@/components/ui";
import { FIELD_INPUT, FIELD_LABEL, FOOT_NOTE, NoAccess, Page, TitleBlock, btnClass } from "@/components/work";
import { CARD, Pill, SMALL_BTN, ViewOnlyPill, dShort } from "./kit";

const HISTORY_COLS = "70px minmax(0,1.1fr) minmax(0,1.8fr) minmax(0,1fr) 70px 60px";
const REASONS = [tk("Damaged or lost"), tk("Counted again"), tk("Used, not on a bill"), tk("Other")];
const rupees = (paise?: number | null) => (paise == null ? "" : String(paise / 100));

/** What happened, in plain words, from one stock movement. */
function whatHappened(m: StockMovement, tr: ReturnType<typeof useT>) {
  if (m.type === "in") return m.refLabel ? tr("Bought on {a}", { a: `${m.refLabel}${m.refDetail ? `, ${m.refDetail}` : ""}` }) : tr("Stock added");
  if (m.type === "out") return m.refLabel ? tr("Used on {a}", { a: m.refDetail ? `${m.refLabel}, ${m.refDetail}` : m.refLabel }) : tr("Used");
  if (m.type === "return") return m.note ?? tr("Returned to supplier");
  return `${tr("Corrected:")} ${m.note ? tr(m.note) : ""}`.trim();
}

/** Part board (canvas page 8): details, correct stock and stock history on one page. `id` null opens it with empty boxes (Add part). */
export function PartPage({ id }: { id: string | null }) {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe();
  const allowed = can("stock.view") && can(["stock.edit", "stock.costs"]); // GET /parts/:id needs stock.view
  const q = useQuery({ queryKey: ["part", id], queryFn: () => api.part(id!), enabled: allowed && !!id });
  if (!allowed) return <Page><NoAccess need={tr("View stock")} person={me?.user.name} role={me?.role.name} /></Page>;
  if (id && q.isLoading) return <Loading />;
  if (id && !q.data) return <ErrorState what={tr("this part")} error={q.error} onRetry={() => q.refetch()} />;
  return <PartBody key={q.data?.part.id ?? "new"} id={id} d={q.data} />;
}

function PartBody({ id, d }: { id: string | null; d?: PartDetail }) {
  const tr = useT();
  const router = useRouter(); const qc = useQueryClient(); const can = useCan();
  const locked = useLocked("stock");
  const p = d?.part;
  const canEdit = can("stock.edit") && !locked; const canBuy = can("stock.costs"); const viewOnly = !canEdit;
  const [f, setF] = useState({ name: p?.name ?? "", partNo: p?.partNo ?? "", hsn: p?.hsn ?? "", gst: p ? String(p.gstRate) : "18", rack: p?.rack ?? "", buy: rupees(p?.buyPaise), sell: rupees(p?.sellPaise), min: p ? String(p.reorderLevel) : "0" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const [saved, setSaved] = useState(false); const [label, setLabel] = useState(false);
  const [delta, setDelta] = useState(0); const [reason, setReason] = useState(""); const [fixMsg, setFixMsg] = useState("");
  const done = async () => { for (const k of ["parts", "part"]) await qc.invalidateQueries({ queryKey: [k] }); };
  const body = () => ({
    name: f.name.trim(), partNo: f.partNo.trim() || null, hsn: f.hsn.trim() || null, gstRate: Number(f.gst) || 0, rack: f.rack.trim() || null,
    sellPaise: rupeesToPaise(f.sell) ?? 0, reorderLevel: Number(f.min) || 0, ...(canBuy ? { buyPaise: rupeesToPaise(f.buy) ?? 0 } : {}),
  });
  const save = useMutation({
    mutationFn: () => (id ? api.updatePart(id, body()) : api.createPart(body())),
    onSuccess: async (part) => { setSaved(true); await done(); if (!id) router.replace(`/app/parts/${part.id}`); },
  });
  const fix = useMutation({
    mutationFn: () => api.adjustPart(id!, { qty: delta, note: reason }),
    onSuccess: async (r) => { setFixMsg(tr("Done. Count is now {a}. Reason kept: {b}.", { a: fmtQty(r.part.onHand), b: tr(reason) })); setDelta(0); setReason(""); await done(); },
  });
  const onHand = p?.onHand ?? 0;
  // never take out more than there is
  const canTakeOut = delta > -Math.max(0, onHand);
  const gstBad = f.gst.trim() !== "" && !(Number(f.gst) >= 0 && Number(f.gst) <= 40);
  const lossy = canBuy && (rupeesToPaise(f.sell) ?? 0) > 0 && (rupeesToPaise(f.sell) ?? 0) < (rupeesToPaise(f.buy) ?? 0);
  const input = (k: keyof typeof f, label: string, extra = "", wide = false) => (
    <div className={`flex flex-col gap-1.5 ${wide ? "col-span-full" : ""}`}><label htmlFor={`pd-${k}`} className={FIELD_LABEL}>{label}</label><input id={`pd-${k}`} type="text" value={f[k]} onChange={set(k)} disabled={viewOnly} className={`${FIELD_INPUT} ${extra}`} /></div>
  );
  return (
    <Page>
      <TitleBlock title={p?.name ?? tr("New part")} subtitle={tr("See the part, change its details, fix the count. All on one page.")}>
        {viewOnly && <ViewOnlyPill />}
        <Link href="/app/parts" className={btnClass("secondary")}>{tr("Back to Stock")}</Link>
        {id && canEdit && <button type="button" onClick={() => setLabel(!label)} className={btnClass("secondary")}>{tr("Print label")}</button>}
        {id && !locked && can("purchases.manage") && <Link href={`/app/purchases?partId=${id}`} className={btnClass("primary")}>{tr("Buy more")}</Link>}
      </TitleBlock>
      {label && p && (
        <div className={`${CARD} flex-row flex-wrap items-center justify-between`}>
          <div className="flex min-w-[220px] flex-col gap-0.5 rounded-lg border-2 border-dashed border-ink px-4 py-2.5"><span className="text-[15px] font-bold">{p.name}</span><span className="font-mono text-[13px]">{[p.partNo, p.rack].filter(Boolean).join(" · ")}</span><span className="text-xl font-bold tabular-nums">{formatPaise(p.sellPaise)}</span></div>
          <span className="text-sm font-semibold text-[#135c32]">{tr("Label ready. Print it from your browser.")}</span>
        </div>
      )}
      <div className="flex flex-wrap items-start gap-5">
        <section aria-labelledby="pd-d" className={`${CARD} flex-[999_1_520px]`}>
          <h2 id="pd-d" className="m-0 font-sans text-[17px] font-[650]">{tr("Part details")}</h2>
          <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
            {input("name", tr("Name"), "", true)}{input("partNo", tr("Part number"), "font-mono")}{input("hsn", tr("HSN code"), "font-mono")}{input("gst", tr("GST %"))}{input("rack", tr("Rack"))}
            {canBuy && input("buy", tr("Buy price (₹)"))}{input("sell", tr("Sell price (₹)"))}{input("min", tr("Tell me when stock falls to"))}
          </div>
          {gstBad && <span role="alert" className="text-sm text-bad">{tr("GST must be between 0 and 40.")}</span>}
          {lossy && <span role="status" className="text-sm font-semibold text-[#7a4b05]">{tr("Sell price is below buy price. You can still save.")}</span>}
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" disabled={viewOnly || save.isPending || !f.name.trim() || gstBad} onClick={() => { setSaved(false); save.mutate(); }} className={btnClass("primary", viewOnly ? "opacity-50" : "")}>{tr("Save part")}</button>
            {saved && <span role="status" className="text-sm font-semibold text-[#135c32]">{tr("Saved. The change is kept with your name and the time.")}</span>}
          </div>
          <ErrorNote error={save.error} />
        </section>
        {id && p && (
          <aside aria-labelledby="pd-c" className={`${CARD} flex-[1_1_320px]`}>
            <h2 id="pd-c" className="m-0 font-sans text-[17px] font-[650]">{tr("Correct stock")}</h2>
            <div className="flex items-baseline gap-2"><span className="font-heading text-[40px] font-bold tabular-nums" style={{ color: onHand <= p.reorderLevel ? "#b42318" : "#17140f" }}>{fmtQty(onHand)}</span><span className="text-sm text-muted">{tr("in stock now · minimum {a}", { a: fmtQty(p.reorderLevel) })}</span></div>
            <div className="flex items-center gap-2.5">
              <button type="button" aria-label={tr("Take one out")} disabled={viewOnly || !canTakeOut} onClick={() => { setDelta(delta - 1); setFixMsg(""); }} className={SMALL_BTN}>−</button>
              <span className="min-w-14 text-center font-heading text-[26px] font-bold tabular-nums">{delta > 0 ? "+" : delta < 0 ? "−" : ""}{Math.abs(delta)}</span>
              <button type="button" aria-label={tr("Add one")} disabled={viewOnly} onClick={() => { setDelta(delta + 1); setFixMsg(""); }} className={SMALL_BTN}>+</button>
              <span className="text-[13px] text-muted">{tr("New count:")} <strong className="text-ink">{fmtQty(onHand + delta)}</strong></span>
            </div>
            <div className="flex flex-col gap-2"><span className={FIELD_LABEL}>{tr("Reason (required)")}</span><div className="flex flex-wrap gap-2">{REASONS.map((r) => <Pill key={r} on={reason === r} disabled={viewOnly} onClick={() => { setReason(r); setFixMsg(""); }}>{tr(r)}</Pill>)}</div></div>
            <button type="button" disabled={viewOnly || fix.isPending} onClick={() => { if (delta !== 0 && reason) fix.mutate(); else setFixMsg(tr("Choose a change and a reason first.")); }} className={btnClass("primary", viewOnly ? "opacity-50" : "")}>{tr("Save correction")}</button>
            {fixMsg && <span role="status" className="text-sm font-semibold text-[#135c32]">{fixMsg}</span>}
            <ErrorNote error={fix.error} />
            <span className="text-[13px] text-muted">{tr("For a full shelf count, ask the owner. Small fixes go here.")}</span>
          </aside>
        )}
      </div>
      {id && d && (
        <section aria-labelledby="pd-hi" className={CARD}>
          <h2 id="pd-hi" className="m-0 font-sans text-[17px] font-[650]">{tr("Stock history")}</h2>
          <div className="overflow-x-auto"><div role="table" aria-label={tr("Stock history")} className="flex min-w-[760px] flex-col">
            <div role="row" className="grid gap-2.5 px-1 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2" style={{ gridTemplateColumns: HISTORY_COLS }}><span role="columnheader">{tr("Date")}</span><span role="columnheader">{tr("Customer")}</span><span role="columnheader">{tr("What happened")}</span><span role="columnheader">{tr("Taken by")}</span><span role="columnheader" className="text-right">{tr("Change")}</span><span role="columnheader" className="text-right">{tr("Left")}</span></div>
            {d.movements.map((m) => (
              <div role="row" key={m.id} className="grid items-center gap-2.5 border-t border-[#f0ece4] px-1 py-[11px] text-[15px]" style={{ gridTemplateColumns: HISTORY_COLS }}>
                <span role="cell" className="text-sm text-ink-2">{dShort(m.createdAt)}</span>
                <span role="cell" className="font-semibold">{m.customerName ?? "—"}</span>
                <span role="cell">{whatHappened(m, tr)}{m.type !== "out" && m.by ? <span className="text-sm text-ink-2"> {tr("· by {a}", { a: m.by })}</span> : null}</span>
                <span role="cell" className="text-sm">{m.type === "out" ? m.by ?? "—" : "—"}</span>
                <span role="cell" className="text-right font-[650] tabular-nums" style={{ color: m.qty > 0 ? "#15803d" : "#b42318" }}>{m.qty > 0 ? "+" : "−"}{fmtQty(Math.abs(m.qty))}</span>
                <span role="cell" className="text-right font-[650] tabular-nums">{fmtQty(m.balanceAfter)}</span>
              </div>))}
            {d.movements.length === 0 && <span className="border-t border-[#f0ece4] px-1 py-3 text-[15px] text-ink-2">{tr("Nothing has moved yet.")}</span>}
          </div></div>
        </section>
      )}
      <p className={FOOT_NOTE}>{tr("Owner and Manager can change a part. Accountant can only look. Buy price is hidden from the Manager. The Add part button on Stock opens this same page with empty boxes.")}</p>
    </Page>
  );
}
