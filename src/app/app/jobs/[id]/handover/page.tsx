"use client";
import { useT } from "@/lib/i18n";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorNote } from "@/components/ui";
import { Btn, Chip, FIELD_INPUT, FIELD_LABEL, HINT, NoAccess, Page, Section, btnClass, carName } from "@/components/work";
import { Ico, ICON, LoadGate, StepHeader, JobColumns, RailCard } from "@/components/steps";
import { CloseJob } from "@/components/jobflow/CloseJob";
import { useCan, useMe } from "@/hooks/useMe";
import { apiC } from "@/lib/groupE";
import { MONEY_LINE, rupees } from "@/lib/jobflow";
import { steps, type J } from "@/lib/steps";
import { formatPlate } from "@/lib/plate";

/** The garage presses send itself: WhatsApp opens with the review link ready. */
function AskReview({ jobId }: { jobId: string }) {
  const tr = useT();
  const can = useCan(); const ask = useMutation({ mutationFn: () => apiC.requestReviews([jobId]) });
  const item = ask.data?.items?.[0];
  if (!can("appointments.manage")) return null;
  return (
    <span className="mt-1 flex flex-wrap items-center gap-2">
      {item?.link ? <a href={item.link} target="_blank" rel="noreferrer" className={btnClass("primary")}>{tr("Open WhatsApp")}</a>
        : <button type="button" disabled={ask.isPending} onClick={() => ask.mutate()} className={btnClass("secondary")}>{tr("Ask for a review")}</button>}
      {ask.data && !item?.link && <span className="text-sm">{tr("No WhatsApp number to send to.")}</span>}
      <ErrorNote error={ask.error} />
    </span>
  );
}

export default function HandoverPage({ params }: { params: Promise<{ id: string }> }) {
  const tr = useT();
  const { id } = use(params); const can = useCan();
  const q = useQuery({ queryKey: ["handover", id], queryFn: () => steps.handover(id), enabled: can(["jobs.view_all", "bills.view"]) });
  if (!can(["jobs.view_all", "bills.view"])) return <Page><NoAccess need={tr("Create bills and record payments")} /></Page>;
  return <Page><LoadGate q={q}>{(d) => <Body key={d.handover.closedAt ?? "open"} id={id} d={d} />}</LoadGate></Page>;
}

