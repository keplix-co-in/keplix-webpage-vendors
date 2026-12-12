"use client";
import { use, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorNote } from "@/components/ui";
import { Btn, Chip, FIELD_INPUT, FIELD_LABEL, FIELD_TEXTAREA, HINT, NoAccess, Page, Section, carName } from "@/components/work";
import { Ico, ICON, LoadGate, StepHeader } from "@/components/steps";
import { useCan } from "@/hooks/useMe";
import { steps, type J } from "@/lib/steps";

export default function QcPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const can = useCan();
  const q = useQuery({ queryKey: ["qc", id], queryFn: () => steps.qc(id) });
  if (!can(["jobs.view_all", "jobs.view_own"])) return <Page><NoAccess need="See quality checks" /></Page>;
  return <Page><LoadGate q={q}>{(d) => <Body key={JSON.stringify(d.qc)} id={id} d={d} />}</LoadGate></Page>;
}

const n = (s: string) => (s.replace(/\D/g, "") === "" ? null : Number(s.replace(/\D/g, "")));

function Body({ id, d }: { id: string; d: J }) {
  const qc = useQueryClient();
  const items: J[] = d.items; const failed = d.summary.failed > 0; const mark = d.can.mark; const mech = d.can.submit;
  const [odoB, setOdoB] = useState(String(d.qc.odoBefore ?? "")); const [odoA, setOdoA] = useState(String(d.qc.odoAfter ?? "")); const [road, setRoad] = useState<string>(d.qc.roadNote ?? "");
  const [back, setBack] = useState("");
  const refresh = () => { for (const k of ["qc", "job", "job-steps"]) void qc.invalidateQueries({ queryKey: [k, id] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); };
  const body = (over: J = {}) => ({ items: items.map((i) => ({ key: i.key, result: i.result, note: i.note })), odoBefore: n(odoB), odoAfter: n(odoA), roadNote: road, ...over });
  const save = useMutation({ mutationFn: (b: J) => steps.saveQc(id, b), onSuccess: refresh });
  const ready = useMutation({ mutationFn: async () => { await steps.saveQc(id, body()); return steps.markReady(id); }, onSuccess: refresh });
  const submit = useMutation({ mutationFn: async () => { await steps.saveQc(id, body()); return steps.submitQc(id); }, onSuccess: refresh });
  const sendBack = useMutation({ mutationFn: () => steps.sendBack(id, back), onSuccess: () => { setBack(""); refresh(); } });
  const setItem = (key: string, result: "pass" | "fail", note?: string) => save.mutate(body({ items: items.map((i) => (i.key === key ? { key, result, note: note ?? (result === "pass" ? "" : i.note) } : { key: i.key, result: i.result, note: i.note })) }));
  const isReady = d.job.status === "ready" || d.job.status === "delivered";
  const lock = !d.can.edit || isReady;
  const top = failed ? <Chip tone="bad">Fail</Chip> : isReady ? <Chip tone="done">Ready</Chip> : <Chip tone="work">In work</Chip>;
  const verifyTitle = failed ? "Verification stopped" : d.verifiedBy ? `Verified by ${d.verifiedBy}` : mech ? "Waiting for the manager to verify" : "Not verified yet";
  return (
    <>
      <StepHeader job={d.job} title="Quality check" active="qc" chip={top} sub={`${carName(d.job.vehicle)} · ${d.job.customer?.name} · Job J-${d.job.number}. Check everything before the car is called Ready.`} />
      {failed && <div role="alert" className="flex items-center gap-3.5 rounded-2xl border border-[#f0b8b0] bg-[#fde0dc] px-5 py-3.5 text-[#9b1c1c]"><Ico d={ICON.x} s={22} /><div className="flex flex-col gap-0.5"><b className="text-base">One check failed. The car cannot be marked Ready.</b><span className="text-sm">Send it back to work with a note. The mechanic gets it on his phone.</span></div></div>}
      {d.qc.sendBackNote && !failed && <div role="status" className="rounded-xl bg-[#fdf0c8] px-4 py-3 text-[15px] text-[#7a4b05]"><b>Sent back:</b> {d.qc.sendBackNote}</div>}
      <ErrorNote error={save.error ?? ready.error ?? submit.error ?? sendBack.error} />
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Section id="q-list" title="Checklist" aside={<span className="font-normal text-ink-2">{failed ? `${d.summary.passed} of ${d.summary.total} pass · ${d.summary.failed} failed` : `${d.summary.passed} of ${d.summary.total} pass`}</span>}>
            <ul className="-mx-5 -mb-5 m-0 flex list-none flex-col p-0">
              {items.map((c) => (
                <li key={c.key} className="flex flex-col gap-2.5 border-t border-[#f0ece4] px-5 py-3.5" style={{ background: c.result === "fail" ? "#fff5f3" : "#fff" }}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="flex flex-col"><span className="text-[15px] font-semibold">{c.name}</span><span className="text-sm text-ink-2">{c.help}</span></span>
                    <span role="group" aria-label={`${c.name} result`} className="flex gap-1.5">
                      <button type="button" disabled={lock} aria-pressed={c.result === "pass"} onClick={() => setItem(c.key, "pass")} className="min-h-11 min-w-[72px] rounded-[10px] border px-3 text-sm font-semibold" style={c.result === "pass" ? { background: "#d8f3e1", color: "#135c32", borderColor: "#15803d" } : { background: "#fff", borderColor: "#d4cec2" }}>Pass</button>
                      <button type="button" disabled={lock} aria-pressed={c.result === "fail"} onClick={() => { const note = window.prompt("What failed?", c.note) ?? ""; setItem(c.key, "fail", note); }} className="min-h-11 min-w-[72px] rounded-[10px] border px-3 text-sm font-semibold" style={c.result === "fail" ? { background: "#fde0dc", color: "#9b1c1c", borderColor: "#b42318" } : { background: "#fff", borderColor: "#d4cec2" }}>Fail</button>
                    </span>
                  </div>
                  {c.result === "fail" && c.note && <span className="rounded-[10px] border border-[#f0b8b0] bg-white px-3 py-2 text-sm text-[#9b1c1c]">{c.note}</span>}
                </li>
              ))}
            </ul>
          </Section>
          <Section id="q-road" title="Road test">
            <div className="grid gap-3.5 md:grid-cols-2">
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Odometer before (km)</span><input className={FIELD_INPUT} inputMode="numeric" disabled={lock} value={odoB} onChange={(e) => setOdoB(e.target.value)} onBlur={() => save.mutate(body())} /></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Odometer after (km)</span><input className={FIELD_INPUT} inputMode="numeric" disabled={lock} value={odoA} onChange={(e) => setOdoA(e.target.value)} onBlur={() => save.mutate(body())} />{n(odoA) !== null && n(odoB) !== null && <span className={HINT}>Test drive: {(n(odoA) ?? 0) - (n(odoB) ?? 0)} km.</span>}</label>
            </div>
            <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>What you noticed</span><textarea className={FIELD_TEXTAREA} rows={3} disabled={lock} value={road} onChange={(e) => setRoad(e.target.value)} onBlur={() => save.mutate(body())} /><span className={HINT}>Pedal feel, pulling, noise, smell. Write &quot;all fine&quot; if nothing.</span></label>
          </Section>
          {failed && mark && (
            <Section id="q-back" title="Send back to work">
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Note for the mechanic</span><textarea className={FIELD_TEXTAREA} rows={3} value={back} onChange={(e) => setBack(e.target.value)} /><span className={HINT}>The job goes back to In work and the customer is not told.</span></label>
              <Btn className="max-w-xs" disabled={!back.trim() || sendBack.isPending} onClick={() => sendBack.mutate()}>Send back to work</Btn>
            </Section>
          )}
        </div>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <Section id="q-work" title="Work on this job">
            <ul className="m-0 flex list-none flex-col gap-2 p-0">{d.lines.map((l: J) => <li key={l.id} className="flex items-center gap-2 text-[15px]"><span style={{ color: l.done ? "#135c32" : "#9b9486" }}><Ico d={l.done ? ICON.check : ICON.clock} s={18} /></span>{l.name}</li>)}{d.lines.length === 0 && <li className="text-sm text-ink-2">No approved lines.</li>}</ul>
            <span className={HINT}>{d.lines.filter((l: J) => l.done).length} of {d.lines.length} lines done</span>
          </Section>
          <Section id="q-sign" title="Sign-off">
            <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full bg-[#efece5] text-xs font-bold">{(d.doneBy ?? "—").slice(0, 2).toUpperCase()}</span><span className="flex flex-col"><span className="text-[15px] font-semibold">{d.doneBy ? `Done by ${d.doneBy}` : "No mechanic assigned"}</span><span className="text-sm text-ink-2">{d.lines.every((l: J) => l.done) && d.lines.length ? "Ticked every line" : "Some lines are not ticked yet"}</span></span></div>
            <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full bg-[#efece5] text-xs font-bold">{(d.verifiedBy ?? "VY").slice(0, 2).toUpperCase()}</span><span className="flex flex-col"><span className="text-[15px] font-semibold">{verifyTitle}</span><span className="text-sm text-ink-2">{d.qc.verifiedAt ? `Checked at ${new Date(d.qc.verifiedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : "The manager checks the car after you submit"}</span></span></div>
          </Section>
          <div className="flex flex-col gap-2.5">
            {mark && !isReady && (failed ? <span className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#efece5] px-4 text-[15px] font-semibold text-ink-2" aria-disabled><Ico d={ICON.check} />Mark Ready (locked)</span> : <Btn disabled={ready.isPending || d.summary.passed < d.summary.total} onClick={() => ready.mutate()}><Ico d={ICON.check} />Mark Ready</Btn>)}
            {mech && !isReady && d.job.status === "in_progress" && <Btn onClick={() => submit.mutate()} disabled={submit.isPending}><Ico d={ICON.send} />Submit for checking</Btn>}
            <span className={HINT}>{mech ? "You can tick the checklist for your own jobs. The manager verifies and marks the car Ready." : "Marking Ready sends the customer the \"your car is ready\" message if automatic updates are on."}</span>
          </div>
        </div>
      </div>
    </>
  );
}
