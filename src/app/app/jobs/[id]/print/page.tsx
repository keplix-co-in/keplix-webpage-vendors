"use client";
import { JobPhoto } from "@/components/work/JobPhoto";
import { useT, english } from "@/lib/i18n";
/* eslint-disable @next/next/no-img-element */
import { use, useState } from "react";
import { callablePhone } from "@/lib/phone";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useMe } from "@/hooks/useMe";
import { useSeesCustomers } from "@/hooks/useSeesCustomers";
import { approvalOf, billTotals } from "@/lib/jobflow";
import { Btn, NoAccess, Page } from "@/components/work";
import { LoadGate } from "@/components/steps";
import { useCan } from "@/hooks/useMe";
import { inr, steps, type J } from "@/lib/steps";
import { formatPlate } from "@/lib/plate";

const stamp = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }) : "—");
const TERMS = [
  "The estimate is a guess until the customer approves it. Extra work is done only after the customer says yes (call, WhatsApp link or signature).",
  "Old parts are kept for the customer unless they say otherwise at delivery.",
  "Cars not collected within 7 days of the ready message may be charged parking (the garage sets this).",
  "The garage is not responsible for valuables left in the car. Items listed above were noted at check-in.",
];

/** Board "JobCardPrint": the paper job card. Prices can be hidden for the copy that goes to the workshop floor. */
export default function PrintPage({ params }: { params: Promise<{ id: string }> }) {
  const tr = useT();
  const { id } = use(params); const can = useCan();
  const [prices, setPrices] = useState(true);
  const money = can(["jobs.prices", "bills.view"]);
  const q = useQuery({ queryKey: ["print", id, prices && money], queryFn: () => steps.print(id, prices && money), enabled: can(["jobs.view_all", "jobs.view_own", "bills.view"]) });
  if (!can(["jobs.view_all", "jobs.view_own", "bills.view"])) return <Page><NoAccess need={tr("Print job cards")} /></Page>;
  return (
    <Page>
      <style>{tr("@page{size:A4;margin:10mm}@media print{aside,header,nav,.no-print{display:none!important}main{padding:0!important}body{background:#fff!important}}")}</style>
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href={`/app/jobs/${id}`} className="text-sm font-semibold">{tr("Back to the job")}</Link>
        <div className="flex items-center gap-3">
          {money && <label className="flex items-center gap-2 text-[15px]"><input type="checkbox" className="size-5" checked={prices} onChange={(e) => setPrices(e.target.checked)} />{tr("Show prices")}</label>}
          <Btn onClick={() => window.print()}>{tr("Print")}</Btn>
        </div>
      </div>
      <LoadGate q={q}>{(d) => <Card d={d} summary={prices && money ? <EstimateSummary id={id} /> : null} />}</LoadGate>
    </Page>
  );
}

/** The money at the end of the job card: the same sum the job card screen shows. */
function EstimateSummary({ id }: { id: string }) {
  const tr = english; // the paper is for the customer: always English
  const me = useMe().data;
  const job = useQuery({ queryKey: ["job", id], queryFn: () => api.job(id) });
  const est = useQuery({ queryKey: ["estimate", id], queryFn: () => steps.estimate(id), retry: false });
  const lines = job.data?.lines ?? [];
  if (!lines.length) return <Block title={tr("Estimate")}><span className="text-[15px]">{tr("Not made yet. It is added after check-in; print again then.")}</span></Block>;
  const regular = me?.garage.gstType === "regular";
  const t = billTotals(lines, est.data?.estimate?.discountPaise ?? 0, regular);
  const waiting = lines.filter((l) => approvalOf(l) === "pending").reduce((a, l) => a + (l.totalPaise ?? 0), 0);
  return (
    <Block title={tr("Estimate")}>
      <KV k={tr("Labour")} v={inr(t.labour)} /><KV k={tr("Parts")} v={inr(t.parts)} />
      {t.discount > 0 && <KV k={tr("Discount")} v={`−${inr(t.discount)}`} />}
      {regular && <><KV k="CGST" v={inr(t.cgst)} /><KV k="SGST" v={inr(t.sgst)} /></>}
      <div className="flex justify-between gap-3 border-t-2 border-ink pt-2 text-[20px] font-bold"><span>{tr("Total the customer agreed")}</span><span className="tabular-nums">{inr(t.total)}</span></div>
      {waiting > 0 && <KV k={tr("Not yet agreed (before tax)")} v={inr(waiting)} />}
    </Block>
  );
}

