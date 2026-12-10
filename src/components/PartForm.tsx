"use client";
import { useState } from "react";
import { useCan } from "@/hooks/useMe";
import type { Part, PartInput } from "@/lib/api";
import { rupeesToPaise } from "@/lib/money";
import { Button, ErrorNote, Field, Input } from "@/components/ui";

/** New / edit part. Buy price is only editable with stock.costs (the server would 403 otherwise); opening stock only on create. */
export function PartForm({ part, onSubmit, pending, error }: { part?: Part; onSubmit: (b: PartInput) => void; pending: boolean; error: unknown }) {
  const can = useCan();
  const [f, setF] = useState({
    name: part?.name ?? "", partNo: part?.partNo ?? "", brand: part?.brand ?? "", unit: part?.unit ?? "pcs", hsn: part?.hsn ?? "",
    gstRate: String(part?.gstRate ?? 0), buy: part?.buyPaise != null ? String(part.buyPaise / 100) : "", sell: part ? String(part.sellPaise / 100) : "",
    reorder: String(part?.reorderLevel ?? 0), rack: part?.rack ?? "", opening: "", active: part?.active ?? true,
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const b: PartInput = {
      name: f.name, partNo: f.partNo || null, brand: f.brand || null, unit: f.unit || "pcs", hsn: f.hsn || null, rack: f.rack || null,
      gstRate: Number(f.gstRate) || 0, sellPaise: rupeesToPaise(f.sell) ?? 0, reorderLevel: Number(f.reorder) || 0,
    };
    if (can("stock.costs") && f.buy !== "") b.buyPaise = rupeesToPaise(f.buy) ?? 0;
    if (part) b.active = f.active;
    else if (Number(f.opening) > 0) b.openingQty = Number(f.opening);
    onSubmit(b);
  }
  return (
    <form className="grid gap-3 md:grid-cols-3" onSubmit={submit}>
      <Field label="Name"><Input required value={f.name} onChange={set("name")} /></Field>
      <Field label="Part no"><Input value={f.partNo} onChange={set("partNo")} className="font-mono" /></Field>
      <Field label="Brand"><Input value={f.brand} onChange={set("brand")} /></Field>
      <Field label="Unit"><Input required value={f.unit} onChange={set("unit")} placeholder="pcs, litre, set" /></Field>
      <Field label="HSN"><Input value={f.hsn} onChange={set("hsn")} className="font-mono" /></Field>
      <Field label="GST %"><Input type="number" min="0" max="100" step="any" value={f.gstRate} onChange={set("gstRate")} /></Field>
      {can("stock.costs") && <Field label="Buy price (₹)"><Input inputMode="decimal" value={f.buy} onChange={set("buy")} /></Field>}
      <Field label="Sell price (₹)"><Input required inputMode="decimal" value={f.sell} onChange={set("sell")} /></Field>
      <Field label="Reorder level"><Input type="number" min="0" step="any" value={f.reorder} onChange={set("reorder")} /></Field>
      <Field label="Rack"><Input value={f.rack} onChange={set("rack")} /></Field>
      {!part && <Field label="Opening stock"><Input type="number" min="0" step="any" value={f.opening} onChange={set("opening")} /></Field>}
      {part && <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Active</label>}
      <div className="flex items-end"><Button type="submit" disabled={pending}>Save part</Button></div>
      <div className="md:col-span-3"><ErrorNote error={error} /></div>
    </form>
  );
}
