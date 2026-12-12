"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, type ClaimDoc } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Plate, NoAccess, Page, TitleBlock, btnClass } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { DOCS, stepTone, timeText } from "@/lib/claims";

export default function Insurance() {
  const can = useCan(); const { data: me } = useMe();
  const allowed = can("bills.create");
  const q = useQuery({ queryKey: ["claims"], queryFn: () => api.claims(), enabled: allowed });
  const [sel, setSel] = useState("");
  if (!allowed) return <Page><NoAccess need="Insurance claims" role={me?.role.name} person={me?.user.name} /></Page>;
  const claims = q.data?.claims ?? []; const ins = new Map((q.data?.insurers ?? []).map((i) => [i.id, i.name]));
  const c: ClaimDoc | undefined = claims.find((x) => x.id === sel) ?? claims[0];
  return (
    <Page>
      <TitleBlock title="Insurance claims" subtitle="Follow each claim from surveyor visit to payment. Know who pays what."><ALink href="/app/insurance/insurers">Insurers</ALink><Link href="/app/insurance/new" className={btnClass("primary")}>New claim</Link></TitleBlock>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {!q.isLoading && claims.length === 0 && <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white px-6 py-12 text-center"><span className="text-base font-semibold">No insurance claims yet.</span><span className="text-sm text-ink-2">Add an insurer, then start a claim from a job card.</span></section>}
      <div className="flex flex-wrap items-start gap-6">
        <ul className="m-0 flex min-w-[300px] flex-[1_1_380px] list-none flex-col gap-3 p-0">
          {claims.map((x) => { const t = stepTone(x); return (
            <li key={x.id}><button type="button" onClick={() => setSel(x.id)} className={`flex w-full flex-col gap-2 rounded-2xl border-2 bg-white p-4 text-left ${c?.id === x.id ? "border-accent" : "border-line"}`}>
              <div className="flex items-center justify-between gap-2"><Plate plate={x.plate} size="sm" /><span className="rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: t[0], color: t[1] }}>{t[2]}</span></div>
              <b className="text-[15px]">{x.vehicle} · {x.no}</b><span className="text-sm text-ink-2">{x.customerName} · {ins.get(x.insurerId) ?? "Insurer"}</span>
              <div className="grid grid-cols-2 gap-2 text-sm"><span><span className="text-ink-2">Insurer pays</span><br /><b>{x.insurerPaysPaise ? formatPaise(x.insurerPaysPaise) : "to be decided"}</b></span><span><span className="text-ink-2">Customer pays</span><br /><b>{x.customerPaysPaise ? formatPaise(x.customerPaysPaise) : "—"}</b></span></div>
            </button></li>); })}
        </ul>
        {c && (
          <section aria-label="Claim" className="flex min-w-[300px] flex-[1.4_1_460px] flex-col gap-4 rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-col gap-1"><b className="text-lg">{c.vehicle} · {c.no}</b><div className="flex flex-wrap items-center gap-2"><Plate plate={c.plate} /><span className="text-sm text-ink-2">{c.customerName}{c.phone ? ` · ${c.phone}` : ""}{c.jobNumber ? ` · J-${c.jobNumber}` : ""}</span></div></div>
            <dl className="m-0 grid grid-cols-2 gap-2 text-sm"><div><dt className="text-ink-2">Insurer</dt><dd className="m-0 font-semibold">{ins.get(c.insurerId)}</dd></div><div><dt className="text-ink-2">Claim number</dt><dd className="m-0 font-semibold">{c.claimNo ?? "Not given yet"}</dd></div><div><dt className="text-ink-2">Surveyor</dt><dd className="m-0 font-semibold">{c.surveyorName ?? "—"}</dd></div><div><dt className="text-ink-2">Survey visit</dt><dd className="m-0 font-semibold">{c.surveyAt ? timeText(c.surveyAt) : "Not booked"}</dd></div></dl>
            <div className="flex flex-col gap-1 rounded-xl bg-[#f2efe8] p-3.5"><b>Who pays what · bill {formatPaise(c.estimatePaise)}</b><span className="text-sm">{formatPaise(c.insurerPaysPaise)} insurer share · {formatPaise(c.customerPaysPaise)} customer share</span></div>
            <div className="flex flex-col gap-1.5"><b>Documents</b>{DOCS.map((d) => <div key={d} className="flex items-center gap-2 text-sm"><span className="grid size-5 place-items-center rounded-full text-xs font-bold" style={{ background: c.docs[d] ? "#d8f3e1" : "#fdf0c8", color: c.docs[d] ? "#135c32" : "#7a4b05" }}>{c.docs[d] ? "✓" : "…"}</span>{d}</div>)}</div>
            <div className="flex flex-col gap-1.5"><b>Timeline</b>{c.events.map((e, i) => <div key={i} className="text-sm"><b>{e.text}</b> <span className="text-ink-2">{timeText(e.at)}</span></div>)}</div>
            <div className="flex flex-wrap gap-2.5"><Link href={`/app/insurance/${c.id}`} className={btnClass("primary")}>Open claim {c.no}</Link>{c.jobId && <ALink href={`/app/jobs/${c.jobId}`}>Open job card</ALink>}</div>
          </section>
        )}
      </div>
    </Page>
  );
}
