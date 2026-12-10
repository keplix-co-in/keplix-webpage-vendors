"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Btn, NoAccess, Page } from "@/components/work";
import { LoadGate } from "@/components/steps";
import { useCan } from "@/hooks/useMe";
import { inr, steps, type J } from "@/lib/steps";
import { formatPlate } from "@/lib/plate";

const stamp = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }) : "—");
const TERMS = [
  "The estimate is a guess until the customer approves it. Extra work is done only after the customer says yes (call, WhatsApp link or signature).",
  "Old parts are kept for the customer unless they say otherwise at delivery.",
  "Cars not collected within 7 days of the ready message may be charged parking (the garage sets this).",
  "The garage is not responsible for valuables left in the car. Items listed above were noted at check-in.",
];

/** Board "JobCardPrint": the paper job card. Prices can be hidden for the copy that goes to the workshop floor. */
export default function PrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const can = useCan();
  const [prices, setPrices] = useState(true);
  const money = can(["jobs.prices", "bills.view"]);
  const q = useQuery({ queryKey: ["print", id, prices && money], queryFn: () => steps.print(id, prices && money) });
  if (!can(["jobs.view_all", "jobs.view_own", "bills.view"])) return <Page><NoAccess need="Print job cards" /></Page>;
  return (
    <Page>
      <style>{"@media print{aside,header,nav,.no-print{display:none!important}main{padding:0!important}body{background:#fff!important}}"}</style>
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href={`/app/jobs/${id}`} className="text-sm font-semibold">Back to the job</Link>
        <div className="flex items-center gap-3">
          {money && <label className="flex items-center gap-2 text-[15px]"><input type="checkbox" className="size-5" checked={prices} onChange={(e) => setPrices(e.target.checked)} />Show prices</label>}
          <Btn onClick={() => window.print()}>Print</Btn>
        </div>
      </div>
      <LoadGate q={q}>{(d) => <Card d={d} />}</LoadGate>
    </Page>
  );
}

