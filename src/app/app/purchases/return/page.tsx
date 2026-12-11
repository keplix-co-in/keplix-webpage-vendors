"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtQty } from "@/lib/dates";
import { Button, Crumb, ErrorNote, Field, Input, LinkButton, NoAccess, PageHeader, Select } from "@/components/ui";

/**
 * Return to supplier: takes the returned quantity off the shelf (an audited stock adjustment with the supplier and reason in
 * the note). It does not yet make a debit note against the supplier ledger; the owner settles that with the supplier.
 * Needs stock.edit + purchases.manage.
 */
export default function ReturnToSupplier() {
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const ok = can("stock.edit") && can("purchases.manage");
  const suppliers = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers, enabled: ok });
  const parts = useQuery({ queryKey: ["parts", "all"], queryFn: () => api.parts({}), enabled: ok });
  const [f, setF] = useState({ supplierId: "", partId: "", qty: "1", reason: "" });
  const [done, setDone] = useState("");
  const part = parts.data?.find((p) => p.id === f.partId);
  const sup = suppliers.data?.find((s) => s.id === f.supplierId);
  const m = useMutation({
    mutationFn: () => api.adjustPart(f.partId, { qty: -Number(f.qty), note: `Returned to ${sup?.name}: ${f.reason}` }),
    onSuccess: () => { setDone(`${part?.name}: ${fmtQty(Number(f.qty))} sent back to ${sup?.name}. Stock is updated.`); setF({ ...f, partId: "", qty: "1", reason: "" }); void qc.invalidateQueries({ queryKey: ["parts"] }); void qc.invalidateQueries({ queryKey: ["part"] }); void qc.invalidateQueries({ queryKey: ["valuation"] }); },
  });
  if (!ok) return <NoAccess need="Return parts to a supplier" person={me.data?.user.name} role={me.data?.role.name} />;
  const valid = !!f.supplierId && !!f.partId && Number(f.qty) > 0 && f.reason.trim().length >= 3 && (!part || Number(f.qty) <= Math.max(part.onHand, 0));
  return (
    <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); setDone(""); m.mutate(); }}>
      <Crumb href="/app/purchases" label="Purchases" here="Return to supplier" />
      <PageHeader title="Return to supplier" subtitle="Send parts back. They come off your shelf and the change is kept with your name and the reason.">
        <LinkButton href="/app/purchases" variant="ghost">Cancel</LinkButton>
        <Button type="submit" disabled={!valid || m.isPending}>Save return</Button>
      </PageHeader>
      <section className="flex max-w-2xl flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
        <Field label="Supplier"><Select required value={f.supplierId} onChange={(e) => setF({ ...f, supplierId: e.target.value })}><option value="">Choose a supplier</option>{suppliers.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
        <Field label="Part" hint={part ? `${fmtQty(part.onHand)} ${part.unit} on the shelf now.` : undefined}><Select required value={f.partId} onChange={(e) => setF({ ...f, partId: e.target.value })}><option value="">Choose a part</option>{parts.data?.filter((p) => p.onHand > 0).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
        <Field label="Qty"><Input type="number" min="0" step="any" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field>
        <Field label="Reason" hint="For example: wrong part, damaged, not selling."><Input value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
        <ErrorNote error={m.error} />
        {done && <span role="status" className="text-sm font-semibold text-ok">{done}</span>}
      </section>
    </form>
  );
}
