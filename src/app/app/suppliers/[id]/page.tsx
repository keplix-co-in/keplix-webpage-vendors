"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PayMode } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { fmtDate } from "@/lib/dates";
import { rupeesToPaise } from "@/lib/money";
import { Button, Card, ErrorNote, Field, Input, LinkButton, Loading, Money, PageHeader, Phone, Select, StatusPill } from "@/components/ui";

export default function SupplierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["supplier", id], queryFn: () => api.supplier(id) });
  const [amount, setAmount] = useState(""); const [mode, setMode] = useState<PayMode>("cash"); const [ref, setRef] = useState("");
  const pay = useMutation({
    mutationFn: () => api.paySupplier(id, { amountPaise: rupeesToPaise(amount) ?? 0, mode, ...(ref ? { ref } : {}) }),
    onSuccess: () => { setAmount(""); setRef(""); for (const k of ["supplier", "suppliers", "purchases", "cash"]) void qc.invalidateQueries({ queryKey: [k] }); },
  });
  if (q.isLoading) return <Loading />;
  const d = q.data;
  if (!d) return <ErrorNote error={q.error ?? new Error("Supplier not found")} />;
  const s = d.supplier;
  return (
    <>
      <PageHeader title={s.name}>
        {can("purchases.manage") && <LinkButton href="/app/purchases/new">Enter purchase</LinkButton>}
      </PageHeader>
      <Card className="mb-4 grid gap-2 text-sm md:grid-cols-4">
        <div><span className="text-xs text-muted">Phone </span><Phone value={s.phone} /></div>
        <div><span className="text-xs text-muted">GSTIN </span><span className="font-mono">{s.gstin ?? "—"}</span></div>
        <div><span className="text-xs text-muted">Billed </span><Money paise={d.billedPaise} /></div>
        <div><span className="text-xs text-muted">Owed </span><Money paise={d.payablePaise} className="font-bold text-accent-dark" /></div>
      </Card>
      {can("suppliers.pay") && (
        <Card className="mb-4">
          <form className="grid gap-2 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); pay.mutate(); }}>
            <Field label="Pay amount (₹)"><Input required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={d.payablePaise ? String(d.payablePaise / 100) : ""} /></Field>
            <Field label="Mode"><Select value={mode} onChange={(e) => setMode(e.target.value as PayMode)}><option value="cash">Cash</option><option value="upi">UPI</option><option value="bank">Bank</option><option value="cheque">Cheque</option></Select></Field>
            <Field label="Reference"><Input value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
            <div className="flex items-end"><Button type="submit" disabled={pay.isPending}>Pay supplier</Button></div>
            <div className="md:col-span-4"><ErrorNote error={pay.error} /></div>
          </form>
        </Card>
      )}
      <Card>
        <h2 className="mb-2 font-bold">Ledger</h2>
        {d.ledger.length === 0 && <p className="text-sm text-muted">Nothing yet.</p>}
        <ul className="divide-y divide-line text-sm">
          {d.ledger.map((e) => (
            <li key={`${e.type}-${e.id}`} className="flex flex-wrap items-center gap-3 py-2">
              <span className="w-24 text-xs text-muted">{fmtDate(e.at)}</span>
              {e.type === "bill" ? <Link href={`/app/purchases/${e.id}`} className="flex-1 underline">{e.label}</Link> : <span className="flex-1">{e.label}</span>}
              <Money paise={e.type === "bill" ? e.debitPaise : e.creditPaise} className={e.type === "bill" ? "" : "text-ok"} />
              <span className="text-xs text-muted">bal</span><Money paise={e.balancePaise} />
            </li>
          ))}
        </ul>
      </Card>
      {d.bills.length > 0 && <Card className="mt-4"><h2 className="mb-2 font-bold">Bills</h2><ul className="divide-y divide-line text-sm">{d.bills.map((b) => <li key={b.id}><Link href={`/app/purchases/${b.id}`} className="flex gap-3 py-2"><span className="flex-1 font-mono">#{b.billNo}</span><StatusPill status={b.status} /><Money paise={b.totalPaise} /></Link></li>)}</ul></Card>}
    </>
  );
}
