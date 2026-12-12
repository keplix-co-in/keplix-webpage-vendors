"use client";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtQty, todayIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Button, Crumb, ErrorNote, Field, Input, LinkButton, NoAccess, PageHeader, Select, Textarea, ViewOnly } from "@/components/ui";

type Line = { partId: string; qty: string };

/**
 * New purchase order board. Create: purchases.manage (Owner, Manager). Rates show only with stock.costs and are filled from each
 * part's buy price; the server fills the same rate again, so a role without stock.costs never sees or sends one.
 * "Send on WhatsApp" saves the order, marks it sent via WhatsApp and opens wa.me with the message.
 */
export default function NewPo() {
  const can = useCan(); const me = useMe(); const router = useRouter(); const qc = useQueryClient();
  const manage = can("purchases.manage"); const costs = can("stock.costs");
  const allowed = can(["purchases.manage", "suppliers.view"]);
  const suppliers = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers, enabled: allowed });
  const parts = useQuery({ queryKey: ["parts", "all"], queryFn: () => api.parts({}), enabled: allowed });
  const orders = useQuery({ queryKey: ["purchase-orders"], queryFn: () => api.purchaseOrders(), enabled: allowed });
  const [sup, setSup] = useState(""); const [due, setDue] = useState(""); const [note, setNote] = useState(""); const [lines, setLines] = useState<Line[]>(() => { if (typeof window === "undefined") return []; const f = new URLSearchParams(window.location.search).get("fill"); return f ? f.split(",").map((x) => x.split(":")).filter((x) => x[0]).map((x) => ({ partId: x[0], qty: x[1] ?? "1" })) : []; });
  const [draftMsg, setDraftMsg] = useState(""); const [tried, setTried] = useState(false);
  const garage = useQuery({ queryKey: ["garage"], queryFn: api.garage, enabled: allowed });
  const nextNo = Math.max(0, ...(orders.data ?? []).map((o) => o.poNo)) + 1;
  const poLabel = `PO-${String(nextNo).padStart(4, "0")}`;
  const supplier = suppliers.data?.find((s) => s.id === sup);
  const byId = useMemo(() => new Map((parts.data ?? []).map((p) => [p.id, p])), [parts.data]);
  const valid = lines.filter((l) => l.partId && Number(l.qty) > 0);
  const taxable = valid.reduce((s, l) => s + Number(l.qty) * (byId.get(l.partId)?.buyPaise ?? 0), 0);
  const gst = valid.reduce((s, l) => { const p = byId.get(l.partId); return s + Math.round(Number(l.qty) * (p?.buyPaise ?? 0) * (p?.gstRate ?? 0) / 100); }, 0);
  const wa = `Namaste${supplier ? ` ${supplier.name}` : ""}, please send:\n${valid.map((l) => `${fmtQty(Number(l.qty))} x ${byId.get(l.partId)?.name}`).join("\n") || "(no parts yet)"}\nNeed by: ${due || "[date]"}${note ? `\n${note}` : ""}`;
  const place = useMutation({
    mutationFn: async (send: boolean) => {
      const o = await api.createPurchaseOrder({ supplierId: sup, expectedOn: due, ...(note.trim() ? { note: note.trim() } : {}), lines: valid.map((l) => ({ partId: l.partId, qty: Number(l.qty) })) });
      if (send) { await api.markPoSent(o.id, "whatsapp"); const ph = (supplier?.phone ?? "").replace(/\D/g, ""); window.open(`https://wa.me/${ph.length === 10 ? "91" + ph : ph}?text=${encodeURIComponent(wa)}`, "_blank", "noopener"); }
      return o;
    },
    onSuccess: (o) => { void qc.invalidateQueries({ queryKey: ["purchase-orders"] }); router.push(`/app/purchases/orders/${o.id}`); },
  });
  if (!allowed) return <NoAccess need="View purchase orders" person={me.data?.user.name} role={me.data?.role.name} />;
  if (!manage) return <NoAccess need="Create purchase orders" person={me.data?.user.name} role={me.data?.role.name} />;
  const needDate = tried && !due;
  const ready = !!sup && valid.length > 0 && !!due;
  const go = (send: boolean) => { setTried(true); if (ready) place.mutate(send); };
  const setLine = (i: number, v: Partial<Line>) => setLines(lines.map((x, j) => (j === i ? { ...x, ...v } : x)));
  const cols = costs ? "minmax(0,2fr) 80px 100px 90px 60px 100px 70px" : "minmax(0,2fr) 80px 100px 70px";
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/purchases/orders" label="Parts orders" here={`New purchase order ${poLabel}`} />
      <PageHeader title="New purchase order" subtitle="Order parts from one supplier. Low-stock parts are filled in for you.">
        {!manage && <ViewOnly />}
        <Button variant="ghost" onClick={() => { try { localStorage.setItem("gos-po-draft", JSON.stringify({ sup, due, note, lines })); } catch { /* storage blocked */ } setDraftMsg("Draft saved on this device. Nothing is sent to the supplier."); }}>Save draft</Button>
        <Button onClick={() => go(true)} disabled={place.isPending}>Send on WhatsApp</Button>
      </PageHeader>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_620px] flex-col gap-5">
          <section className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
            <h2 className="text-lg font-bold">Supplier and delivery</h2>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field label="PO number" hint="Next number in your series."><Input readOnly value={poLabel} /></Field>
              <Field label="Supplier" hint={supplier?.creditDays != null ? `Pays within ${supplier.creditDays} days.${costs && supplier.payablePaise ? ` You owe ${formatPaise(supplier.payablePaise)} now.` : ""}` : undefined}>
                <Select required value={sup} onChange={(e) => setSup(e.target.value)}><option value="">Choose a supplier</option>{suppliers.data?.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
              </Field>
              <Field label="Expected by" error={needDate ? "Expected date is needed." : null} hint={!needDate ? "Add the expected date before sending." : undefined}><Input type="date" min={todayIST()} invalid={needDate} value={due} onChange={(e) => setDue(e.target.value)} /></Field>
              <Field label="Deliver to"><Input readOnly value={garage.data?.name ?? ""} /></Field>
            </div>
          </section>
          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]">
            <h2 className="text-lg font-bold">Parts to order</h2>
            {lines.length === 0 ? (
              <div className="flex flex-col items-start gap-2 py-3"><span className="font-semibold">No parts on this order yet</span><span className="text-sm text-ink-2">Add parts one by one, or pull everything that is below its minimum from Low stock.</span>
                <div className="flex gap-2.5"><LinkButton href="/app/parts/low" variant="ghost">Fill from Low stock</LinkButton><Button onClick={() => setLines([{ partId: "", qty: "1" }])}>Add a part</Button></div></div>
            ) : (
              <>
                <div className="overflow-x-auto"><div className="min-w-[640px]">
                  <div style={{ display: "grid", gridTemplateColumns: cols, gap: 10 }} className="px-1 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2">
                    <span>Part</span><span className="text-right">In stock</span><span className="text-right">Qty to order</span>{costs && <><span className="text-right">Rate</span><span className="text-right">GST</span><span className="text-right">Amount</span></>}<span><span className="sr-only">Remove</span></span>
                  </div>
                  {lines.map((l, i) => { const p = byId.get(l.partId); return (
                    <div key={i} style={{ display: "grid", gridTemplateColumns: cols, gap: 10 }} className="items-center border-t border-line-soft px-1 py-2">
                      <span className="flex flex-col"><Select aria-label="Part" value={l.partId} onChange={(e) => setLine(i, { partId: e.target.value })}><option value="">Choose a part</option>{parts.data?.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>
                        {p && <span className="text-xs text-muted">{p.onHand <= 0 ? `Out of stock · minimum ${fmtQty(p.reorderLevel)}` : p.onHand < p.reorderLevel ? `Below minimum ${fmtQty(p.reorderLevel)}` : ""}</span>}</span>
                      <span className="text-right tabular-nums">{p ? fmtQty(p.onHand) : "—"}</span>
                      <Input aria-label="Qty to order" type="number" min="0" step="any" value={l.qty} onChange={(e) => setLine(i, { qty: e.target.value })} />
                      {costs && <><span className="text-right tabular-nums">{p ? formatPaise(p.buyPaise) : "—"}</span><span className="text-right tabular-nums">{p ? `${p.gstRate}%` : "—"}</span><span className="text-right font-semibold tabular-nums">{p ? formatPaise(Math.round(Number(l.qty || 0) * (p.buyPaise ?? 0))) : "—"}</span></>}
                      <Button variant="ghost" size="sm" onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remove</Button>
                    </div>); })}
                </div></div>
                <div className="flex gap-2.5"><Button variant="ghost" onClick={() => setLines([...lines, { partId: "", qty: "1" }])}>Add another part</Button><LinkButton href="/app/parts/low" variant="ghost">Fill from Low stock</LinkButton></div>
              </>
            )}
          </section>
          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]">
            <h2 className="text-lg font-bold">Notes for the supplier</h2>
            <Field label="Message" hint="Shown at the bottom of the PO and in the WhatsApp message."><Textarea rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Please send with GST invoice." /></Field>
          </section>
        </div>
        <aside className="flex min-w-[280px] flex-1 flex-col gap-5">
          {costs && (
            <section className="flex flex-col gap-2 rounded-2xl border border-line bg-card p-[22px]">
              <h2 className="text-lg font-bold">Order total</h2>
              <span className="flex justify-between text-sm"><span className="text-ink-2">Parts (taxable)</span><span className="tabular-nums">{formatPaise(taxable)}</span></span>
              <span className="flex justify-between text-sm"><span className="text-ink-2">GST</span><span className="tabular-nums">{formatPaise(gst)}</span></span>
              <span className="flex justify-between border-t border-line-soft pt-2 font-bold"><span>Total to pay</span><span className="tabular-nums">{formatPaise(taxable + gst)}</span></span>
              <span className="text-[13px] text-muted">Rates are what you paid last time. Change them on the bill when it arrives.</span>
            </section>
          )}
          <section className="flex flex-col gap-2 rounded-2xl border border-line bg-card p-[22px]">
            <h2 className="text-lg font-bold">WhatsApp preview</h2>
            <div className="whitespace-pre-line rounded-xl bg-[#e7f5dc] p-3 text-sm"><b>{garage.data?.name ?? "Your garage"} · Purchase order {poLabel}</b>{"\n"}{wa}{"\n"}Full PO attached.</div>
            <span className="text-[13px] text-muted">{ready ? "Ready to send." : "Pick a supplier, add parts and an expected date before sending."}</span>
          </section>
          <Button onClick={() => go(false)} disabled={place.isPending}>Place order</Button>
          {draftMsg && <span role="status" className="text-sm font-semibold text-ok">{draftMsg}</span>}
          <ErrorNote error={place.error} />
        </aside>
      </div>
      <p className="text-[13px] text-muted">Owner and Manager create orders. Accountant can view. Mechanics cannot see purchase orders.</p>
    </div>
  );
}
