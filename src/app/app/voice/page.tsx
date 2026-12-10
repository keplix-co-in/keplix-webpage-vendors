"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorNote, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { Btn, FIELD_INPUT, FIELD_LABEL, FIELD_TEXTAREA, HINT, NoAccess, Page, Plate, Section, TitleBlock, carName } from "@/components/work";
import { Ico, ICON } from "@/components/steps";
import { useCan } from "@/hooks/useMe";
import { inr, steps, toPaise, type J } from "@/lib/steps";

type Rec = { start: () => void; stop: () => void; lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null };

/** Board "Voice": speak, check the text, turn it into job card lines. Audio is not kept, only the text. */
export default function VoicePage() {
  const can = useCan(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["voice"], queryFn: steps.voice, enabled: can(["jobs.view_all", "jobs.view_own"]) });
  const jobs = useQuery({ queryKey: ["jobs", "open-for-voice"], queryFn: () => api.jobs({}), enabled: can(["jobs.view_all", "jobs.view_own"]) });
  const [recording, setRecording] = useState(false); const [hi, setHi] = useState(""); const [en, setEn] = useState(""); const [jobId, setJobId] = useState(""); const [secs, setSecs] = useState(0);
  const [sugg, setSugg] = useState<{ name: string; kind: string; unitPaise?: number }[]>([]); const [sName, setSName] = useState(""); const [sPrice, setSPrice] = useState("");
  const rec = useRef<Rec | null>(null); const t0 = useRef(0);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["voice"] });
  const create = useMutation({ mutationFn: () => steps.createVoice({ ...(jobId ? { jobId } : {}), durationSecs: secs, ...(hi ? { transcriptHi: hi } : {}), ...(en ? { transcriptEn: en } : {}), suggested: sugg }), onSuccess: () => { setHi(""); setEn(""); setSugg([]); setSecs(0); refresh(); } });
  const addJob = useMutation({ mutationFn: (id: string) => steps.voiceToJob(id), onSuccess: refresh });
  if (!can(["jobs.view_all", "jobs.view_own"])) return <Page><NoAccess need="Use voice notes" /></Page>;
  if (q.isLoading) return <Loading />;
  const d = q.data as J; const mech = !d?.can?.counter; const money = d?.can?.money;
  const toggle = () => {
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (recording) { rec.current?.stop(); setRecording(false); setSecs(Math.round((Date.now() - t0.current) / 1000)); return; }
    if (!C) { window.alert("This browser cannot listen. Type the note in the box instead."); return; }
    const r = new C(); r.lang = "hi-IN"; r.continuous = true; r.interimResults = false;
    r.onresult = (e) => { let t = ""; for (let i = 0; i < e.results.length; i++) t += e.results[i]![0]!.transcript + " "; setHi(t.trim()); };
    r.onend = () => setRecording(false);
    rec.current = r; t0.current = Date.now(); r.start(); setRecording(true);
  };
  return (
    <Page>
      <TitleBlock title="Voice notes" subtitle="Mechanics speak, Garage OS writes it down. You check it before it goes on the job card." />
      <ErrorNote error={q.error ?? create.error ?? addJob.error} />
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          {d?.can && (d.can.addToJob || mech) && (
            <Section id="v-new" title="Record a voice note">
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={toggle} aria-pressed={recording} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-[15px] font-semibold text-white" style={{ background: recording ? "#b42318" : "#c2410c" }}><Ico d={ICON.mic} />{recording ? "Stop recording" : "Record a voice note"}</button>
                <label className="flex min-w-[220px] flex-1 flex-col gap-1"><span className={FIELD_LABEL}>Job</span><select className={FIELD_INPUT} value={jobId} onChange={(e) => setJobId(e.target.value)}><option value="">Not linked to a job</option>{(jobs.data ?? []).filter((j) => !["delivered", "cancelled"].includes(j.status)).map((j) => <option key={j.id} value={j.id}>J-{j.number} · {j.vehicle?.plate}</option>)}</select></label>
              </div>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Hindi text</span><textarea className={FIELD_TEXTAREA} rows={2} value={hi} onChange={(e) => setHi(e.target.value)} /></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>English text</span><textarea className={FIELD_TEXTAREA} rows={2} value={en} onChange={(e) => setEn(e.target.value)} /><span className={HINT}>Check the words before saving. AI text can be wrong.</span></label>
              <div className="flex flex-col gap-2"><span className={FIELD_LABEL}>Turn into job card lines</span>
                {sugg.map((s, i) => <div key={i} className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-[15px]">{s.name}<span className="flex items-center gap-2">{money && s.unitPaise ? inr(s.unitPaise) : ""}<button type="button" aria-label={`Remove ${s.name}`} className="text-bad" onClick={() => setSugg(sugg.filter((_, k) => k !== i))}>×</button></span></div>)}
                <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (!sName.trim()) return; setSugg([...sugg, { name: sName.trim(), kind: "part", ...(money && sPrice ? { unitPaise: toPaise(sPrice) ?? 0 } : {}) }]); setSName(""); setSPrice(""); }}>
                  <input aria-label="Line" className={`${FIELD_INPUT} min-w-[200px] flex-1`} placeholder="Brake fluid DOT 4 × 1 bottle" value={sName} onChange={(e) => setSName(e.target.value)} />
                  {money && <input aria-label="Price" className={`${FIELD_INPUT} w-28`} placeholder="₹" value={sPrice} onChange={(e) => setSPrice(e.target.value)} />}
                  <Btn kind="secondary" type="submit">Add line</Btn></form></div>
              <Btn className="max-w-xs" disabled={create.isPending || (!hi.trim() && !en.trim())} onClick={() => create.mutate()}>Save voice note</Btn>
            </Section>
          )}
          {(d?.notes ?? []).map((n: J) => (
            <article key={n.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-center gap-3">{n.job && <Plate plate={n.job.vehicle?.plate} size="sm" />}{n.job && <span className="font-semibold">{carName(n.job.vehicle)}</span>}{n.job && <Link href={`/app/jobs/${n.job.id}`} className="font-mono text-sm font-semibold">J-{n.job.number}</Link>}<span className="text-sm text-ink-2">{n.author} · {new Date(n.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {Math.floor(n.durationSecs / 60)}:{String(n.durationSecs % 60).padStart(2, "0")}</span></div>
              <div className="flex flex-col gap-1.5 rounded-xl bg-[#f2efe8] p-3"><span className="text-xs font-bold uppercase text-ink-2">Transcript · check before saving</span>{n.transcriptHi && <p className="m-0 text-[15px]">{n.transcriptHi}</p>}{n.transcriptEn && <p className="m-0 text-[15px]">{n.transcriptEn}</p>}</div>
              {n.suggested.length > 0 && <div className="flex flex-col gap-1.5"><span className="text-sm font-semibold">Turn into job card lines</span>{n.suggested.map((l: J, i: number) => <div key={i} className="flex justify-between rounded-xl border border-line px-3 py-2 text-[15px]">{l.name}<span className="text-ink-2">{money && l.unitPaise ? inr(l.unitPaise) : ""}</span></div>)}</div>}
              {n.jobId && <div className="flex gap-2.5">{n.addedAt ? <span className="text-sm font-semibold text-[#135c32]">{d.can.addToJob ? "Added to the job card" : "Sent to the job card"}</span> : <Btn className="max-w-xs" onClick={() => addJob.mutate(n.id)} disabled={addJob.isPending}>{d.can.addToJob ? "Add to job card" : "Send to job card"}</Btn>}</div>}
            </article>
          ))}
          {(d?.notes ?? []).length === 0 && <p className="text-[15px] text-ink-2">No voice notes yet.</p>}
        </div>
      </div>
      <p className={HINT}>{mech ? "You see your own voice notes only. Prices and customer numbers are kept with the counter." : "Voice notes are kept 90 days. Mechanics see only their own notes and never see prices."}</p>
    </Page>
  );
}
