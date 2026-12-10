"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PayMode } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { todayIST } from "@/lib/dates";
import { rupeesToPaise, formatPaise } from "@/lib/money";
import { Button, Card, ErrorNote, Field, Input, Loading, PageHeader, Select } from "@/components/ui";

interface Row { partId: string; qty: string; rate: string; gst: string }

function NewPurchase() {
  const router = useRouter(); const qc = useQueryClient(); const can = useCan();
  const initialPart = useSearchParams().get("partId") ?? "";
  const suppliers = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers });
  const parts = useQuery({ queryKey: ["parts", "", false], queryFn: () => api.parts() });
  const [f, setF] = useState({ supplierId: "", billNo: "", billDate: todayIST(), paid: "", mode: "cash" as PayMode, ref: "" });
  const [rows, setRows] = useState<Row[]>([{ partId: initialPart, qty: "1", rate: "", gst: "" }]);
  const setRow = (i: number, r: Partial<Row>) => setRows(rows.map((x, j) => (j === i ? { ...x, ...r } : x)));
  const pick = (i: number, partId: string) => {
    const p = parts.data?.find((x) => x.id === partId);
    setRow(i, { partId, gst: p ? String(p.gstRate) : "", rate: p?.buyPaise != null && p.buyPaise > 0 ? String(p.buyPaise / 100) : rows[i].rate });
  };
  const estimate = rows.reduce((s, r) => { const base = Math.round(Number(r.qty) * (rupeesToPaise(r.rate) ?? 0)); return s + base + Math.round(base * (Number(r.gst) || 0) / 100); }, 0);
  const m = useMutation({
    mutationFn: () => api.createPurchase({
      supplierId: f.supplierId, billNo: f.billNo, billDate: f.billDate,
      lines: rows.map((r) => ({ partId: r.partId, qty: Number(r.qty), ratePaise: rupeesToPaise(r.rate) ?? 0, gstRate: Number(r.gst) || 0 })),
      ...(f.paid && can("suppliers.pay") ? { paidPaise: rupeesToPaise(f.paid) ?? 0, paidMode: f.mode, paidRef: f.ref || undefined } : {}),
    }),
    onSuccess: (p) => { for (const k of ["purchases", "parts", "suppliers", "supplier"]) void qc.invalidateQueries({ queryKey: [k] }); router.push(`/app/purchases/${p.id}`); },
  });
  return (
    <>
      <PageHeader title="Enter purchase" />
      <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }} className="space-y-4">
        <Card className="grid gap-3 md:grid-cols-3">
          <Field label="Supplier"><Select required value={f.supplierId} onChange={(e) => setF({ ...f, supplierId: e.target.value })}><option value="">Choose…</option>{suppliers.data?.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
          <Field label="Supplier bill no"><Input required value={f.billNo} onChange={(e) => setF({ ...f, billNo: e.target.value })} className="font-mono" /></Field>
          <Field label="Bill date"><Input required type="date" max={todayIST()} value={f.billDate} onChange={(e) => setF({ ...f, billDate: e.target.value })} /></Field>
        </Card>
        <Card className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 md:grid-cols-6">
              <div className="col-span-2"><Select aria-label="Part" required value={r.partId} onChange={(e) => pick(i, e.target.value)}><option value="">Part…</option>{parts.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
              <Input aria-label="Quantity" required type="number" min="0.001" step="any" value={r.qty} onChange={(e) => setRow(i, { qty: e.target.value })} />
              <Input aria-label="Rate in rupees" required inputMode="decimal" placeholder="Rate ₹" value={r.rate} onChange={(e) => setRow(i, { rate: e.target.value })} />
              <Input aria-label="GST percent" type="number" min="0" max="100" step="any" placeholder="GST %" value={r.gst} onChange={(e) => setRow(i, { gst: e.target.value })} />
              <Button type="button" variant="ghost" disabled={rows.length === 1} aria-label="Remove row" onClick={() => setRows(rows.filter((_, j) => j !== i))}>×</Button>
            </div>
          ))}
          <Button type="button" variant="ghost" onClick={() => setRows([...rows, { partId: "", qty: "1", rate: "", gst: "" }])}>+ Add row</Button>
          <div className="flex justify-between border-t border-line pt-2 font-bold"><span>Total (with GST)</span><span className="font-mono">{formatPaise(estimate)}</span></div>
        </Card>
        {can("suppliers.pay") && (
          <Card className="grid gap-3 md:grid-cols-3">
            <Field label="Paid now (₹, optional)"><Input inputMode="decimal" value={f.paid} onChange={(e) => setF({ ...f, paid: e.target.value })} /></Field>
            <Field label="Mode"><Select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value as PayMode })}><option value="cash">Cash</option><option value="upi">UPI</option><option value="bank">Bank</option><option value="cheque">Cheque</option></Select></Field>
            <Field label="Reference"><Input value={f.ref} onChange={(e) => setF({ ...f, ref: e.target.value })} /></Field>
          </Card>
        )}
        <ErrorNote error={m.error} />
        <Button type="submit" disabled={m.isPending}>Save purchase</Button>
      </form>
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading />}><NewPurchase /></Suspense>; }
