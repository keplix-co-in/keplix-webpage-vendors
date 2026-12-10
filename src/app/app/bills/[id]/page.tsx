"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PayMethod } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { rupeesToPaise, formatPaise } from "@/lib/money";
import { ErrorNote, Loading, Money, TaxRows } from "@/components/ui";
import { ALink, Btn, Chip, FIELD_INPUT, LField, NoAccess, Page, Section, TitleBlock, type Tone } from "@/components/work";
import { fmtDate } from "@/lib/dates";
import { formatPlate } from "@/lib/plate";

export default function BillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const allowed = can("bills.view");
  const q = useQuery({ queryKey: ["bill", id], queryFn: () => api.bill(id), enabled: allowed });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["bill", id] }); void qc.invalidateQueries({ queryKey: ["bills"] }); void qc.invalidateQueries({ queryKey: ["payments"] }); void qc.invalidateQueries({ queryKey: ["udhaar"] }); };
  const [method, setMethod] = useState<PayMethod>("cash"); const [amount, setAmount] = useState(""); const [utr, setUtr] = useState("");
  const [reason, setReason] = useState("");
  const pay = useMutation({ mutationFn: () => api.recordPayment(id, { method, amountPaise: rupeesToPaise(amount) ?? 0, utr: method === "upi" ? utr : undefined }), onSuccess: () => { setAmount(""); setUtr(""); refresh(); } });
  const confirm = useMutation({ mutationFn: (p: string) => api.confirmPayment(p), onSuccess: refresh });
  const cancel = useMutation({ mutationFn: () => api.cancelBill(id, reason), onSuccess: refresh });
  if (!allowed) return <Page><NoAccess need="View bills" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Loading />;
  const b = q.data;
  if (!b) return <ErrorNote error={q.error ?? new Error("Not found")} />;
  const g = me?.garage;
  const bal = b.balancePaise;
  const open = b.status === "issued";
  const paid = open && bal <= 0;
  const st: [string, Tone] = !open ? ["Cancelled", "received"] : paid ? ["Paid", "done"] : b.paidPaise > 0 ? ["Part paid", "estimate"] : ["Unpaid", "estimate"];
  const waText = `Hi ${b.customer?.name ?? ""}, your bill #${b.number} of ${formatPaise(bal)} is ready. Pay here: ${b.payUrl ?? ""}`;
  const plate = b.vehicle?.plate ?? b.job?.vehicle?.plate;
  const vehicle = b.job?.vehicle;
  const head = "px-3 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2";
  const cell = "px-3 py-2.5 text-[15px]";

  return (
    <Page>
      <TitleBlock title={`Tax invoice #${b.number}`} subtitle={`${b.customer?.name ?? "Customer"}${vehicle ? ` · ${[vehicle.make, vehicle.model].filter(Boolean).join(" ")}` : ""} · made ${fmtDate(b.issuedAt)}. This is what the customer gets.`}>
        <ALink href="/app/bills">All bills</ALink>
      </TitleBlock>
      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[999_1_560px]">
          <article aria-label={`Tax invoice ${b.number}`} className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="font-heading text-[22px] font-bold">{g?.name ?? "Garage"}</span>
                {g?.city && <span className="text-sm text-ink-2">{g.city}</span>}
                {g?.gstin && <span className="text-sm text-ink-2">GSTIN <span className="font-mono font-semibold">{g.gstin}</span>{g.gstType ? ` · ${g.gstType[0].toUpperCase()}${g.gstType.slice(1)}` : ""}</span>}
                {g?.upiId && <span className="text-sm text-ink-2">UPI {g.upiId}</span>}
              </div>
              <div className="flex flex-col gap-1 sm:text-right">
                <span className="text-xs font-bold tracking-[.1em] text-ink-2">TAX INVOICE</span>
                <span className="font-mono text-base font-semibold">#{b.number}</span>
                <span className="text-sm text-ink-2">Date {fmtDate(b.issuedAt)}</span>
                {b.job && <Link href={`/app/jobs/${b.job.id}`} className="text-sm">Job J-{b.job.number}</Link>}
              </div>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4 border-y border-line py-4">
              <div className="flex flex-col gap-0.5"><span className="text-xs font-[650] uppercase tracking-[.06em] text-ink-2">Bill to</span><span className="text-base font-semibold">{b.customer ? <Link href={`/app/customers/${b.customer.id}`} className="no-underline">{b.customer.name}</Link> : "—"}</span>{b.customer?.phone && <span className="text-sm text-ink-2">{b.customer.phone}</span>}</div>
              {plate && <div className="flex flex-col gap-0.5"><span className="text-xs font-[650] uppercase tracking-[.06em] text-ink-2">Vehicle</span><span className="font-mono text-base font-semibold">{formatPlate(plate)}</span>{vehicle && <span className="text-sm text-ink-2">{[vehicle.make, vehicle.model].filter(Boolean).join(" ")}</span>}</div>}
            </div>
            <div role="table" aria-label="Invoice lines" className="overflow-x-auto">
              <div className="min-w-[520px]">
                <div role="row" className="grid grid-cols-[minmax(0,2.4fr)_50px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,.8fr)] bg-[#f2efe8]"><span role="columnheader" className={head}>Description</span><span role="columnheader" className={head}>Qty</span><span role="columnheader" className={`${head} text-right`}>Rate</span><span role="columnheader" className={`${head} text-right`}>Amount</span><span role="columnheader" className={`${head} text-right`}>GST</span></div>
                {b.lines?.map((l, i) => (
                  <div role="row" key={i} className="grid grid-cols-[minmax(0,2.4fr)_50px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,.8fr)] border-t border-[#f0ece4]"><span role="cell" className={cell}>{l.name}</span><span role="cell" className={`${cell} tabular-nums`}>{l.qty}</span><span role="cell" className={`${cell} text-right tabular-nums`}><Money paise={l.unitPaise} /></span><span role="cell" className={`${cell} text-right tabular-nums`}><Money paise={l.totalPaise} /></span><span role="cell" className={`${cell} text-right tabular-nums`}>{(l.gstRate ?? 0) > 0 ? `${l.gstRate}%` : "—"}</span></div>
                ))}
              </div>
            </div>
            <dl className="m-0 ml-auto flex w-full max-w-[340px] flex-col gap-1.5 text-[15px]">
              <div className="flex justify-between"><dt>Subtotal</dt><dd className="m-0"><Money paise={b.subtotalPaise} /></dd></div>
              <TaxRows taxPaise={b.taxPaise} cgstPaise={b.cgstPaise} sgstPaise={b.sgstPaise} />
              <div className="flex justify-between border-t border-line pt-1.5 font-bold"><dt>Total</dt><dd className="m-0"><Money paise={b.totalPaise} /></dd></div>
              <div className="flex justify-between"><dt>Paid</dt><dd className="m-0"><Money paise={b.paidPaise} /></dd></div>
              <div className={`flex justify-between font-bold ${paid ? "text-ok-bright" : "text-bad"}`}><dt>{paid ? "Paid in full" : "Balance due"}</dt><dd className="m-0"><Money paise={bal} /></dd></div>
            </dl>
            {b.cancelReason && <p className="m-0 text-sm text-bad">Cancelled: {b.cancelReason}</p>}
          </article>
        </div>

        <aside className="sticky top-4 flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <section aria-label="Bill status" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
            <div className="flex items-center justify-between"><span className="text-[13px] font-semibold text-ink-2">Status</span><Chip tone={st[1]}>{st[0]}</Chip></div>
            <span className="font-heading text-[32px] font-bold tabular-nums">{paid ? `${formatPaise(b.paidPaise)} received` : `${formatPaise(bal)} due`}</span>
            {open && b.payUrl && !paid && <a className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 text-[15px] font-semibold text-white no-underline hover:bg-accent-dark" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(waText)}`}>Send on WhatsApp</a>}
            {b.customer && bal > 0 && can("udhaar.view") && <Link href="/app/udhaar" className="text-sm font-semibold">See udhaar</Link>}
          </section>

          <Section id="pay-h" title="Payments" className="gap-2.5">
            <ul className="m-0 flex list-none flex-col p-0 text-sm">
              {b.payments?.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-2 border-t border-[#f0ece4] py-2 first:border-t-0"><span className="uppercase">{p.method}</span><Money paise={p.amountPaise} className="font-semibold" />{p.utr && <span className="font-mono text-xs">{p.utr}</span>}<Chip status={p.status} />
                  {p.status === "pending" && can("payments.confirm") && <button type="button" className="min-h-9 rounded-[10px] border border-line-strong bg-white px-3 text-sm font-semibold" onClick={() => confirm.mutate(p.id)} disabled={confirm.isPending}>Confirm UTR</button>}</li>
              ))}
            </ul>
            {(b.payments?.length ?? 0) === 0 && <p className="m-0 text-sm text-ink-2">No payments yet.</p>}
            <ErrorNote error={confirm.error} />
          </Section>

          {open && can("payments.record") && bal !== 0 && (
            <Section id="rec-h" title="Record payment" className="gap-3">
              <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); pay.mutate(); }}>
                <LField id="rp-m" label="Method"><select id="rp-m" value={method} onChange={(e) => setMethod(e.target.value as PayMethod)} className={FIELD_INPUT}><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="bank">Bank</option></select></LField>
                <LField id="rp-a" label="Amount (₹)"><input id="rp-a" required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(bal / 100)} className={FIELD_INPUT} /></LField>
                {method === "upi" && <LField id="rp-u" label="UTR (12 digits)"><input id="rp-u" required pattern="\d{12}" maxLength={12} value={utr} onChange={(e) => setUtr(e.target.value.replace(/\D/g, ""))} className={`${FIELD_INPUT} font-mono`} /></LField>}
                <ErrorNote error={pay.error} />
                <Btn type="submit" disabled={pay.isPending}>Record payment</Btn>
              </form>
            </Section>
          )}
          {open && can("bills.cancel") ? (
            <Section id="can-h" title="Cancel this bill" className="gap-3">
              <span className="text-[13px] leading-snug text-muted">A bill cannot be deleted, it is a tax record. Cancelling it is kept in the audit log.</span>
              <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); cancel.mutate(); }}>
                <LField id="cancel-reason" label="Reason (required)"><input id="cancel-reason" required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Wrong customer name on bill" className={FIELD_INPUT} /></LField>
                <ErrorNote error={cancel.error} />
                <Btn type="submit" kind="danger" disabled={cancel.isPending}>Cancel bill</Btn>
              </form>
            </Section>
          ) : open && <Section id="can-h" title="Cancel this bill"><span className="text-[13px] text-muted">Owner only. Ask the owner to cancel a bill.</span></Section>}
        </aside>
      </div>
    </Page>
  );
}
