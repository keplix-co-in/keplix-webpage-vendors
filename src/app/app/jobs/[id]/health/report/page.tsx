"use client";
import { use } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorNote } from "@/components/ui";
import { Btn, Chip, HINT, NoAccess, Page, Plate, Section, btnClass, carName, ALink } from "@/components/work";
import { Ico, ICON, LoadGate, StepHeader } from "@/components/steps";
import { appOrigin, inr, steps, waLink, type J } from "@/lib/steps";

export default function HealthReport({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const q = useQuery({ queryKey: ["health", id], queryFn: () => steps.health(id) });
  return <Page><LoadGate q={q}>{(d) => (d.can.run ? <Report id={id} d={d} /> : <NoAccess need="Open health reports" />)}</LoadGate></Page>;
}

function Report({ id, d }: { id: string; d: J }) {
  const qc = useQueryClient();
  const hc = d.check; const s = d.summary;
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["health", id] }); void qc.invalidateQueries({ queryKey: ["job-steps", id] }); void qc.invalidateQueries({ queryKey: ["estimate", id] }); };
  const add = useMutation({ mutationFn: (v: { key: string; add: boolean }) => steps.healthToEstimate(id, v.key, v.add), onSuccess: refresh });
  const price = useMutation({ mutationFn: (v: { key: string; pricePaise: number | null }) => steps.healthItems(id, [v]), onSuccess: refresh });
  const share = useMutation({ mutationFn: () => steps.shareHealth(id), onSuccess: refresh });
  if (!hc) return <><StepHeader job={d.job} title={`Health report: ${carName(d.job.vehicle)}`} active="health" /><Section id="r0" title="No health check yet"><ALink href={`/app/jobs/${id}/health`}>Start the health check</ALink></Section></>;
  const items: J[] = hc.items.filter((i: J) => i.kind === "status" && (i.result === "urgent" || i.result === "soon")).sort((a: J, b: J) => (a.result === "urgent" ? -1 : 1) - (b.result === "urgent" ? -1 : 1));
  const manage = d.can.manage; const money = d.can.money;
  const added = new Set<string>(hc.added);
  const total = items.filter((i) => added.has(i.key)).reduce((n, i) => n + (i.pricePaise ?? 0), 0);
  const link = `${appOrigin()}/h/${hc.shareToken}`;
  const msg = `Health report for your ${carName(d.job.vehicle)} (${d.job.vehicle?.plate}): ${s.urgent} urgent, ${s.soon} to watch. ${link}`;
  const ring = s.score >= 85 ? "#15803d" : s.score >= 60 ? "#d97706" : "#b42318";
  return (
    <>
      <StepHeader job={d.job} title={`Health report: ${carName(d.job.vehicle)}`} active="health" sub={`Finished check for job J-${d.job.number}. Turn the urgent items into estimate lines and share the report with the customer.`} />
      <ErrorNote error={add.error ?? share.error ?? price.error} />
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <section aria-label="Score" className="flex flex-wrap items-center gap-6 rounded-2xl border border-line bg-white p-5">
            <div role="img" aria-label={`Score ${s.score} out of 100`} className="grid size-[120px] flex-none place-items-center rounded-full" style={{ background: `conic-gradient(${ring} 0 ${s.score}%, #e6e1d7 ${s.score}% 100%)` }}><div className="flex size-[92px] flex-col items-center justify-center rounded-full bg-white"><span className="font-heading text-[34px] font-bold leading-none">{s.score}</span><span className="text-xs text-ink-2">out of 100</span></div></div>
            <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2">
              <span className="flex flex-wrap items-center gap-2.5"><Plate plate={d.job.vehicle?.plate} size="xl" /><span className="text-[15px] font-semibold">{carName(d.job.vehicle)}</span></span>
              <span className="text-[17px] font-[650]">{s.label}, with {s.urgent} urgent and {s.soon} to watch</span>
              <div className="flex flex-wrap gap-2"><Chip tone="bad">{s.urgent} urgent</Chip><Chip tone="estimate">{s.soon} soon</Chip><Chip tone="done">{s.ok} OK</Chip></div>
              <span className="text-sm text-ink-2">Checked by {hc.doneBy ?? hc.doneByName ?? "the mechanic"}{hc.doneAt ? ` on ${new Date(hc.doneAt).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}` : ""} · {s.checked} of {s.total} items · {hc.templateName}</span>
            </div>
          </section>
          <Section id="r-items" title="Urgent and soon">
            <div className="flex flex-col">
              {items.map((i) => (
                <div key={i.key} className="flex flex-wrap items-center gap-3 border-t border-[#f0ece4] py-3 first:border-t-0">
                  <span className="size-3 flex-none rounded-full" style={{ background: i.result === "urgent" ? "#b42318" : "#d97706" }} />
                  <div className="flex min-w-[240px] flex-1 flex-col gap-0.5"><span className="text-[15px] font-semibold">{i.label}</span><span className="text-[13px] text-ink-2">{i.note || i.section}</span></div>
                  <Chip tone={i.result === "urgent" ? "bad" : "estimate"}>{i.result === "urgent" ? "Urgent" : "Soon"}</Chip>
                  {money && (manage
                    ? <input aria-label={`Price for ${i.label} in rupees`} inputMode="decimal" placeholder="₹" className="h-9 w-24 rounded-[10px] border border-line-strong px-2 text-right text-[15px] font-semibold tabular-nums" defaultValue={i.pricePaise != null ? i.pricePaise / 100 : ""} onBlur={(e) => { const v = e.target.value === "" ? null : Math.round(Number(e.target.value) * 100); if (v !== (i.pricePaise ?? null) && (v === null || !Number.isNaN(v))) price.mutate({ key: i.key, pricePaise: v }); }} />
                    : <span className="w-20 text-right font-semibold tabular-nums">{i.pricePaise ? inr(i.pricePaise) : "—"}</span>)}
                  {manage && <button type="button" disabled={add.isPending} onClick={() => add.mutate({ key: i.key, add: !added.has(i.key) })} className="min-h-11 rounded-xl border px-3.5 text-sm font-semibold" style={added.has(i.key) ? { background: "#d8f3e1", color: "#135c32", borderColor: "#15803d" } : { background: "#fff", borderColor: "#d4cec2" }}>{added.has(i.key) ? "Added" : "Add to estimate"}</button>}
                </div>
              ))}
              {items.length === 0 && <div className="text-sm text-ink-2">Everything is OK. Nothing to fix.</div>}
            </div>
            {money && <p className={HINT}>Estimates are parts at sell price plus labour. Type the price on each line; it is saved when you leave the box.</p>}
          </Section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          {manage ? (
            <>
              <Section id="r-est" title="Add to estimate">
                <div className="flex items-baseline justify-between"><span className="text-sm text-ink-2">{added.size} items picked</span><span className="font-heading text-[28px] font-bold tabular-nums">{inr(total)}</span></div>
                <span className={HINT}>GST is added in the estimate editor.</span>
                <ALink href={`/app/jobs/${id}/estimate`}>Open estimate</ALink>
              </Section>
              <Section id="r-share" title="Share with customer">
                <div className="flex items-center gap-2.5 rounded-xl border border-line-soft bg-paper p-3 text-sm"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="flex-none"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg><span className="break-all font-mono">{hc.shareToken ? link : ""}</span></div>
                <span className="text-sm text-ink-2">{hc.sharedAt ? `Sent on ${new Date(hc.sharedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}.${hc.openedAt ? " Opened." : ""}` : "Not shared yet. The link shows the report without any prices."}</span>
                <div className="flex flex-wrap gap-2">
                  <a className={btnClass("primary")} target="_blank" rel="noreferrer" href={waLink(d.job.customer?.phone, msg)} onClick={() => share.mutate()}><Ico d={ICON.send} />{hc.sharedAt ? "Sent again" : "Send on WhatsApp"}</a>
                  <button type="button" className={btnClass("secondary")} onClick={() => { void navigator.clipboard.writeText(link); share.mutate(); }}>Copy link</button>
                </div>
                <Link href={`/app/jobs/${id}/health/review`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-[18px] text-[15px] font-semibold text-ink no-underline"><Ico d="M5 12h14M13 6l6 6-6 6" />See what the customer sees</Link>
              </Section>
            </>
          ) : <Section id="r-m" title="Prices and sharing are with the service advisor"><span className="text-sm text-ink-2">You can see what to fix. The counter will make the estimate and send the report.</span></Section>}
        </aside>
      </div>
      <p className={HINT}>Owner and Manager see amounts, build the estimate and share the link. Mechanics see the findings only, with no ₹ amounts. Accountants do not use this page.</p>
    </>
  );
}