const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "");
const dMon = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Step 4 of 4 (canvas JobHandover): bill and payment, handing over, next service due with a WhatsApp reminder, then Close job. */
function Body({ id, d }: { id: string; d: J }) {
  const tr = useT(); const can = useCan();
  const me = useMe().data; const qc = useQueryClient(); const h = d.handover; const m = d.money; const b = d.bill; const showMoney: boolean = d.can.money && b?.totalPaise !== undefined; // no money role: the server leaves the amounts out, so never print them as ₹0
  const closed = d.closed; const manage = d.can.close;
  const [parts, setParts] = useState<boolean | null>(h.oldPartsReturned); const [by, setBy] = useState<string>(h.deliveredBy ?? "");
  const [next, setNext] = useState(day(h.nextServiceDate)); const [km, setKm] = useState(String(h.nextServiceKm ?? ""));
  const [remind, setRemind] = useState<boolean>(h.reminder ?? h.remindNext ?? true); const [review, setReview] = useState<boolean>(h.askReview);
  const refresh = () => { for (const k of ["handover", "job", "job-steps"]) void qc.invalidateQueries({ queryKey: [k, id] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); };
  const body = () => ({ oldPartsReturned: parts, deliveredBy: by || null, nextServiceDate: next ? new Date(next).toISOString() : null, nextServiceKm: km ? Number(km.replace(/\D/g, "")) : null, reminder: remind, askReview: review });
  const save = useMutation({ mutationFn: () => steps.saveHandover(id, body()), onSuccess: refresh });
  const close = useMutation({ mutationFn: async () => { await steps.saveHandover(id, body()); return steps.closeJob(id); }, onSuccess: refresh });
  const router = useRouter();
  const pass = useMutation({ mutationFn: async () => { if (!closed) await steps.saveHandover(id, body()); return steps.gatePass(id); }, onSuccess: () => { refresh(); router.push(`/app/jobs/${id}/gatepass`); } });
  const cust = d.job.customer; const first = (cust?.name ?? "").split(" ")[0];
  const total: number = b?.totalPaise ?? 0;
  const split = { cash: m?.collectedPaise ?? b?.paidPaise ?? 0, upi: 0, card: 0, udhaar: m?.udhaarPaise ?? 0 };
  // udhaarPaise is only what the customer agreed to pay later; anything else is still unpaid and blocks Close
  const unpaid = showMoney && m && !closed ? Math.max(0, total - split.cash - split.udhaar) : 0;
  const remindOn = next ? new Date(new Date(next).getTime() - 3 * 86_400_000).toISOString() : null;
  const preview = `Namaste ${first} ji, your ${carName(d.job.vehicle)} (${formatPlate(d.job.vehicle?.plate)}) is due for its next service${next ? ` on ${dMon(next)}` : km ? ` at ${Number(km.replace(/\D/g, "")).toLocaleString("en-IN")} km` : ""}. Book a slot with ${me?.garage.name ?? "us"}.`;
  return (
    <>
      <StepHeader job={d.job} title={tr("Handover")} active="handover" chip={closed || !d.job.status ? <Chip tone="done">{closed ? tr("Delivered") : tr("Ready")}</Chip> : <Chip status={d.job.status} />}
        sub={tr("Step 4 of 4")} actions={!manage && <Chip tone="received">{tr("View only")}</Chip>} />
      {closed && <div role="status" className="flex items-center gap-3.5 rounded-2xl border border-[#a6dbb9] bg-[#e8f7ee] px-5 py-3.5 text-[#135c32]"><Ico d={ICON.check} s={22} /><div className="flex flex-col gap-0.5"><b className="text-base">{tr("Job closed")}{h.closedAt ? `, ${new Date(h.closedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : ""}{tr(". Car delivered to")} {cust?.name}.</b><span className="text-sm">{remind && next ? tr("Next service reminder is set. ") : ""}</span>{review && <AskReview jobId={id} />}</div></div>}
      <ErrorNote error={save.error ?? close.error ?? pass.error} />
      <JobColumns rail={<>
          <RailCard next={closed ? tr("Delivered. Nothing left to do.") : !manage ? tr("The owner or manager closes this job.") : !b ? tr("Make the bill first.") : unpaid > 0 ? tr("Take the payment first.") : h.gatePassNo ? tr("Hand the car over, then close the job.") : tr("Create the gate pass.")}>
            {showMoney && <div className="flex justify-between gap-3 border-b border-line pb-3 text-[17px] font-bold"><span>{tr("Bill total")}</span><span className="tabular-nums">{rupees(total)}</span></div>}
          <div className="flex flex-col gap-2.5">
            {manage && !closed && <><Btn kind="secondary" disabled={save.isPending} onClick={() => save.mutate()}>{tr("Save details")}</Btn><CloseJob total={total} split={split} hasBill={!!b} busy={close.isPending} onClose={() => close.mutate()} /></>}
            {h.gatePassNo
              ? <Link href={`/app/jobs/${id}/gatepass`} className={btnClass("secondary")}><Ico d={ICON.print} />{tr("Print gate pass")}</Link>
              : manage && <Btn kind="secondary" disabled={!b || unpaid > 0 || pass.isPending} onClick={() => pass.mutate()}><Ico d={ICON.print} />{pass.isPending ? tr("Creating…") : tr("Create gate pass")}</Btn>}
            <span className={HINT}>{!manage ? tr("View only. Payments are confirmed on the Payments and bill pages.") : tr("A job can't close until its bill is paid or marked pay later. Closing the job locks the work lines.")}</span>
          </div>
          </RailCard>
      </>}>
          <Section id="h-bill" title={tr("1. Bill and payment")}>
            {b ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-3.5">
                <span className="flex flex-col"><span className="font-mono text-[15px] font-semibold">{tr("Bill #{a}", { a: b.number })}</span><span className="text-sm text-ink-2">{b.taxInvoice ? tr("Tax invoice") : tr("Bill")}{showMoney && <> · {MONEY_LINE(split, total)}</>}</span></span>
                {showMoney && <span className="flex items-center gap-3"><b className="text-xl tabular-nums">{rupees(total)}</b></span>}
              </div>
            ) : <div className="rounded-xl bg-[#fdf0c8] p-3.5 text-[15px] font-semibold text-[#7a4b05]">{tr("There is no bill yet. Make the bill first, then come back to close the job.")}</div>}
            {unpaid > 0 && <div role="alert" className="rounded-xl bg-[#fdf0c8] p-3.5 text-[15px] font-semibold text-[#7a4b05]">{rupees(unpaid)} {tr("is not paid and not marked pay later. Record the payment or mark it pay later on the bill, then close the job.")}{m.pendingPaise > 0 ? tr(" {a} is waiting to be confirmed.", { a: rupees(m.pendingPaise) }) : ""}</div>}
            <div className="flex flex-wrap gap-2.5">{b ? <>{can("bills.view") && <Link href={`/app/bills/${b.id}`} className={btnClass("secondary")}>{tr("Open bill")}</Link>}{can("bills.view") && can("payments.record") && <Link href={`/app/bills/${b.id}?pay=1`} className={btnClass("secondary")}>{tr("Record payment")}</Link>}</> : can("bills.create") && <Link href={`/app/jobs/${id}/bill`} className={btnClass("primary")}>{tr("Go to the bill step")}</Link>}</div>
          </Section>
          <Section id="h-hand" title={tr("2. Handing over")}>
            <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{tr("Old parts returned to the customer?")}</span>
              <div role="radiogroup" aria-label={tr("Old parts")} className="flex flex-wrap gap-2.5">{[[true, tr("Yes, returned")], [false, tr("No, customer left them")]].map(([v, l]) => <label key={String(v)} className={`flex min-h-11 min-w-[120px] flex-1 items-center gap-2.5 rounded-xl border px-3.5 text-[15px] ${parts === v ? "border-accent bg-[#fff0e6]" : "border-line"}`}><input type="radio" name="parts" className="size-[18px]" checked={parts === v} disabled={!manage || closed} onChange={() => setParts(v as boolean)} />{l as string}</label>)}</div></div>
            <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(190px,100%),1fr))]">
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{tr("Gate pass number")}</span><input className={`${FIELD_INPUT} font-mono`} value={h.gatePassNo || tr("Made when you press Create gate pass")} readOnly disabled /><span className={HINT}>{tr("Numbered by the app. Guard checks it at the gate.")}</span></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{tr("Delivered by")}</span><input className={FIELD_INPUT} value={by} disabled={!manage || closed} onChange={(e) => setBy(e.target.value)} /></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{tr("Delivered at")}</span><input className={FIELD_INPUT} readOnly disabled value={h.closedAt ? new Date(h.closedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : tr("When you close the job")} /></label>
            </div>
          </Section>
          <Section id="h-next" title={tr("Next service due")}>
            <div className="grid grid-cols-2 gap-3"><label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{tr("Date")}</span><input type="date" className={FIELD_INPUT} value={next} disabled={!manage || closed} onChange={(e) => setNext(e.target.value)} /></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{tr("Or at (km)")}</span><input className={FIELD_INPUT} inputMode="numeric" value={km} disabled={!manage || closed} onChange={(e) => setKm(e.target.value)} /></label></div>
            <span className={HINT}>{h.derivedNext ? tr("Filled in from this service type: 6 months or 10,000 km, whichever comes first. Change it if the customer asks.") : tr("Change it if the customer asks.")}</span>
            <div className="flex items-center justify-between gap-3"><span id="rem-l" className="text-[15px] font-[650]">{tr("WhatsApp reminder")}</span>
              <button type="button" role="switch" aria-checked={remind} aria-labelledby="rem-l" disabled={!manage || closed} onClick={() => setRemind(!remind)} className={`relative h-7 w-12 flex-none cursor-pointer rounded-full border-0 ${remind ? "bg-ok" : "bg-[#b3ab9e]"}`}><span className={`absolute top-0.5 size-6 rounded-full bg-white transition-all ${remind ? "left-[22px]" : "left-0.5"}`} /></button></div>
            <span className={HINT}>{tr("On by default.")} {remind && remindOn ? tr("Sent 3 days before the date, on {a}, at 10:00 am.", { a: dMon(remindOn) }) : remind ? tr("Sent 3 days before the date.") : tr("Off. No reminder will be sent.")}</span>
            {remind && <div className="rounded-xl bg-[#d8f3e1] p-3 text-[13px] leading-relaxed text-ink">{preview}</div>}
            <span className={HINT}>{tr("This is the message {a} will get. Turn the switch off if they do not want reminders.", { a: first })}</span>
          </Section>
          <Section id="h-rev" title={tr("Google review")}>
            <label className="flex items-center gap-2.5 text-[15px]"><input type="checkbox" className="size-5" checked={review} disabled={!manage || closed} onChange={(e) => setReview(e.target.checked)} />{tr("Ask for a Google review 2 hours after delivery")}</label>
            <span className={HINT}>{tr("Sent once. Never sent if the customer complained today.")}</span>
          </Section>
      </JobColumns>
    </>
  );
}
