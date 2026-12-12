"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorNote } from "@/components/ui";
import { Btn, Chip, FIELD_INPUT, FIELD_LABEL, HINT, NoAccess, Page, Section, btnClass, carName } from "@/components/work";
import { Ico, ICON, LoadGate, StepHeader } from "@/components/steps";
import { useCan } from "@/hooks/useMe";
import { inr, steps, type J } from "@/lib/steps";

export default function HandoverPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const can = useCan();
  const q = useQuery({ queryKey: ["handover", id], queryFn: () => steps.handover(id), enabled: can(["jobs.view_all", "bills.view"]) });
  if (!can(["jobs.view_all", "bills.view"])) return <Page><NoAccess need="Hand cars over" /></Page>;
  return <Page><LoadGate q={q}>{(d) => <Body key={d.handover.closedAt ?? "open"} id={id} d={d} />}</LoadGate></Page>;
}

const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

function Body({ id, d }: { id: string; d: J }) {
  const qc = useQueryClient(); const h = d.handover; const m = d.money; const b = d.bill; const closed = d.closed; const manage = d.can.close;
  const [parts, setParts] = useState<boolean | null>(h.oldPartsReturned); const [gate, setGate] = useState<string>(h.gatePassNo ?? ""); const [by, setBy] = useState<string>(h.deliveredBy ?? "");
  const [next, setNext] = useState(day(h.nextServiceDate)); const [km, setKm] = useState(String(h.nextServiceKm ?? ""));
  const [remind, setRemind] = useState<boolean>(h.remindNext); const [review, setReview] = useState<boolean>(h.askReview);
  const refresh = () => { for (const k of ["handover", "job", "job-steps"]) void qc.invalidateQueries({ queryKey: [k, id] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); };
  const body = () => ({ oldPartsReturned: parts, gatePassNo: gate || null, deliveredBy: by || null, nextServiceDate: next ? new Date(next).toISOString() : null, nextServiceKm: km ? Number(km.replace(/\D/g, "")) : null, remindNext: remind, askReview: review });
  const save = useMutation({ mutationFn: () => steps.saveHandover(id, body()), onSuccess: refresh });
  const close = useMutation({ mutationFn: async () => { await steps.saveHandover(id, body()); return steps.closeJob(id); }, onSuccess: refresh });
  const cust = d.job.customer;
  return (
    <>
      <StepHeader job={d.job} title="Delivery" active="handover" chip={<Chip tone={closed ? "done" : "done"}>{closed ? "Delivered" : "Ready"}</Chip>}
        sub={`${carName(d.job.vehicle)} · ${cust?.name} · Job J-${d.job.number} · ${d.job.complaint}. Hand the car over, take the money, close the job.`} actions={!manage && <Chip tone="received">View only</Chip>} />
      {closed && <div role="status" className="flex items-center gap-3.5 rounded-2xl border border-[#a6dbb9] bg-[#e8f7ee] px-5 py-3.5 text-[#135c32]"><Ico d={ICON.check} s={22} /><div className="flex flex-col gap-0.5"><b className="text-base">Job closed{h.closedAt ? ` at ${new Date(h.closedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : ""}. Car delivered to {cust?.name}.</b><span className="text-sm">{remind ? "Next service reminder is set. " : ""}{review ? "The review request goes out on WhatsApp." : ""}</span></div></div>}
      <ErrorNote error={save.error ?? close.error} />
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Section id="h-bill" title="1. Bill">
            {b ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-3.5">
                <span className="flex flex-col"><span className="font-mono text-[15px] font-semibold">Bill #{b.number}</span><span className="text-sm text-ink-2">{b.taxInvoice ? "Tax invoice" : "Bill"} · created {new Date(b.issuedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })} · {b.lineCount} lines</span></span>
                <span className="flex items-center gap-3"><b className="text-xl tabular-nums">{inr(b.totalPaise)}</b><Chip tone={b.paidPaise >= b.totalPaise ? "done" : "estimate"}>{b.paidPaise >= b.totalPaise ? "Paid" : b.paidPaise ? "Part paid" : "Unpaid"}</Chip></span>
              </div>
            ) : <div className="rounded-xl bg-[#fdf0c8] p-3.5 text-[15px] font-semibold text-[#7a4b05]">There is no bill yet. Make the bill first, then come back to close the job.</div>}
            <div className="flex flex-wrap gap-2.5">{b ? <><Link href={`/app/bills/${b.id}`} className={btnClass("secondary")}>Open bill</Link><Link href={`/app/bills/${b.id}`} className={btnClass("secondary")}>Record payment</Link></> : <Link href={`/app/jobs/${id}`} className={btnClass("primary")}>Make the bill on the job card</Link>}</div>
          </Section>
          {m && (
            <Section id="h-money" title="2. Money collected today">
              <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(190px,100%),1fr))]">
                <Money label="UPI (₹)" v={m.upiPaise} note={m.upiId ? `Straight to ${m.upiId}.` : "Confirmed UPI payments."} />
                <Money label="Cash (₹)" v={m.cashPaise} note="Goes into the cash book for today." />
                <Money label="Udhaar (₹)" v={m.udhaarPaise} note={`Added to the ledger of ${cust?.name}.`} />
              </div>
              <div className="flex flex-wrap justify-between gap-3 rounded-xl px-4 py-3 text-[15px]" style={{ background: m.matches ? "#e8f7ee" : "#fdf0c8" }}><span>Collected {inr(m.collectedPaise)} + udhaar {inr(m.udhaarPaise)}</span><b style={{ color: m.matches ? "#135c32" : "#7a4b05" }}>= {inr(m.collectedPaise + m.udhaarPaise)}{m.matches ? ", matches the bill" : `, bill is ${inr(b.totalPaise)}`}</b></div>
              {m.pendingPaise > 0 && <span className={HINT}>{inr(m.pendingPaise)} is still waiting to be confirmed on the Payments page.</span>}
              {m.owedBeforePaise > 0 && <div role="status" className="flex items-start gap-2 rounded-xl bg-[#fdf0c8] p-3 text-[15px] text-[#7a4b05]"><Ico d={ICON.clock} />{cust?.name} already owes {inr(m.owedBeforePaise)} ({m.owedBeforeDays} days). After today {inr(m.owedAfterPaise)}. Ask for the old udhaar first.</div>}
            </Section>
          )}
          <Section id="h-hand" title="3. Handing over">
            <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Old parts returned to the customer?</span>
              <div role="radiogroup" aria-label="Old parts" className="flex flex-wrap gap-2.5">{[[true, "Yes, returned"], [false, "No, customer left them"]].map(([v, l]) => <label key={String(v)} className={`flex min-h-11 min-w-[120px] flex-1 items-center gap-2.5 rounded-xl border px-4 text-[15px] ${parts === v ? "border-[#17140f]" : "border-line"}`}><input type="radio" className="size-5" name="parts" checked={parts === v} disabled={!manage || closed} onChange={() => setParts(v as boolean)} />{l}</label>)}</div></div>
            <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(190px,100%),1fr))]">
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Gate pass number</span><input className={`${FIELD_INPUT} font-mono`} value={gate} disabled={!manage || closed} onChange={(e) => setGate(e.target.value)} /><span className={HINT}>Guard checks this at the gate.</span></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Delivered by</span><input className={FIELD_INPUT} value={by} disabled={!manage || closed} onChange={(e) => setBy(e.target.value)} /></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Delivered at</span><input className={FIELD_INPUT} readOnly disabled value={h.closedAt ? new Date(h.closedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "Set when the job is closed"} /></label>
            </div>
          </Section>
        </div>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <Section id="h-next" title="Next service">
            <div className="grid gap-3"><label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Date</span><input type="date" className={FIELD_INPUT} value={next} disabled={!manage || closed} onChange={(e) => setNext(e.target.value)} /></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Or at (km)</span><input className={FIELD_INPUT} inputMode="numeric" value={km} disabled={!manage || closed} onChange={(e) => setKm(e.target.value)} /></label></div>
            <span className={HINT}>{h.derivedNext ? "Set by itself: 6 months or 10,000 km, whichever comes first. " : ""}{d.odometerKm ? `Odometer today: ${d.odometerKm.toLocaleString("en-IN")} km.` : ""}</span>
            <label className="flex items-center gap-2.5 text-[15px]"><input type="checkbox" className="size-5" checked={remind} disabled={!manage || closed} onChange={(e) => setRemind(e.target.checked)} />Remind {cust?.name?.split(" ")[0]} on WhatsApp 7 days before</label>
          </Section>
          <Section id="h-rev" title="Google review">
            <label className="flex items-center gap-2.5 text-[15px]"><input type="checkbox" className="size-5" checked={review} disabled={!manage || closed} onChange={(e) => setReview(e.target.checked)} />Ask for a Google review 2 hours after delivery</label>
            <span className={HINT}>Sent once. Never sent if the customer complained today.</span>
          </Section>
          <div className="flex flex-col gap-2.5">
            {manage && !closed && <><Btn kind="secondary" disabled={save.isPending} onClick={() => save.mutate()}>Save details</Btn><Btn disabled={close.isPending || !b || d.job.status !== "ready"} onClick={() => close.mutate()}><Ico d={ICON.check} />Close job</Btn></>}
            {closed && <button type="button" className={btnClass("secondary")} onClick={() => window.print()}><Ico d={ICON.print} />Print gate pass</button>}
            <span className={HINT}>{!manage ? "View only. Payments are confirmed on the Payments and bill pages." : d.job.status !== "ready" && !closed ? "The job must be marked Ready in the quality check before it can be closed." : "Closing the job locks the work lines. A later change needs a reason and is saved in the audit log."}</span>
          </div>
        </div>
      </div>
    </>
  );
}
const Money = ({ label, v, note }: { label: string; v: number; note: string }) => <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{label}</span><div className="flex min-h-11 items-center justify-end rounded-[10px] border border-line-strong bg-white px-3 text-[15px] tabular-nums">{inr(v) || "₹0"}</div><span className={HINT}>{note}</span></div>;
