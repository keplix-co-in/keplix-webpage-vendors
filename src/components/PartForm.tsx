"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCan, useMe } from "@/hooks/useMe";
import { api, ApiError, type Part, type PartInput } from "@/lib/api";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { PhotoPick } from "@/components/steps";
import { Button, ErrorNote, Field, Input, LinkButton, NoAccess, PageHeader } from "@/components/ui";

const CATS = ["Brakes", "Engine oil", "Filters", "Fluids", "Electrical", "Tyres", "Suspension", "Body"];
const UNITS = ["pcs", "litre", "set"];
const UNIT_LABEL: Record<string, string> = { pcs: "Pcs", litre: "Litre", set: "Set" };
const SECTION = "flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]";
const CHIP = "min-h-10 rounded-[10px] border px-3.5 text-sm font-semibold";

/** Add / edit part (PartNew board). Buy price only with stock.costs; opening stock only on create. */
export function PartForm({ part, onSubmit, pending, error }: { part?: Part; onSubmit: (b: PartInput, then?: "bill") => void; pending: boolean; error: unknown }) {
  const can = useCan();
  const me = useMe();
  const qc = useQueryClient();
  const [barcode, setBarcode] = useState(part?.barcode ?? "");
  const [fits, setFits] = useState<string[]>(part?.fits ?? []);
  const [fitText, setFitText] = useState("");
  const [addingFit, setAddingFit] = useState(false);
  const [photo, setPhoto] = useState(part?.photoUrl ?? "");
  const [cat, setCat] = useState(part?.category ?? "");
  const [f, setF] = useState({
    name: part?.name ?? "", partNo: part?.partNo ?? "", brand: part?.brand ?? "", unit: part?.unit ?? "pcs", hsn: part?.hsn ?? "",
    gstRate: String(part?.gstRate ?? 18), buy: part?.buyPaise != null ? String(part.buyPaise / 100) : "", sell: part ? String(part.sellPaise / 100) : "",
    mrp: part?.mrpPaise ? String(part.mrpPaise / 100) : "",
    reorder: String(part?.reorderLevel ?? 0), rack: part?.rack ?? "", opening: "", active: part?.active ?? true,
  });
  const gen = useMutation({
    mutationFn: () => api.makeBarcode(part!.id),
    onSuccess: (p) => { setBarcode(p.barcode ?? ""); void qc.invalidateQueries({ queryKey: ["part", part!.id] }); },
  });
  if (!can("stock.edit")) return <NoAccess need="Add or edit parts" person={me.data?.user.name} role={me.data?.role.name} />;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const canBuy = can("stock.costs");
  const buy = rupeesToPaise(f.buy); const sell = rupeesToPaise(f.sell);
  const loss = canBuy && buy != null && sell != null && sell < buy;
  const margin = canBuy && buy != null && sell ? `${Math.round(((sell - buy) / sell) * 100)}%` : "—";
  const units = UNITS.includes(f.unit) ? UNITS : [...UNITS, f.unit];
  const dupNo = error instanceof ApiError && error.code === "DUPLICATE_PART_NO" ? error.message : null;
  function submit(e: React.FormEvent, then?: "bill") {
    e.preventDefault();
    const b: PartInput = {
      name: f.name, partNo: f.partNo || null, brand: f.brand || null, unit: f.unit || "pcs", hsn: f.hsn || null, rack: f.rack || null,
      gstRate: Number(f.gstRate) || 0, sellPaise: sell ?? 0, reorderLevel: Number(f.reorder) || 0,
      category: cat || null, photoUrl: photo || null, mrpPaise: f.mrp ? rupeesToPaise(f.mrp) : null, fits,
    };
    if (canBuy && f.buy !== "") b.buyPaise = buy ?? 0;
    if (part) b.active = f.active;
    else if (Number(f.opening) > 0) b.openingQty = Number(f.opening);
    onSubmit(b, then);
  }
  const addFit = () => { const t = fitText.trim(); if (t && !fits.includes(t)) setFits([...fits, t]); setFitText(""); setAddingFit(false); };
  const back = part ? `/app/parts/${part.id}` : "/app/parts";
  const stock = part ? `In stock ${part.onHand}` : f.opening ? `In stock ${f.opening}` : "No stock yet";
  return (
    <form onSubmit={(e) => submit(e)} className="flex flex-col gap-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-ink-2"><Link href="/app/parts" className="font-semibold">Inventory</Link><span aria-hidden>/</span><span>{part ? part.name : "New part"}</span></nav>
      <PageHeader title={part ? "Edit part" : "Add a part"} subtitle="Tell the shelf about a part once. After that it shows up on estimates, bills and the low stock list.">
        <LinkButton href={back} variant="ghost">Cancel</LinkButton>
        <Button type="submit" disabled={pending}>Save part</Button>
      </PageHeader>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <section aria-labelledby="b-h" className={SECTION}>
            <h2 id="b-h" className="font-sans text-[17px] font-[650]">Basics</h2>
            <Field label="Part name" hint="Write it the way your mechanics say it, so search finds it."><Input required value={f.name} onChange={set("name")} placeholder="Front brake pad set, Creta" /></Field>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field label="Part number" hint="Printed on the box. Must be unique." error={dupNo}><Input value={f.partNo} onChange={set("partNo")} placeholder="BP-0986-C21" className="font-mono" invalid={!!dupNo} /></Field>
              <Field label="Brand" hint="Bosch, Castrol, Maruti Genuine."><Input value={f.brand} onChange={set("brand")} placeholder="Bosch" /></Field>
            </div>
            <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">Category</span>
              <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
                {CATS.map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(cat === c ? "" : c)} className={`${CHIP} ${cat === c ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{c}</button>)}
              </div></div>
            <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">Unit</span>
              <div role="group" aria-label="Unit" className="flex flex-wrap gap-2">
                {units.map((u) => <button key={u} type="button" aria-pressed={f.unit === u} onClick={() => setF({ ...f, unit: u })} className={`${CHIP} ${f.unit === u ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{UNIT_LABEL[u] ?? u}</button>)}
              </div>
              <span className="text-[13px] text-muted">Pcs for single items, litre for oil and coolant, set for pads and kits.</span></div>
            <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">Fits these vehicles</span>
              <div className="flex flex-wrap items-center gap-2">
                {fits.map((t) => <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-chip px-3 py-1 text-[13px] font-semibold text-[#4a443b]">{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => setFits(fits.filter((x) => x !== t))}>×</button></span>)}
                {addingFit
                  ? <span className="flex items-center gap-2"><Input autoFocus value={fitText} onChange={(e) => setFitText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addFit(); } }} placeholder="Hyundai Creta 2018–2023" className="min-w-56" /><Button variant="ghost" size="sm" onClick={addFit}>Add</Button></span>
                  : <Button variant="ghost" size="sm" onClick={() => setAddingFit(true)}>Add make and model</Button>}
              </div>
              <span className="text-[13px] text-muted">Optional. Helps the counter pick the right part when a car comes in.</span></div>
          </section>
          <section aria-labelledby="t-h" className={SECTION}>
            <h2 id="t-h" className="font-sans text-[17px] font-[650]">Tax and price</h2>
            <div className="grid gap-3.5 sm:grid-cols-3">
              <Field label="HSN code" hint="Same code your GST bill will print."><Input value={f.hsn} onChange={set("hsn")} placeholder="8708" className="font-mono" /></Field>
              <Field label="GST %" hint="5, 12, 18 or 28."><Input type="number" min="0" max="100" step="any" value={f.gstRate} onChange={set("gstRate")} placeholder="18" /></Field>
              <Field label="MRP (₹)" hint="Printed on the box."><Input inputMode="decimal" value={f.mrp} onChange={set("mrp")} placeholder="2650" /></Field>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-3">
              {canBuy && <Field label="Buy price (₹)" hint="What you pay the supplier, before GST."><Input inputMode="decimal" value={f.buy} onChange={set("buy")} placeholder="1650" /></Field>}
              <Field label="Sell price (₹)" hint="What the customer pays, before GST." error={loss ? `Sell price is lower than the buy price. You would lose ${formatPaise((buy ?? 0) - (sell ?? 0))} on every ${f.unit}.` : null}><Input required inputMode="decimal" value={f.sell} onChange={set("sell")} placeholder="2400" invalid={loss} /></Field>
              {canBuy && <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">Margin</span><div className={`flex min-h-11 items-center text-xl font-bold ${loss ? "text-bad" : "text-ok"}`}>{margin}</div><span className="text-[13px] text-muted">Worked out for you as you type.</span></div>}
            </div>
          </section>
          <section aria-labelledby="s-h" className={SECTION}>
            <h2 id="s-h" className="font-sans text-[17px] font-[650]">Shelf and stock</h2>
            <div className="grid gap-3.5 sm:grid-cols-3">
              {!part && <Field label="Opening stock" hint="How many are on the shelf right now."><Input type="number" min="0" step="any" value={f.opening} onChange={set("opening")} placeholder="0" /></Field>}
              <Field label="Reorder level" hint="Low stock alert comes when you have fewer than this."><Input type="number" min="0" step="any" value={f.reorder} onChange={set("reorder")} placeholder="2" /></Field>
              <Field label="Rack location" hint="Rack and shelf, for example A2."><Input value={f.rack} onChange={set("rack")} placeholder="A2" /></Field>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-56 flex-1"><Field label="Barcode" hint="Garage OS makes one for you. Print it from Label print."><Input readOnly value={barcode} placeholder="Not made yet" className="font-mono" /></Field></div>
              <Button variant="ghost" disabled={!part || !!barcode || gen.isPending} onClick={() => gen.mutate()}>Generate barcode</Button>
              {!part && <span className="basis-full text-[13px] text-muted">Save the part first, then Generate barcode makes one.</span>}
            </div>
            {part && <label className="flex min-h-11 items-center gap-2.5 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-ink" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Active (shows in lists and on job cards)</label>}
          </section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <section aria-labelledby="ph-h" className={SECTION}>
            <h2 id="ph-h" className="font-sans text-[17px] font-[650]">Photo</h2>
            <PhotoPick label="Add a photo of the box" onData={setPhoto} className="flex min-h-32 flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-line-strong bg-paper text-sm font-semibold text-ink-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photo ? <img src={photo} alt="Part box" className="max-h-40" /> : <span>Add a photo of the box</span>}
            </PhotoPick>
            {photo && <Button variant="ghost" size="sm" onClick={() => setPhoto("")}>Remove photo</Button>}
            <span className="text-[13px] text-muted">Helps new staff find the right part. Optional.</span>
          </section>
          <section aria-labelledby="pv-h" className={SECTION}>
            <h2 id="pv-h" className="font-sans text-[17px] font-[650]">How it will look</h2>
            <div className="flex flex-col gap-0.5 rounded-xl border border-line-soft bg-paper p-3">
              <span className="text-[15px] font-semibold">{f.name || "Part name"}</span>
              <span className="text-[13px] text-muted">{f.partNo || f.brand ? [f.partNo, f.brand].filter(Boolean).join(" · ") : "Part number · Brand"}</span>
              <span className="text-[13px] text-ink-2">{f.sell ? `${stock}${f.rack ? ` · Rack ${f.rack}` : ""} · Sell ${formatPaise(sell)} + GST ${f.gstRate}%` : "Stock, rack and sell price show here"}</span>
            </div>
            <span className="text-[13px] text-muted">This is the line your counter sees in Inventory.</span>
          </section>
          <div className="flex flex-col gap-2.5">
            <Button type="submit" disabled={pending}>Save part</Button>
            {!part && <Button variant="ghost" disabled={pending} onClick={(e) => submit(e as unknown as React.FormEvent, "bill")}>Save and add stock from a bill</Button>}
            {!dupNo && <ErrorNote error={error} />}
            <span className="text-[13px] text-muted">Saved parts are written to the audit log.</span>
          </div>
        </aside>
      </div>
    </form>
  );
}
