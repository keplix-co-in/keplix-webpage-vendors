"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ErrorNote } from "@/components/ui";
import { Btn, FIELD_INPUT, HINT, FIELD_LABEL, NoAccess, Page, Plate, Section, carName, jobNo } from "@/components/work";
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
  const [openSet, setOpenSet] = useState<Set<string> | null>(null);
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
  const sectionStats = (n: string) => { const its = items.filter((i) => i.section === n && i.kind === "status"); const fl = its.filter((i) => i.result === "soon" || i.result === "urgent"); return { total: its.length, done: its.filter((i) => i.result).length, flagged: fl.length, urgent: fl.some((i) => i.result === "urgent") }; };
  // Board: the first two unfinished sections are open, the rest sit in "Other sections" until opened.
  const open = openSet ?? new Set(sections.filter((n) => { const st = sectionStats(n); return st.done < st.total; }).slice(0, 2).concat(sections.slice(0, 1)).slice(0, 2));
  const pct = s.total ? Math.round((s.checked * 100) / s.total) : 0;
  const photoFor = (key: string) => (d.photos as J[]).find((p) => p.slot === key);
  return (
    <>
      <StepHeader job={d.job} title={`Health check: ${d.job.vehicle?.model ?? carName(d.job.vehicle)}`} active="health" noPlate
        sub="Mark every item OK, Soon or Urgent. Add a photo and a note for anything that is not OK."
        actions={<><Btn onClick={() => finish.mutate()} disabled={finish.isPending || s.checked < s.total}>Finish and see report</Btn>{hc.status === "done" && <Link href={`/app/jobs/${id}/health/report`} className="text-sm font-semibold underline">Open report</Link>}</>} />
      <ErrorNote error={patch.error ?? finish.error ?? photo.error} />
      <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-line bg-white p-5">
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex flex-wrap items-center gap-2.5"><Plate plate={d.job.vehicle?.plate} /><span className="text-[15px]">{[d.job.vehicle?.make, d.job.vehicle?.model, d.job.vehicle?.year, d.job.vehicle?.fuel].filter(Boolean).join(" ") || "Car"}</span></span>
          <span className="text-sm text-ink-2">Job {jobNo(d.job.number)} · {hc.templateName} · Done by {hc.doneByName ?? "the mechanic"}</span>
        </div>
        <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5"><div className="flex justify-between text-sm"><span>{s.checked} of {s.total} items checked</span><span className="text-ink-2">{pct}%</span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[#e6e1d7]"><div className="h-2.5 bg-[#15803d]" style={{ width: `${pct}%` }} /></div></div>
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <nav aria-label="Sections" className="sticky top-4 flex min-w-0 flex-[0_1_230px] flex-col gap-1 rounded-2xl border border-line bg-white p-5">
          {sections.map((n) => { const st = sectionStats(n); const full = st.done === st.total; const on = open.has(n); return (
            <a key={n} href={`#sec-${n}`} onClick={() => setOpenSet(new Set([...open, n]))} className="flex min-h-11 items-center justify-between gap-2 rounded-[10px] px-3 text-[15px] no-underline" style={{ background: on ? "#fff0e6" : "transparent", fontWeight: on ? 650 : 500 }}><span>{n}</span><span className="text-[13px]" style={{ color: full ? "#135c32" : "#3b362f" }}>{st.done} of {st.total}</span></a>
          ); })}
        </nav>
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          {sections.filter((n) => open.has(n)).map((n) => (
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
                <div key={i.key} className="flex flex-col gap-2.5 border-t border-[#f0ece4] py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="min-w-[200px] flex-[1_1_200px] text-[15px]">{i.label}</span>
                    <div role="group" aria-label={`${i.label} result`} className="flex gap-1.5">
                      {RES.map(([k, label, bg, fg, bd]) => <button key={k} type="button" aria-pressed={i.result === k} onClick={() => patch.mutate([{ key: i.key, result: k }])} className="min-h-11 min-w-[72px] rounded-xl border px-3 text-sm font-[650]" style={i.result === k ? { background: bg, color: fg, borderColor: bd } : { background: "#fff", color: "#17140f", borderColor: "#d4cec2" }}>{label}</button>)}
                    </div>
                  </div>
                  {(i.result === "soon" || i.result === "urgent") && (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="flex h-[72px] w-24 items-end overflow-hidden rounded-[10px] bg-[#4a443b] p-1.5 text-xs text-white" style={photoFor(i.key) ? { backgroundImage: `url(${photoFor(i.key).dataUrl})`, backgroundSize: "cover" } : undefined}>{photoFor(i.key) ? "" : "Photo"}</div>
                      <PhotoPick label={`Add photo: ${i.label}`} onData={(dataUrl) => photo.mutate({ key: i.key, label: i.label, dataUrl })} className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-dashed border-[#b3ab9e] bg-white px-3.5 text-sm font-semibold"><Ico d={ICON.camera} />Add photo</PhotoPick>
                      <label className="flex min-w-[200px] flex-[1_1_220px] flex-col gap-1"><span className={FIELD_LABEL}>Note</span><input className={FIELD_INPUT} placeholder="What did you see?" defaultValue={i.note} onBlur={(e) => { if (e.target.value !== i.note) patch.mutate([{ key: i.key, note: e.target.value }]); }} /></label>
                    </div>
                  )}
                </div>
              ))}
            </section>
          ))}
          {sections.some((n) => !open.has(n)) && (
            <section className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
              <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Other sections</h2>
              <div className="text-[15px]">{sections.filter((n) => !open.has(n)).map((n) => { const st = sectionStats(n); const full = st.done === st.total; const [bg, fg] = st.done === 0 ? ["#efece5", "#4a443b"] : st.flagged ? ["#fdf0c8", "#7a4b05"] : full ? ["#d8f3e1", "#135c32"] : ["#efece5", "#4a443b"]; return (
                <button key={n} type="button" onClick={() => setOpenSet(new Set([...open, n]))} className="flex w-full items-center justify-between gap-3 py-2.5 text-left"><span>{n}</span><span className="inline-block rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: bg, color: fg }}>{st.done === 0 ? "Not started" : full ? `${st.done} of ${st.total} done` : `${st.done} of ${st.total}`}{st.flagged ? ` · ${st.flagged} ${st.urgent ? "Urgent" : "Soon"}` : ""}</span></button>
              ); })}</div>
            </section>
          )}
          <p className={HINT}>Owner, Manager and the mechanic on the job can do the check. No amounts or phone numbers appear on this screen for anyone. Accountants do not use it.</p>
        </div>
      </div>
    </>
  );
}