/** What else was taken down at check-in: address, second contact, the voice note and the photos. */
function More({ id }: { id: string }) {
  const tr = english; // the paper is for the customer: always English
  const sees = useSeesCustomers();
  const job = useQuery({ queryKey: ["job", id], queryFn: () => api.job(id) });
  const cid = job.data?.customer?.id;
  const cust = useQuery({ queryKey: ["customer", cid], queryFn: () => api.customer(cid!), enabled: !!cid && sees, retry: false });
  const photos = useQuery({ queryKey: ["job-photos-ci", id], queryFn: () => steps.photos(id, "checkin"), retry: false });
  const c = cust.data as J | undefined;
  const address = [c?.street, c?.city, c?.pincode].filter(Boolean).join(", ");
  const second = [c?.contactName, c?.contactPhone].filter(Boolean).join(" · ");
  const note = (job.data as J | undefined)?.notes;
  const shots: J[] = photos.data?.photos ?? [];
  return (
    <>
      {(address || second) && <Block title={tr("More about the customer")}>{address && <KV k={tr("Address")} v={address} />}{second && <KV k={tr("Second contact")} v={second} />}</Block>}
      {note && <Block title={tr("Note from the counter")}><span className="whitespace-pre-wrap text-[15px]">{note}</span></Block>}
      {shots.length > 0 && <Block title={tr("Photos at check-in")}><div className="flex flex-wrap gap-2">{shots.map((p) => <figure key={p.id} className="m-0 flex flex-col gap-0.5"><JobPhoto src={p.dataUrl} alt={p.label ?? p.slot ?? tr("Photo")} className="h-24 w-32 border border-ink object-cover" /><figcaption className="text-xs">{p.label ?? p.slot}</figcaption></figure>)}</div></Block>}
    </>
  );
}

