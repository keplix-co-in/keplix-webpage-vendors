"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Part, type PayMode } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, fmtQty, todayIST } from "@/lib/dates";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { PhotoPick } from "@/components/steps";
import { Button, Crumb, ErrorNote, Field, Input, LinkButton, Loading, NoAccess, PageHeader, Select } from "@/components/ui";

interface Line { partId: string; name: string; partNo?: string | null; unit: string; qty: number; ratePaise: number; gst: number; isNew?: boolean }
const SEC = "flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]";
type Pay = "full" | "part" | "credit";

function NewPurchase() {
  const router = useRouter(); const qc = useQueryClient(); const can = useCan(); const me = useMe();
  const sp = useSearchParams();
  const initialPart = sp.get("partId") ?? "";
  const poId = sp.get("po") ?? "";
  const ok = can("purchases.manage");
  const suppliers = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers, enabled: ok });
  const parts = useQuery({ queryKey: ["parts", "all"], queryFn: () => api.parts({}), enabled: ok });
  const [f, setF] = useState({ supplierId: "", billNo: "", billDate: todayIST() });
  const [lines, setLines] = useState<Line[]>([]);
  const [search, setSearch] = useState(""); const [pick, setPick] = useState<Part | null>(null);
  const [qty, setQty] = useState("1"); const [rate, setRate] = useState("");
  const [pay, setPay] = useState<Pay>("credit"); const [paid, setPaid] = useState(""); const [mode, setMode] = useState<PayMode>("upi"); const [ref, setRef] = useState("");
  const [seeded, setSeeded] = useState(false);
  const [freight, setFreight] = useState("");
  const [photo, setPhoto] = useState("");
  const [draftMsg, setDraftMsg] = useState("");
  const allPurchases = useQuery({ queryKey: ["purchases"], queryFn: () => api.purchases(), enabled: ok });
  const nextNo = Math.max(0, ...(allPurchases.data ?? []).map((b) => b.entryNo ?? 0)) + 1;
  const canNew = can("stock.edit");
  const po = useQuery({ queryKey: ["purchase-order", poId], queryFn: () => api.purchaseOrder(poId), enabled: ok && !!poId });
  const [poSeeded, setPoSeeded] = useState(false);
  const canPay = can("suppliers.pay");
  if (!seeded && parts.data && initialPart) {
    setSeeded(true);
    const p = parts.data.find((x) => x.id === initialPart);
    if (p) { setPick(p); setSearch(p.name); setRate(p.buyPaise ? String(p.buyPaise / 100) : ""); }
  }
  // arriving from a purchase order: fill the supplier, bill no. and what is still pending
  if (!poSeeded && po.data) {
    setPoSeeded(true);
    const o = po.data;
    setF((x) => ({ ...x, supplierId: o.supplierId, billNo: sp.get("bill") ?? x.billNo }));
    const want = new Map((sp.get("q") ?? "").split(",").filter(Boolean).map((t) => t.split(":") as [string, string]));
    setLines(o.lines.filter((l) => (want.size ? Number(want.get(l.id) ?? 0) > 0 : l.pendingQty > 0)).map((l) => ({
      partId: l.partId, name: l.part?.name ?? "Part", unit: l.part?.unit ?? "pcs", qty: want.size ? Number(want.get(l.id)) : l.pendingQty,
      ratePaise: l.ratePaise ?? parts.data?.find((p) => p.id === l.partId)?.buyPaise ?? 0, gst: l.gstRate,
    })));
  }
  const mut = useMutation({
    mutationFn: async () => {
      // lines typed as a new part: make the part first (name, unit pcs, GST of the line), then buy it
      const made = new Map<number, string>();
      for (const [i, l] of lines.entries()) if (l.isNew) made.set(i, (await api.createPart({ name: l.name, unit: "pcs", gstRate: l.gst, sellPaise: 0 })).id);
      return api.createPurchase({
      supplierId: f.supplierId, billNo: f.billNo, billDate: f.billDate, ...(freightPaise ? { freightPaise } : {}), ...(poId ? { purchaseOrderId: poId } : {}),
      ...(photo ? { billPhoto: photo } : {}),
      lines: lines.map((l, i) => ({ partId: made.get(i) ?? l.partId, qty: l.qty, ratePaise: l.ratePaise, gstRate: l.gst })),
      ...(canPay && paidPaise > 0 ? { paidPaise, paidMode: mode, paidRef: ref || undefined } : {}),
    }); },
    onSuccess: (p) => { for (const k of ["purchases", "parts", "suppliers", "supplier"]) void qc.invalidateQueries({ queryKey: [k] }); router.push(`/app/purchases/${p.id}`); },
  });
  const taxable = lines.reduce((s, l) => s + Math.round(l.qty * l.ratePaise), 0);
  const gst = lines.reduce((s, l) => s + Math.round((Math.round(l.qty * l.ratePaise) * l.gst) / 100), 0);
  const freightPaise = rupeesToPaise(freight) ?? 0;
  const exact = taxable + gst + freightPaise;
  const total = Math.round(exact / 100) * 100;
  const roundOff = total - exact;
  const paidPaise = pay === "full" ? total : pay === "credit" ? 0 : Math.min(rupeesToPaise(paid) ?? 0, total);
  const matches = search && !pick ? (parts.data ?? []).filter((p) => `${p.name} ${p.partNo ?? ""}`.toLowerCase().includes(search.toLowerCase())).slice(0, 6) : [];
  if (!ok) return <NoAccess need="Add purchase bills" phone="Purchases and stock-in are for the owner, manager and accountant. Ask the owner if you need it. Roles are set in Staff and roles." person={me.data?.user.name} role={me.data?.role.name} />;
  const addLine = () => {
    const r = rupeesToPaise(rate); const n = Number(qty);
    if (r == null || !(n > 0)) return;
    if (!pick) {
      if (!search.trim() || !canNew) return;
      setLines([...lines, { partId: "", name: search.trim(), unit: "pcs", qty: n, ratePaise: r, gst: 18, isNew: true }]);
      setSearch(""); setQty("1"); setRate(""); return;
    }
    setLines([...lines, { partId: pick.id, name: pick.name, partNo: pick.partNo, unit: pick.unit, qty: n, ratePaise: r, gst: pick.gstRate }]);
    setPick(null); setSearch(""); setQty("1"); setRate("");
  };
  const canSave = !!f.supplierId && !!f.billNo && lines.length > 0 && !mut.isPending;
  return (
    <form onSubmit={(e) => { e.preventDefault(); mut.mutate(); }} className="flex flex-col gap-6">
      <Crumb href="/app/purchases" label="Purchases" here={po.data ? `Receive PO-${String(po.data.poNo).padStart(4, "0")}` : `New purchase PB-${String(nextNo).padStart(4, "0")}`} />
      <PageHeader title="Stock in from a supplier bill" subtitle="Copy the supplier bill here. Every line goes on your shelf and the unpaid part goes to the supplier ledger.">
        <LinkButton href="/app/purchases" variant="ghost">Cancel</LinkButton>
        <Button variant="ghost" onClick={() => { try { localStorage.setItem("gos-purchase-draft", JSON.stringify({ f, lines, freight, pay, paid })); } catch { /* storage full or blocked */ } setDraftMsg(`Draft PB-${String(nextNo).padStart(4, "0")} saved. Nothing is added to stock yet.`); }}>Save draft</Button>
        <Button type="submit" disabled={!canSave}>Save and add to stock</Button>
      </PageHeader>
      {draftMsg && <div role="status" className="rounded-xl border border-line bg-card px-4 py-3 text-sm font-semibold text-ok">{draftMsg}</div>}
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <section aria-labelledby="sb-h" className={SEC}>
            <h2 id="sb-h" className="font-sans text-[17px] font-[650]">Supplier bill</h2>
            <div className="grid gap-3.5 sm:grid-cols-3">
              <Field label="Supplier" hint="Pick from your suppliers."><Select required value={f.supplierId} onChange={(e) => setF({ ...f, supplierId: e.target.value })}><option value="">Choose a supplier</option>{suppliers.data?.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
              <Field label="Supplier bill no." hint="Exactly as printed on their bill."><Input required value={f.billNo} onChange={(e) => setF({ ...f, billNo: e.target.value })} placeholder="GAP/2263" className="font-mono" /></Field>
              <Field label="Bill date" hint={`Today is ${new Date(`${todayIST()}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}.`}><Input required type="date" max={todayIST()} value={f.billDate} onChange={(e) => setF({ ...f, billDate: e.target.value })} /></Field>
            </div>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-line-strong bg-paper p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photo && <img src={photo} alt="Supplier bill" className="h-16 rounded-md" />}
              <div className="flex min-w-48 flex-1 flex-col gap-1"><span className="text-sm font-semibold">{photo ? "Bill photo attached" : "No bill photo yet"}</span><span className="text-[13px] text-muted">Keep the photo with the entry for your CA. Read bill will fill the lines for you in a later update.</span></div>
              <PhotoPick label="Take or upload photo" onData={setPhoto} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong bg-card px-[18px] text-[15px] font-semibold hover:bg-paper">Take or upload photo</PhotoPick>
              <Button variant="ghost" disabled>Read bill</Button>
            </div>
          </section>
          <section aria-labelledby="pl-h" className={SEC}>
            <div className="flex items-baseline justify-between"><h2 id="pl-h" className="font-sans text-[17px] font-[650]">Parts on this bill</h2><span className="text-[13px] text-ink-2">{lines.length} lines</span></div>
            {(
              <div className="overflow-x-auto rounded-xl border border-line text-sm"><table className="w-full min-w-[520px]">
                <thead className="bg-sunken text-xs font-[650] text-ink-2"><tr><th className="px-2.5 py-2 text-left">Part</th><th className="px-2.5 py-2 text-right">Qty</th><th className="px-2.5 py-2 text-right">Rate</th><th className="px-2.5 py-2 text-right">GST</th><th className="px-2.5 py-2 text-right">Amount</th><th className="px-2.5 py-2"><span className="sr-only">Remove</span></th></tr></thead>
                <tbody>{lines.map((l, i) => (
                  <tr key={i} className="border-t border-line-soft"><td className="px-2.5 py-2"><div className="font-semibold">{l.name}</div>{l.partNo && <div className="text-xs text-muted">{l.partNo}</div>}{l.isNew && <div className="text-xs font-semibold text-[#7a4b05]">New part, will be created</div>}</td>
                    <td className="px-2.5 py-2 text-right tabular-nums">{fmtQty(l.qty)}</td><td className="px-2.5 py-2 text-right tabular-nums">{formatPaise(l.ratePaise)}</td><td className="px-2.5 py-2 text-right">{l.gst}%</td>
                    <td className="px-2.5 py-2 text-right font-semibold tabular-nums">{formatPaise(Math.round(l.qty * l.ratePaise))}</td>
                    <td className="px-1 py-1 text-right"><button type="button" aria-label={`Remove ${l.name}`} onClick={() => setLines(lines.filter((_, j) => j !== i))} className="h-11 w-11 text-lg text-ink-2">×</button></td></tr>
                ))}</tbody></table></div>
            )}
            <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,2fr)_90px_120px_auto]">
              <div className="relative"><Field label="Add a part" hint="Search by name or part number."><Input value={search} onChange={(e) => { setSearch(e.target.value); setPick(null); }} placeholder="Search parts" /></Field>
                {matches.length > 0 && <ul className="absolute z-10 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-line bg-white text-sm shadow-raised">{matches.map((p) => <li key={p.id}><button type="button" className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left hover:bg-paper" onClick={() => { setPick(p); setSearch(p.name); setRate(p.buyPaise ? String(p.buyPaise / 100) : ""); }}><span>{p.name}</span><span className="text-xs text-muted">{fmtQty(p.onHand)} {p.unit} on hand</span></button></li>)}</ul>}</div>
              <Field label="Qty"><Input type="number" min="0.001" step="any" value={qty} onChange={(e) => setQty(e.target.value)} /></Field>
              <Field label="Rate (₹)"><Input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="0" /></Field>
              <Button variant="ghost" onClick={addLine} disabled={(!pick && !(search.trim() && canNew)) || !rate}>Add line</Button>
            </div>
            <div className="flex items-center gap-3 text-[13px] text-muted"><LinkButton href="/app/parts/new" variant="quiet" size="sm">New part</LinkButton><span>Part not on the list yet? New part opens the part form.</span></div>
          </section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <section aria-labelledby="tt-h" className={SEC}>
            <h2 id="tt-h" className="font-sans text-[17px] font-[650]">Totals</h2>
            {lines.length > 0 ? ([["Taxable value", taxable], ["CGST", Math.floor(gst / 2)], ["SGST", gst - Math.floor(gst / 2)], ["Freight", freightPaise], ["Round off", roundOff]] as [string, number][]).map(([k, v]) => <div key={k} className="flex justify-between text-[15px]"><span>{k === "CGST" || k === "SGST" ? `${k} ${lines.length === 1 || new Set(lines.map((l) => l.gst)).size === 1 ? lines[0].gst / 2 : ""}%`.replace(" %", "") : k}</span><span className="tabular-nums">{k === "Round off" ? `${v >= 0 ? "+" : "−"}${formatPaise(Math.abs(v), { decimals: true })}` : formatPaise(v)}</span></div>) : null}
            <Field label="Freight and unloading (₹)" hint="Added to the cost of the bill."><Input inputMode="decimal" value={freight} onChange={(e) => setFreight(e.target.value)} placeholder="0" /></Field>
            <div className="flex justify-between text-xl font-bold"><span>Bill total</span><span className="tabular-nums">{formatPaise(total)}</span></div>
            {<div className="rounded-xl bg-paper p-3 text-[13px] text-ink-2">Input GST on this bill: <strong className="text-ink">{formatPaise(gst)}</strong>. It goes to GST reports as input credit.</div>}
          </section>
          <section aria-labelledby="py-h" className={SEC}>
            <h2 id="py-h" className="font-sans text-[17px] font-[650]">Payment</h2>
            {canPay ? (
              <>
                <div role="group" aria-label="Payment" className="inline-flex gap-0.5 self-start rounded-xl bg-sunken p-1">
                  {([["full", "Paid in full"], ["part", "Part paid"], ["credit", "On credit"]] as [Pay, string][]).map(([k, l]) => <button key={k} type="button" aria-pressed={pay === k} onClick={() => setPay(k)} className={`min-h-9 rounded-xl px-3 text-sm font-semibold ${pay === k ? "bg-white text-ink shadow-[0_1px_2px_rgba(23,20,15,.1)]" : "text-ink-2"}`}>{l}</button>)}
                </div>
                {<Field label="Paid now (₹)" hint={`UPI, cash or bank.${(suppliers.data?.find((s) => s.id === f.supplierId)?.creditDays ?? null) != null ? ` ${suppliers.data?.find((s) => s.id === f.supplierId)?.name} gives you ${suppliers.data?.find((s) => s.id === f.supplierId)?.creditDays} days.` : ""}`}><Input inputMode="decimal" readOnly={pay !== "part"} value={pay === "part" ? paid : String(paidPaise / 100)} onChange={(e) => setPaid(e.target.value)} placeholder="0" /></Field>}
                {pay === "credit" && <span className="text-[13px] text-muted">Nothing paid today. The full bill goes to the supplier ledger.</span>}
                {pay !== "credit" && <div className="grid gap-3 sm:grid-cols-2"><Field label="Paid by"><Select value={mode} onChange={(e) => setMode(e.target.value as PayMode)}><option value="upi">UPI</option><option value="cash">Cash</option><option value="bank">Bank</option><option value="cheque">Cheque</option></Select></Field><Field label="Reference"><Input value={ref} onChange={(e) => setRef(e.target.value)} /></Field></div>}
              </>
            ) : <span className="text-[13px] text-muted">Your role cannot record supplier payments. The whole bill goes to the supplier ledger.</span>}
            <div className="flex items-center justify-between text-sm"><span>Goes to supplier ledger</span><span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${total - paidPaise ? "bg-[#fdf0c8] text-[#7a4b05]" : "bg-[#d8f3e1] text-[#135c32]"}`}>{formatPaise(total - paidPaise)}</span></div>
            <span className="text-[13px] text-muted">Owner and Manager can enter bills. Accountant can read them.</span>
          </section>
          <ErrorNote error={mut.error} />
          <Button type="submit" disabled={!canSave}>Save and add to stock</Button>
        </aside>
      </div>
    </form>
  );
}
export default function Page() { return <Suspense fallback={<Loading />}><NewPurchase /></Suspense>; }
