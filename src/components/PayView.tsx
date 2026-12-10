"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button, Card, ErrorNote, Field, Input, Loading, Money, PlateChip, TaxRows } from "@/components/ui";

export function validUtr(v: string) { return /^\d{12}$/.test(v); }

export function PayView({ billId, sig }: { billId: string; sig: string }) {
  const q = useQuery({ queryKey: ["pay", billId, sig], queryFn: () => api.publicBill(billId, sig), retry: false });
  const [utr, setUtr] = useState(""); const [done, setDone] = useState(false);
  const [err, setErr] = useState<unknown>(null); const [busy, setBusy] = useState(false);

  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorNote error={q.error ?? new Error("Bill not found")} />;
  const d = q.data; const b = d.bill; const due = b.balancePaise;

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    if (!validUtr(utr)) return setErr(new Error("UTR is 12 digits"));
    setBusy(true);
    try { await api.submitUtr(billId, sig, utr); setDone(true); } catch (x) { setErr(x); } finally { setBusy(false); }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{d.garage.name}</h1>
      <p className="text-sm text-muted">Bill #{b.number} {d.customerName ? `· ${d.customerName}` : ""} {d.vehicle && <PlateChip plate={d.vehicle.plate} />}</p>
      <Card>
        <ul className="divide-y divide-line text-sm">
          {b.lines.map((l, i) => <li key={i} className="flex justify-between py-2"><span>{l.name} × {l.qty}</span><Money paise={l.totalPaise} /></li>)}
        </ul>
        {((b.cgstPaise ?? 0) > 0 || (b.sgstPaise ?? 0) > 0) && <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm"><TaxRows taxPaise={b.taxPaise} cgstPaise={b.cgstPaise} sgstPaise={b.sgstPaise} /></dl>}
        <div className="mt-3 flex justify-between border-t border-line pt-3 font-bold"><span>Total</span><Money paise={b.totalPaise} /></div>
        <div className="flex justify-between text-sm text-muted"><span>Paid</span><Money paise={b.paidPaise} /></div>
        <div className="flex justify-between text-lg font-bold"><span>To pay</span><Money paise={due} /></div>
      </Card>
      {due > 0 && d.upiUri && <a href={d.upiUri} className="flex min-h-12 items-center justify-center rounded-lg bg-accent font-semibold text-white">Pay with UPI</a>}
      {due > 0 && !d.upiUri && <p className="rounded-lg bg-amber-50 p-3 text-sm">Online UPI payment is not set up for this garage yet. Please pay at the counter, or pay by UPI to the garage directly and enter the UTR below.</p>}
      {due > 0 && (done ? <p role="status" className="rounded-lg bg-green-50 p-3 text-ok">Thanks. The garage will confirm your payment.</p> : (
        <Card>
          <form onSubmit={submit} className="space-y-3">
            <h2 className="font-bold">Already paid? Enter UTR</h2>
            <Field label="12-digit UTR"><Input inputMode="numeric" maxLength={12} value={utr} onChange={(e) => setUtr(e.target.value.replace(/\D/g, ""))} className="font-mono" /></Field>
            <ErrorNote error={err} />
            <Button type="submit" disabled={busy} variant="dark" className="w-full">Submit UTR</Button>
          </form>
        </Card>
      ))}
    </div>
  );
}