function Card({ d, summary }: { d: J; summary?: React.ReactNode }) {
  const tr = english; // the paper is for the customer: always English
  const j = d.job; const ci = d.checkIn ?? {}; const v = j.vehicle ?? {}; const prices = d.estimatePaise !== undefined;
  const marks: J[] = ci.marks ?? []; const belong: string[] = ci.belongings ?? [];
  const phone = callablePhone(j.customer?.phone) ? j.customer?.phone ?? null : null;
  const cols = prices ? "grid-cols-[44px_minmax(0,1fr)_90px_120px_70px]" : "grid-cols-[44px_minmax(0,1fr)_90px_70px]";
  return (
    <article className="mx-auto flex w-full max-w-[1240px] flex-col gap-[22px] bg-white px-4 py-6 md:px-16 md:py-14 text-ink shadow-[0_2px_12px_rgba(23,20,15,.1)] print:gap-3 print:p-0 print:shadow-none">
      {/* a div, not <header>: the print CSS hides every header */}
      <div className="flex flex-wrap items-start justify-between gap-6 border-b-[3px] border-ink pb-[18px]">
        <div className="flex items-start gap-4">{d.garage?.logoDataUrl && <img src={d.garage.logoDataUrl} alt="" className="h-16 w-16 object-contain" />}<div className="flex flex-col gap-1"><span className="font-heading text-[34px] font-bold leading-[1.1] tracking-[-0.025em]">{d.garage?.name}</span><span className="text-[15px] text-ink-2">{[d.garage?.address, d.garage?.city].filter(Boolean).join(", ")}</span><span className="text-[15px] text-ink-2">{d.garage?.gstin ? <>{tr("GSTIN")} <span className="font-mono font-semibold">{d.garage.gstin}</span> · </> : ""}{tr("Phone")} {d.garage?.phone}</span></div></div>
        <div className="flex flex-col items-end gap-1.5"><span className="font-heading text-[30px] font-bold tracking-[.04em]">{tr("JOB CARD")}</span><span className="rounded-md border-2 border-ink px-3.5 py-0.5 font-mono text-[30px] font-semibold">J-{j.number}</span></div>
      </div>
      <div className="grid gap-3.5 md:grid-cols-3 print:grid-cols-3">
        <Block title={tr("Dates")}><KV k={tr("Date in")} v={stamp(j.createdAt)} /><KV k={tr("Promised")} v={stamp(j.promisedAt)} /><KV k={tr("Mechanic")} v={j.assignedTo?.name ?? "—"} /></Block>
        <Block title={tr("Customer")}><KV k={tr("Name")} v={j.customer?.name} />{phone && <KV k={tr("Phone")} v={phone} />}<KV k={tr("Customer type")} v={d.repeat ? tr("Walk-in, repeat") : tr("Walk-in, first visit")} />{prices && ci.advancePaise != null && <KV k={tr("Advance taken")} v={`${inr(ci.advancePaise)}${ci.advanceMode ? ` (${ci.advanceMode.toUpperCase()})` : ""}`} />}{!prices && ci.advancePaise === undefined && ci.id && <KV k={tr("Advance taken")} v="Yes" />}</Block>
        <Block title={tr("Vehicle")}><KV k="Car" v={[v.make, v.model].filter(Boolean).join(" ")} /><KV k={tr("Number")} v={formatPlate(v.plate)} /></Block>
      </div>
      <Block title={tr("Customer complaints (in their words)")}><span className="text-base">{[...(ci.complaintTags ?? []), ci.complaintText || j.complaint].filter(Boolean).join(". ")}</span></Block>
      <section className="rounded-md border-[1.5px] border-ink">
        <div className="bg-[#f2efe8] px-4 py-2.5"><span className="text-xs font-[650] uppercase tracking-[.08em] text-ink-2">{tr("Estimate and work")}</span></div>
        <div className="overflow-x-auto print:overflow-visible"><div className="min-w-[560px] print:min-w-0">
        <div className={`grid gap-3 px-4 py-2.5 text-xs font-[650] text-ink-2 ${cols}`}><span>#</span><span>{tr("Work")}</span><span>{tr("Qty")}</span>{prices && <span>{tr("Amount")}</span>}<span>{tr("Done")}</span></div>
        {d.lines.map((l: J) => <div key={l.n} className={`grid items-center gap-3 border-t border-[#f0ece4] px-4 py-3 text-[15px] ${cols}`}><span>{l.n}</span><span className="font-[650]">{l.name}</span><span>{l.qty}</span>{prices && <span className="tabular-nums">{inr(Math.round(l.qty * l.unitPaise))}</span>}<span><span className="inline-block size-[18px] border-[1.5px] border-ink" /></span></div>)}
        </div></div>
        {prices && <div className="flex justify-between border-t border-[#f0ece4] bg-paper px-4 py-3 text-[15px]"><span className="text-ink-2">{tr("Approved lines before GST and discount. Extra lines added during the job are listed here too.")}</span><span className="font-bold">{inr(d.estimatePaise)}</span></div>}
      </section>
      <div className="grid gap-3.5 md:grid-cols-[250px_1fr_1fr] print:grid-cols-[170px_1fr_1fr]">
        <Block title={tr("Marks on the body")}>
          <svg width="150" viewBox="0 0 200 400" className="block max-w-full self-center" role="img" aria-label={tr("Top view of the car with numbered damage marks")}>
            <g fill="#fff" stroke="#17140f" strokeWidth="2.5" strokeLinejoin="round"><rect x="38" y="82" width="14" height="52" rx="5" fill="#3b362f" /><rect x="148" y="82" width="14" height="52" rx="5" fill="#3b362f" /><rect x="38" y="272" width="14" height="52" rx="5" fill="#3b362f" /><rect x="148" y="272" width="14" height="52" rx="5" fill="#3b362f" /><path d="M60 34 Q100 16 140 34 L152 118 L152 300 L142 372 Q100 388 58 372 L48 300 L48 118 Z" /></g>
            <g fill="#f2efe8" stroke="#17140f" strokeWidth="2" strokeLinejoin="round"><path d="M66 124 Q100 112 134 124 L130 166 L70 166 Z" /><rect x="70" y="166" width="60" height="96" rx="6" fill="#fff" /><path d="M70 262 L130 262 L134 296 Q100 306 66 296 Z" /></g>
            {marks.map((m) => <g key={m.n}><circle cx={m.x * 2} cy={m.y * 4} r="11" fill="#b42318" stroke="#fff" strokeWidth="2" /><text x={m.x * 2} y={m.y * 4 + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">{m.n}</text></g>)}
          </svg>
        </Block>
        <Block title={tr("Marks list")}><ol className="m-0 flex list-decimal flex-col gap-2 pl-5 text-[15px] leading-[1.4]">{marks.map((m) => <li key={m.n}>{m.place}: {m.note}</li>)}{marks.length === 0 && <li className="list-none">{tr("No marks noted.")}</li>}</ol><span className="text-[13px] text-ink-2">{tr("Photos: {a} taken and saved with the job.", { a: d.photosTaken })}</span></Block>
        <Block title={tr("Things left in the car")}><div className="flex flex-col gap-[9px]">{belong.map((b) => <div key={b} className="flex items-center gap-2.5 text-[15px]"><span className="grid size-4 flex-none place-items-center border-[1.5px] border-ink"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden><path d="M5 12l5 5 9-10" /></svg></span>{b}</div>)}{belong.length === 0 && <div className="text-[15px]">{tr("Nothing noted.")}</div>}</div></Block>
      </div>
      <More id={j.id} />
      {summary}
      <Block title={tr("Terms")}><ol className="m-0 flex list-decimal flex-col gap-0.5 pl-5 text-[13px] leading-[1.55] text-ink-2">{TERMS.map((t) => <li key={t}>{t}</li>)}</ol></Block>
      <div className="grid gap-14 pt-2 md:grid-cols-2 print:grid-cols-2">
        <Sign who={tr("Customer signature")} line={tr("{a} · I agree with the marks, photos and items listed above.", { a: ci.signedByName ?? j.customer?.name })} drawn={d.signature} />
        <Sign who={tr("Service advisor signature")} line={d.garage?.name} />
      </div>
      <footer className="flex justify-between text-xs text-ink-2"><span>{tr("Printed {a} from KEPLIX", { a: stamp(d.printedAt) })}</span></footer>
    </article>
  );
}
const Block = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="flex flex-col gap-2 rounded-md border-[1.5px] border-ink px-4 py-3.5"><span className="text-xs font-[650] uppercase tracking-[.08em] text-ink-2">{title}</span>{children}</section>;
const KV = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex justify-between gap-3 text-[15px]"><span className="text-ink-2">{k}</span><span className="text-right font-[650]">{v}</span></div>;
function Sign({ who, line, drawn }: { who: string; line?: string; drawn?: [number, number][][] | null }) {
  return <div className="flex flex-col gap-2"><div className="h-[70px] border-b border-ink">{drawn && drawn.length > 0 && <svg viewBox="0 0 300 120" className="h-full"><path d={drawn.map((s) => s.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ")).join(" ")} fill="none" stroke="#17140f" strokeWidth="2" /></svg>}</div><span className="text-sm font-[650]">{who}</span><span className="text-[13px] text-ink-2">{line}</span></div>;
}
