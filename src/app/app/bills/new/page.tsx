"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote } from "@/components/ui";
import { ALink, ASIDE_CARD, FIELD_INPUT, FIELD_LABEL, FORM_ASIDE, FORM_COLS, FORM_MAIN, FormSection, HINT, NoAccess, Page, TitleBlock, btnClass } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";

interface Line { name: string; hsn: string; qty: string; rate: string; gst: string; partId?: string }
const blank = (): Line => ({ name: "", hsn: "", qty: "1", rate: "", gst: "18" });
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const STATES: Record<string, string> = { "06": "Haryana", "07": "Delhi", "09": "Uttar Pradesh", "08": "Rajasthan", "03": "Punjab", "27": "Maharashtra", "29": "Karnataka", "33": "Tamil Nadu", "24": "Gujarat" };
const DRAFT = "keplix.billdraft";

export default function BillNew() {
  const can = useCan(); const { data: me } = useMe(); const router = useRouter();
  const allowed = can("bills.create"); const owner = can("roles.manage");
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [b2b, setB2b] = useState(false); const [biz, setBiz] = useState(""); const [gstin, setGstin] = useState("");
  const [lines, setLines] = useState<Line[]>([blank()]); const [disc, setDisc] = useState(""); const [pay, setPay] = useState<"upi" | "cash" | "udhaar" | "card">("cash"); const [note, setNote] = useState(""); const [find, setFind] = useState(""); const [msg, setMsg] = useState("");
  const parts = useQuery({ queryKey: ["parts", find], queryFn: () => api.parts({ q: find }), enabled: allowed && find.length >= 2 });
  // Restoring the saved draft needs localStorage, which only exists after mount (SSR-safe), so setState in this one-shot effect is intended.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { const d = JSON.parse(localStorage.getItem(DRAFT) ?? "null"); if (d) { setName(d.name ?? ""); setPhone(d.phone ?? ""); setLines(d.lines ?? [blank()]); setDisc(d.disc ?? ""); setNote(d.note ?? ""); setMsg("Draft restored."); } } catch { /* ignore */ } }, []);
  const regular = me?.garage.gstType === "regular";
  const items = lines.reduce((s, l) => s + Math.round((Number(l.qty) || 0) * (rupeesToPaise(l.rate) ?? 0)), 0);
  const discP = rupeesToPaise(disc) ?? 0; const taxable = Math.max(0, items - discP);
  const tax = regular ? lines.reduce((s, l) => { const g = Math.round((Number(l.qty) || 0) * (rupeesToPaise(l.rate) ?? 0)); const sh = items ? Math.round((discP * g) / items) : 0; return s + Math.round(((g - sh) * (Number(l.gst) || 0)) / 100); }, 0) : 0;
  const gstinOk = !b2b || GSTIN.test(gstin.toUpperCase()); const own = me?.garage.gstin?.slice(0, 2); const interstate = b2b && GSTIN.test(gstin.toUpperCase()) && own !== undefined && gstin.slice(0, 2) !== own;
  const create = useMutation({
    mutationFn: async () => {
      const r = await api.createCounterBill({ customerName: name || undefined, phone: phone || undefined, businessName: b2b ? biz || undefined : undefined, gstin: b2b ? gstin.toUpperCase() : undefined, interstate, discountPaise: discP, payMode: pay, note: note || undefined,
        lines: lines.filter((l) => l.name.trim() && rupeesToPaise(l.rate) !== null).map((l) => ({ name: l.name, hsn: l.hsn || undefined, qty: Number(l.qty) || 1, unitPaise: rupeesToPaise(l.rate) ?? 0, gstRate: Number(l.gst) || 0, partId: l.partId })) });
      return r.bill;
    },
    onSuccess: (b) => { localStorage.removeItem(DRAFT); router.push(pay === "upi" ? `/app/bills/${b.id}?pay=1` : `/app/bills/${b.id}`); },
  });
  if (!allowed) return <Page><NoAccess need="New bill" role={me?.role.name} person={me?.user.name} /></Page>;
  const set = (i: number, p: Partial<Line>) => setLines(lines.map((l, k) => (k === i ? { ...l, ...p } : l)));
  const phoneBad = phone !== "" && !/^\d{10}$/.test(phone);
  const discPct = items ? Math.round((discP / items) * 1000) / 10 : 0;
  const ok = lines.some((l) => l.name.trim() && (rupeesToPaise(l.rate) ?? 0) > 0) && !phoneBad && gstinOk && (owner || discPct <= 10);
  const row = (c: string) => `flex justify-between gap-3 text-[15px] ${c}`;
  return (
    <Page>
      <TitleBlock title="New bill" subtitle="Make a bill without a job card: a counter sale for parts, or a B2B bill for a company with a GSTIN."><ALink href="/app/bills">All bills</ALink></TitleBlock>
      <div className={FORM_COLS}>
        <form className={FORM_MAIN} onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
          <FormSection title="Customer" hint={regular ? "Tax invoice (Regular GST)" : "Bill of supply"}>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
              <div className="flex flex-col gap-1.5"><label htmlFor="bn-name" className={FIELD_LABEL}>Customer name</label><input id="bn-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Walk-in customer" className={FIELD_INPUT} /><span className={HINT}>Leave as Walk-in if you do not need their name on the bill.</span></div>
              <div className="flex flex-col gap-1.5"><label htmlFor="bn-ph" className={FIELD_LABEL}>Mobile number (optional)</label><input id="bn-ph" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} aria-invalid={phoneBad || undefined} className={FIELD_INPUT} /><span className={HINT}>Enter all 10 digits, for example 98110 22457.</span></div>
            </div>
            <span className={HINT}>A walk-in bill goes to the same Bills list. Choose a customer if you want the udhaar or the WhatsApp copy to reach them.</span>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-5" checked={b2b} onChange={(e) => setB2b(e.target.checked)} />This is a business with a GSTIN</label>
            {b2b && <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
              <div className="flex flex-col gap-1.5"><label htmlFor="bn-biz" className={FIELD_LABEL}>Business name</label><input id="bn-biz" value={biz} onChange={(e) => setBiz(e.target.value)} className={FIELD_INPUT} /></div>
              <div className="flex flex-col gap-1.5"><label htmlFor="bn-gst" className={FIELD_LABEL}>Customer GSTIN</label><input id="bn-gst" maxLength={15} value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} aria-invalid={!gstinOk || undefined} className={`${FIELD_INPUT} font-mono`} /><span className={HINT}>{GSTIN.test(gstin) ? `Format checked. State code ${gstin.slice(0, 2)} = ${STATES[gstin.slice(0, 2)] ?? "other state"}.` : "Format checked. A GSTIN has 15 characters."}</span></div>
              <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Place of supply</span><div className="flex h-11 items-center text-[15px] font-semibold">{interstate ? `${STATES[gstin.slice(0, 2)] ?? "Other state"}: IGST applies` : "Same state: CGST + SGST apply"}</div></div>
            </div>}
          </FormSection>
          <FormSection title="Items">
            <div className="flex flex-wrap items-center gap-2.5"><Link href="/app/settings/garage" className="hidden" /><div className="flex flex-col gap-1"><label htmlFor="bn-find" className="sr-only">Add from catalogue or stock</label><input id="bn-find" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Add from stock: type a part name" className="h-10 rounded-[10px] border border-line-strong px-3 text-sm" />
              {(parts.data ?? []).slice(0, 5).map((p) => <button key={p.id} type="button" className="text-left text-sm font-semibold" onClick={() => { setLines([...lines.filter((l) => l.name), { name: p.name, hsn: p.hsn ?? "", qty: "1", rate: String((p.sellPaise ?? 0) / 100), gst: String(p.gstRate ?? 18), partId: p.id }]); setFind(""); }}>{p.name}</button>)}</div>
              <button type="button" className={btnClass("secondary")} onClick={() => setLines([...lines, blank()])}>Add item</button></div>
            <div className="flex flex-col gap-2.5" role="table" aria-label="Items">
              <div role="row" className="hidden grid-cols-[2fr_.8fr_.5fr_.8fr_.5fr_.9fr_28px] gap-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2 sm:grid"><span>Item</span><span>HSN / SAC</span><span>Qty</span><span>Rate ₹</span><span>GST</span><span className="text-right">Amount</span><span /></div>
              {lines.map((l, i) => { const amt = Math.round((Number(l.qty) || 0) * (rupeesToPaise(l.rate) ?? 0)); return (
                <div role="row" key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_.8fr_.5fr_.8fr_.5fr_.9fr_28px] sm:items-center">
                  <input aria-label="Item" value={l.name} onChange={(e) => set(i, { name: e.target.value })} className={`${FIELD_INPUT} col-span-2 sm:col-span-1`} />
                  <input aria-label="HSN or SAC" value={l.hsn} onChange={(e) => set(i, { hsn: e.target.value })} className={FIELD_INPUT} />
                  <input aria-label="Quantity" inputMode="decimal" value={l.qty} onChange={(e) => set(i, { qty: e.target.value })} className={FIELD_INPUT} />
                  <input aria-label="Rate" inputMode="decimal" value={l.rate} onChange={(e) => set(i, { rate: e.target.value })} className={FIELD_INPUT} />
                  <select aria-label="GST" value={l.gst} onChange={(e) => set(i, { gst: e.target.value })} className={FIELD_INPUT}>{[...new Set(["0", "5", "18", "40", l.gst])].map((g) => <option key={g} value={g}>{g}%</option>)}</select>
                  <span className="text-right font-semibold tabular-nums">{formatPaise(amt)}</span>
                  <button type="button" aria-label="Remove item" className="text-lg text-ink-2" onClick={() => setLines(lines.length > 1 ? lines.filter((_, k) => k !== i) : [blank()])}>×</button>
                </div>); })}
            </div>
            <span className={HINT}>HSN for parts and SAC for labour fill in by themselves from the catalogue. Edit a rate here only for this bill.</span>
          </FormSection>
          <FormSection title="Discount and notes">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
              <div className="flex flex-col gap-1.5"><label htmlFor="bn-d" className={FIELD_LABEL}>Discount (₹)</label><input id="bn-d" inputMode="decimal" value={disc} onChange={(e) => setDisc(e.target.value)} className={FIELD_INPUT} /><span className={discPct > 10 && !owner ? "text-[13px] font-semibold text-bad" : HINT}>{discPct}% of {formatPaise(items)}. Managers can give up to 10%; more needs the owner.</span></div>
              <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>How will they pay?</span><div className="flex flex-wrap gap-2">{([["upi", `UPI to ${me?.garage.upiId ?? "your UPI ID"}`], ["cash", "Cash"], ["udhaar", "Udhaar (pay later)"], ["card", "Card"]] as const).map(([v, l]) => <button key={v} type="button" aria-pressed={pay === v} onClick={() => setPay(v)} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${pay === v ? "border-ink bg-ink text-paper" : "border-line-strong bg-white"}`}>{l}</button>)}</div><span className={HINT}>You can also record the payment after saving.</span></div>
            </div>
            <div className="flex flex-col gap-1.5"><label htmlFor="bn-n" className={FIELD_LABEL}>Note on the bill (optional)</label><input id="bn-n" value={note} onChange={(e) => setNote(e.target.value)} className={FIELD_INPUT} /></div>
          </FormSection>
          <ErrorNote error={create.error} />{msg && <p role="status" className="m-0 text-sm font-semibold text-ok">{msg}</p>}
          <div className="flex flex-wrap gap-2.5"><button type="submit" className={btnClass("primary")} disabled={!ok || create.isPending}>Create bill</button><button type="button" className={btnClass("secondary")} onClick={() => { localStorage.setItem(DRAFT, JSON.stringify({ name, phone, lines, disc, note })); setMsg("Draft saved on this device."); }}>Save as draft</button></div>
        </form>
        <aside className={FORM_ASIDE}>
          <section className={ASIDE_CARD}><h2 className="m-0 font-sans text-[17px] font-[650]">Bill summary</h2>
            <div className={row("")}><span>Items total</span><span className="tabular-nums">{formatPaise(items)}</span></div>
            <div className={row("")}><span>Discount</span><span className="tabular-nums">− {formatPaise(discP)}</span></div>
            <div className={row("")}><span>Taxable value</span><span className="tabular-nums">{formatPaise(taxable)}</span></div>
            {interstate ? <div className={row("")}><span>IGST</span><span className="tabular-nums">{formatPaise(tax)}</span></div> : <><div className={row("")}><span>CGST</span><span className="tabular-nums">{formatPaise(Math.floor(tax / 2))}</span></div><div className={row("")}><span>SGST</span><span className="tabular-nums">{formatPaise(tax - Math.floor(tax / 2))}</span></div></>}
            <div className={row("")}><span>Round-off</span><span className="tabular-nums">₹0.00</span></div>
            <div className={row("border-t border-line pt-2.5 text-lg font-bold")}><span>Total to pay</span><span className="tabular-nums">{formatPaise(taxable + tax)}</span></div>
            <span className={HINT}>Bill number is given when you create it. Series: INV/. A draft has no number.</span></section>
          <section className={ASIDE_CARD}><h2 className="m-0 font-sans text-[17px] font-[650]">What you can do here</h2><span className="text-sm">Owner: everything. Manager: create bills, discount up to 10%. Accountant and Mechanic cannot create bills.</span></section>
          <span className="text-sm">Want a bill for a job instead? <Link href="/app/jobs" className="font-semibold">Open the job card</Link>.</span>
        </aside>
      </div>
    </Page>
  );
}
