"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PayMethod } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { rupeesToPaise, formatPaise } from "@/lib/money";
import { Button, Card, ErrorNote, Field, Input, Loading, Money, PageHeader, Select, StatusPill, TaxRows } from "@/components/ui";

export default function BillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["bill", id], queryFn: () => api.bill(id) });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["bill", id] }); void qc.invalidateQueries({ queryKey: ["bills"] }); void qc.invalidateQueries({ queryKey: ["payments"] }); void qc.invalidateQueries({ queryKey: ["udhaar"] }); };
  const [method, setMethod] = useState<PayMethod>("cash"); const [amount, setAmount] = useState(""); const [utr, setUtr] = useState("");
  const [reason, setReason] = useState("");
  const pay = useMutation({ mutationFn: () => api.recordPayment(id, { method, amountPaise: rupeesToPaise(amount) ?? 0, utr: method === "upi" ? utr : undefined }), onSuccess: () => { setAmount(""); setUtr(""); refresh(); } });
  const confirm = useMutation({ mutationFn: (p: string) => api.confirmPayment(p), onSuccess: refresh });
  const cancel = useMutation({ mutationFn: () => api.cancelBill(id, reason), onSuccess: refresh });
  if (q.isLoading) return <Loading />;
  const b = q.data;
  if (!b) return <ErrorNote error={q.error ?? new Error("Not found")} />;
  const bal = b.balancePaise;
  const open = b.status === "issued";
  const waText = `Hi ${b.customer?.name ?? ""}, your bill #${b.number} of ${formatPaise(bal)} is ready. Pay here: ${b.payUrl ?? ""}`;
  return (
    <>
      <PageHeader title={`Bill #${b.number}`}>
        <StatusPill status={b.status} />
        {b.jobId && <Link href={`/app/jobs/${b.jobId}`} className="text-sm underline">Job</Link>}
        {b.customer && bal != null && bal > 0 && <Link href="/app/udhaar" className="text-sm underline">Udhaar</Link>}
        {open && b.payUrl && <a className="inline-flex min-h-10 items-center rounded-lg bg-ok px-4 text-sm font-semibold text-white" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(waText)}`}>Share on WhatsApp</a>}
      </PageHeader>
      <Card className="mb-4">
        <div className="mb-2 text-sm">{b.customer ? <Link className="underline" href={`/app/customers/${b.customer.id}`}>{b.customer.name}</Link> : "—"}</div>
        <ul className="divide-y divide-line text-sm">{b.lines?.map((l, i) => <li key={i} className="flex justify-between py-2"><span>{l.name} × {l.qty}{(l.gstRate ?? 0) > 0 && <span className="text-xs text-muted"> · GST {l.gstRate}%</span>}</span><Money paise={l.totalPaise} /></li>)}</ul>
        <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd><Money paise={b.subtotalPaise} /></dd></div>
          <TaxRows taxPaise={b.taxPaise} cgstPaise={b.cgstPaise} sgstPaise={b.sgstPaise} />
          <div className="flex justify-between font-bold"><dt>Total</dt><dd><Money paise={b.totalPaise} /></dd></div>
          <div className="flex justify-between"><dt>Paid</dt><dd><Money paise={b.paidPaise} /></dd></div>
          <div className="flex justify-between font-bold text-accent-dark"><dt>Balance</dt><dd><Money paise={bal} /></dd></div>
        </dl>
        {b.cancelReason && <p className="mt-2 text-sm text-bad">Cancelled: {b.cancelReason}</p>}
      </Card>
      <Card className="mb-4"><h2 className="mb-2 font-bold">Payments</h2>
        <ul className="divide-y divide-line text-sm">
          {b.payments?.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-2 py-2"><span className="uppercase">{p.method}</span><Money paise={p.amountPaise} />
              {p.utr && <span className="font-mono text-xs">{p.utr}</span>}<StatusPill status={p.status} />
              {p.status === "pending" && can("payments.confirm") && <Button onClick={() => confirm.mutate(p.id)} disabled={confirm.isPending}>Confirm UTR</Button>}</li>
          ))}
        </ul>
        {(b.payments?.length ?? 0) === 0 && <p className="text-sm text-muted">No payments yet.</p>}
        <ErrorNote error={confirm.error} />
      </Card>
      {open && can("payments.record") && bal !== 0 && (
        <Card className="mb-4">
          <form className="grid gap-2 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); pay.mutate(); }}>
            <Field label="Method"><Select value={method} onChange={(e) => setMethod(e.target.value as PayMethod)}><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="bank">Bank</option></Select></Field>
            <Field label="Amount (₹)"><Input required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(bal / 100)} /></Field>
            {method === "upi" && <Field label="UTR (12 digits)"><Input required pattern="\d{12}" maxLength={12} value={utr} onChange={(e) => setUtr(e.target.value.replace(/\D/g, ""))} className="font-mono" /></Field>}
            <div className="flex items-end"><Button type="submit" disabled={pay.isPending}>Record payment</Button></div>
            <div className="md:col-span-4"><ErrorNote error={pay.error} /></div>
          </form>
        </Card>
      )}
      {open && can("bills.cancel") && (
        <Card><form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); cancel.mutate(); }}>
          <Field label="Cancel this bill"><Input required placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <Button type="submit" variant="danger" disabled={cancel.isPending}>Cancel bill</Button><ErrorNote error={cancel.error} />
        </form></Card>
      )}
    </>
  );
}