function Card({ d }: { d: J }) {
  const j = d.job; const ci = d.checkIn ?? {}; const v = j.vehicle ?? {}; const prices = d.estimatePaise !== undefined;
  const marks: J[] = ci.marks ?? []; const belong: string[] = ci.belongings ?? [];
  const phone = j.customer?.phone && !/x/i.test(j.customer.phone) ? j.customer.phone : null;
  return (
    <article className="mx-auto flex w-full max-w-[820px] flex-col gap-4 border border-line bg-white p-8 text-[14px] shadow-[0_2px_12px_rgba(23,20,15,.1)]">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-ink pb-3">
        <div className="flex flex-col"><span className="text-xl font-bold">{d.garage?.name}</span><span className="text-ink-2">{d.garage?.city}</span><span className="text-ink-2">{d.garage?.gstin ? `GSTIN ${d.garage.gstin} · ` : ""}Phone {d.garage?.phone}</span></div>
        <div className="flex flex-col items-end"><span className="text-xs font-bold tracking-[.1em] text-ink-2">JOB CARD</span><span className="font-mono text-2xl font-bold">J-{j.number}</span></div>
      </header>
      <div className="grid gap-4 md:grid-cols-3">
        <Block title="Dates"><KV k="Date in" v={stamp(j.createdAt)} /><KV k="Promised" v={stamp(j.promisedAt)} /><KV k="Mechanic" v={j.assignedTo?.name ?? "—"} /></Block>
        <Block title="Customer"><KV k="Name" v={j.customer?.name} />{phone && <KV k="Phone" v={phone} />}<KV k="Customer type" v={d.repeat ? "Repeat" : "First visit"} />{prices && ci.advancePaise != null && <KV k="Advance taken" v={`${inr(ci.advancePaise)}${ci.advanceMode ? ` (${ci.advanceMode.toUpperCase()})` : ""}`} />}{!prices && ci.advancePaise === undefined && ci.id && <KV k="Advance taken" v="Yes" />}</Block>
        <Block title="Vehicle"><KV k="Car" v={[v.make, v.model].filter(Boolean).join(" ")} /><KV k="Number" v={formatPlate(v.plate)} /><KV k="Odometer" v={ci.odometerKm ?? j.odometerKm ? `${(ci.odometerKm ?? j.odometerKm).toLocaleString("en-IN")} km` : "—"} />{ci.batteryPct != null && <KV k="Battery charge" v={`${ci.batteryPct}%`} />}{ci.fuelGauge != null && <KV k="Fuel" v={["Empty", "1/4", "1/2", "3/4", "Full"][ci.fuelGauge]} />}</Block>
      </div>
      <Block title="Customer complaints (in their words)"><p className="m-0">{[...(ci.complaintTags ?? []), ci.complaintText || j.complaint].filter(Boolean).join(". ")}</p></Block>
      <Block title="Work to be done">
        <table className="w-full border-collapse text-left"><thead><tr className="text-xs uppercase text-ink-2"><th className="py-1 pr-2">#</th><th className="py-1">Work</th><th className="py-1">Qty</th>{prices && <th className="py-1 text-right">Amount</th>}<th className="py-1 text-right">Done</th></tr></thead>
          <tbody>{d.lines.map((l: J) => <tr key={l.n} className="border-t border-line"><td className="py-1.5 pr-2">{l.n}</td><td className="py-1.5 font-semibold">{l.name}</td><td className="py-1.5">{l.qty}</td>{prices && <td className="py-1.5 text-right tabular-nums">{inr(Math.round(l.qty * l.unitPaise))}</td>}<td className="py-1.5 text-right"><span className="inline-block size-4 rounded border-2 border-ink align-middle" /></td></tr>)}</tbody></table>
        {prices && <div className="flex justify-between border-t-2 border-ink pt-2 font-bold"><span>Estimate before GST{d.lines.some((l: J) => !l.approved) ? " (not yet approved by the customer)" : ""}</span><span>{inr(d.estimatePaise)}</span></div>}
      </Block>
      <div className="grid gap-4 md:grid-cols-2">
        <Block title="Marks on the body"><ol className="m-0 list-decimal pl-5">{marks.map((m) => <li key={m.n}>{m.place}: {m.note}</li>)}{marks.length === 0 && <li className="list-none">No marks noted.</li>}</ol><span className="text-ink-2">Photos: {d.photosTaken} taken and saved with the job.</span></Block>
        <Block title="Things left in the car"><ul className="m-0 flex list-none flex-col gap-1 p-0">{belong.map((b) => <li key={b}>[x] {b}</li>)}{belong.length === 0 && <li>Nothing noted.</li>}</ul></Block>
      </div>
      <Block title="Terms"><ol className="m-0 list-decimal pl-5">{TERMS.map((t) => <li key={t}>{t}</li>)}</ol></Block>
      <div className="grid gap-6 pt-6 md:grid-cols-2">
        <Sign who="Customer signature" line={`${ci.signedByName ?? j.customer?.name} · I agree with the marks, photos and items listed above.`} drawn={d.signature} />
        <Sign who="Service advisor signature" line={d.garage?.name} />
      </div>
      <footer className="flex justify-between border-t border-line pt-2 text-xs text-ink-2"><span>Printed {stamp(d.printedAt)} from Garage OS</span><span>Page 1 of 1</span></footer>
    </article>
  );
}
const Block = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="flex flex-col gap-1.5"><span className="text-xs font-bold uppercase tracking-[.08em] text-ink-2">{title}</span>{children}</section>;
const KV = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex justify-between gap-3"><span className="text-ink-2">{k}</span><span className="font-semibold">{v}</span></div>;
function Sign({ who, line, drawn }: { who: string; line?: string; drawn?: [number, number][][] | null }) {
  return <div className="flex flex-col gap-1"><div className="h-16 border-b border-ink">{drawn && drawn.length > 0 && <svg viewBox="0 0 300 120" className="h-full"><path d={drawn.map((s) => s.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ")).join(" ")} fill="none" stroke="#17140f" strokeWidth="2" /></svg>}</div><span className="text-xs font-bold">{who}</span><span className="text-xs text-ink-2">{line}</span></div>;
}
