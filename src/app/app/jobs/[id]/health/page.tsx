"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ErrorNote } from "@/components/ui";
import { Btn, FIELD_INPUT, HINT, FIELD_LABEL, NoAccess, Page, Section, carName } from "@/components/work";
import { Ico, ICON, LoadGate, PhotoPick, StepHeader } from "@/components/steps";
import { steps, type J } from "@/lib/steps";

const RES = [["ok", "OK", "#d8f3e1", "#135c32", "#15803d"], ["soon", "Soon", "#fdf0c8", "#7a4b05", "#d97706"], ["urgent", "Urgent", "#fde0dc", "#9b1c1c", "#b42318"]] as const;

export default function HealthRun({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const q = useQuery({ queryKey: ["health", id], queryFn: () => steps.health(id) });
  return <Page><LoadGate q={q}>{(d) => (d.can.run ? <Run id={id} d={d} /> : <NoAccess need="Do health checks" phone="The health check is done by mechanics and the counter. Roles are set by the owner in Staff and roles." />)}</LoadGate></Page>;
}

function Run({ id, d }: { id: string; d: J }) {
  const qc = useQueryClient(); const router = useRouter();
  const [tpl, setTpl] = useState("");
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["health", id] }); void qc.invalidateQueries({ queryKey: ["job-steps", id] }); };
  const start = useMutation({ mutationFn: () => steps.startHealth(id, tpl || undefined), onSuccess: refresh });
  const patch = useMutation({ mutationFn: (items: J[]) => steps.healthItems(id, items), onSuccess: refresh });
  const finish = useMutation({ mutationFn: () => steps.finishHealth(id), onSuccess: () => { refresh(); router.push(`/app/jobs/${id}/health/report`); } });
  const photo = useMutation({ mutationFn: (v: { key: string; label: string; dataUrl: string }) => steps.addPhoto(id, { area: "health", slot: v.key, label: v.label, dataUrl: v.dataUrl }), onSuccess: refresh });
  const hc = d.check; const s = d.summary;
  if (!hc) {
    return (
      <>
        <StepHeader job={d.job} title={`Health check: ${carName(d.job.vehicle)}`} active="health" sub="Pick a checklist, then mark every item OK, Soon or Urgent." />
        <Section id="hc-start" title="Start a health check">
          <label className="flex max-w-md flex-col gap-1.5"><span className={FIELD_LABEL}>Checklist</span>
            <select className={FIELD_INPUT} value={tpl} onChange={(e) => setTpl(e.target.value)}><option value="">Default for this vehicle</option>{d.templates.map((t: J) => <option key={t.id} value={t.id}>{t.name} ({t.itemCount} items)</option>)}</select></label>
          <Btn className="max-w-xs" onClick={() => start.mutate()} disabled={start.isPending}>Start health check</Btn>
          <ErrorNote error={start.error} />
        </Section>
      </>
    );
  }
  const items: J[] = hc.items;
  const sections = [...new Set(items.map((i) => i.section))];
  const pct = s.total ? Math.round((s.checked * 100) / s.total) : 0;
  const photoFor = (key: string) => (d.photos as J[]).find((p) => p.slot === key);
  const money = d.can.money;
  return (
    <>
      <StepHeader job={d.job} title={`Health check: ${carName(d.job.vehicle)}`} active="health"
        sub="Mark every item OK, Soon or Urgent. Add a photo and a note for anything that is not OK."
        actions={<><Btn onClick={() => finish.mutate()} disabled={finish.isPending || s.checked < s.total}>Finish and see report</Btn>{hc.status === "done" && <Link href={`/app/jobs/${id}/health/report`} className="text-sm font-semibold underline">Open report</Link>}</>} />
      <ErrorNote error={patch.error ?? finish.error ?? photo.error} />
      <div className="text-[15px] text-ink-2">{d.job.vehicle?.plate} · {hc.templateName} · Done by {hc.doneByName ?? "the mechanic"}</div>
      <div className="flex flex-col gap-1.5"><div className="flex justify-between text-[15px] font-semibold"><span>{s.checked} of {s.total} items checked</span><span>{pct}%</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-[#e6e1d7]"><div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} /></div></div>
      <div className="flex flex-wrap items-start gap-6">
        <nav aria-label="Sections" className="sticky top-4 flex min-w-[180px] flex-col gap-1">
          {sections.map((n) => { const its = items.filter((i) => i.section === n && i.kind === "status"); const done = its.filter((i) => i.result).length; return (
            <a key={n} href={`#sec-${n}`} className="flex justify-between rounded-lg px-3 py-2 text-[15px] no-underline" style={{ color: done === its.length ? "#135c32" : "#3b362f", fontWeight: done === its.length ? 500 : 650 }}>{n}<span>{done === 0 ? "Not started" : done === its.length ? `${done} of ${its.length} done` : `${done} of ${its.length}`}</span></a>
          ); })}
        </nav>
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          {sections.map((n) => (
            <section key={n} id={`sec-${n}`} aria-labelledby={`h-${n}`} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
              <h2 id={`h-${n}`} className="m-0 font-sans text-[17px] font-[650] tracking-normal">{n}</h2>
              {items.filter((i) => i.section === n && i.kind === "tread").length > 0 && (
                <div className="grid gap-3.5 md:grid-cols-2">{items.filter((i) => i.section === n && i.kind === "tread").map((i) => (
                  <label key={i.key} className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{i.label}</span>
                    <input className={FIELD_INPUT} inputMode="decimal" placeholder="0.0" defaultValue={i.tread ?? ""} onBlur={(e) => { const v = e.target.value === "" ? null : Number(e.target.value); if (v !== (i.tread ?? null) && (v === null || !Number.isNaN(v))) patch.mutate([{ key: i.key, tread: v }]); }} />
                    <span className={HINT}>{i.tread != null && i.tread < 3 ? "Below 3 mm: tell the customer." : "New tyre is about 8 mm."}</span></label>
                ))}</div>
              )}
              {items.filter((i) => i.section === n && i.kind === "status").map((i) => (
                <div key={i.key} className="flex flex-col gap-2.5 border-t border-[#f0ece4] pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[15px] font-semibold">{i.label}</span>
                    <div role="group" aria-label={`${i.label} result`} className="flex gap-1.5">
                      {RES.map(([k, label, bg, fg, bd]) => <button key={k} type="button" aria-pressed={i.result === k} onClick={() => patch.mutate([{ key: i.key, result: k }])} className="min-h-11 min-w-[72px] rounded-[10px] border-2 px-3 text-sm font-semibold" style={i.result === k ? { background: bg, color: fg, borderColor: bd } : { background: "#fff", color: "#17140f", borderColor: "#d4cec2" }}>{label}</button>)}
                    </div>
                  </div>
                  {(i.result === "soon" || i.result === "urgent") && (
                    <div className="flex flex-wrap items-end gap-3">
                      {photoFor(i.key) && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photoFor(i.key).dataUrl} alt={i.label} className="h-16 w-20 rounded-lg border border-line object-cover" />
                      )}
                      <PhotoPick label={`Add photo: ${i.label}`} onData={(dataUrl) => photo.mutate({ key: i.key, label: i.label, dataUrl })} className="flex min-h-11 items-center gap-2 rounded-[10px] border border-line-strong bg-white px-3 text-sm font-semibold"><Ico d={ICON.camera} />Add photo</PhotoPick>
                      <label className="flex min-w-[200px] flex-1 flex-col gap-1"><span className={FIELD_LABEL}>Note</span><input className={FIELD_INPUT} placeholder="What did you see?" defaultValue={i.note} onBlur={(e) => { if (e.target.value !== i.note) patch.mutate([{ key: i.key, note: e.target.value }]); }} /></label>
                      {money && <label className="flex w-28 flex-col gap-1"><span className={FIELD_LABEL}>Price (₹)</span><input className={FIELD_INPUT} inputMode="decimal" defaultValue={i.pricePaise != null ? i.pricePaise / 100 : ""} onBlur={(e) => { const v = e.target.value === "" ? null : Math.round(Number(e.target.value) * 100); if (v === null || !Number.isNaN(v)) patch.mutate([{ key: i.key, pricePaise: v }]); }} /></label>}
                    </div>
                  )}
                </div>
              ))}
            </section>
          ))}
          <p className={HINT}>Owner, Manager and the mechanic on the job can do the check. No amounts or phone numbers appear for the mechanic. Accountants do not use it.</p>
        </div>
      </div>
    </>
  );
}
