"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorNote, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { Btn, FIELD_INPUT, FIELD_LABEL, FIELD_TEXTAREA, HINT, NoAccess, Page, Plate, Section, TitleBlock, carName } from "@/components/work";
import { Ico, ICON } from "@/components/steps";
import { useCan, useIsOwner } from "@/hooks/useMe";
import { formatPaise } from "@/lib/money";
import { inr, steps, toPaise, type J } from "@/lib/steps";

type Rec = { start: () => void; stop: () => void; lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null };

/** Board "Voice": speak, check the text, turn it into job card lines. Audio is not kept, only the text. */
export default function VoicePage() {
  const can = useCan(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["voice"], queryFn: steps.voice, enabled: can(["jobs.view_all", "jobs.view_own"]) });
  const jobs = useQuery({ queryKey: ["jobs", "open-for-voice"], queryFn: () => api.jobs({}), enabled: can(["jobs.view_all", "jobs.view_own"]) });
  const [recording, setRecording] = useState(false); const [hi, setHi] = useState(""); const [en, setEn] = useState(""); const [jobId, setJobId] = useState(""); const [secs, setSecs] = useState(0);
  const [sugg, setSugg] = useState<{ name: string; kind: string; unitPaise?: number }[]>([]); const [sName, setSName] = useState(""); const [sPrice, setSPrice] = useState("");
  const owner = useIsOwner();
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
      <TitleBlock title="Voice notes" subtitle="Mechanics speak, KEPLIX writes it down in Hindi and English. You check it before it goes on the job card." />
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
          {(d?.notes ?? []).map((n: J) => <NoteCard key={n.id} n={n} d={d} money={money} addJob={addJob} onSaved={refresh} />)}
          {(d?.notes ?? []).length === 0 && <p className="text-[15px] text-ink-2">No voice notes yet.</p>}
        </div>
        {owner && <Assistant />}
      </div>
      <p className={HINT}>{mech ? "You see your own voice notes only. Prices and customer numbers are kept with the counter." : "Voice notes are kept 90 days. Mechanics see only their own notes and never see prices."}</p>
    </Page>
  );
}

function NoteCard({ n, d, money, addJob, onSaved }: { n: J; d: J; money: boolean; addJob: { mutate: (id: string) => void; isPending: boolean }; onSaved: () => void }) {
  const [edit, setEdit] = useState(false); const [hi, setHi] = useState<string>(n.transcriptHi ?? ""); const [en, setEn] = useState<string>(n.transcriptEn ?? "");
  const save = useMutation({ mutationFn: () => steps.patchVoice(n.id, { transcriptHi: hi || null, transcriptEn: en || null }), onSuccess: () => { setEdit(false); onSaved(); } });
  return (
    <article className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-center gap-3">{n.job && <Plate plate={n.job.vehicle?.plate} size="sm" />}{n.job && <span className="font-semibold">{carName(n.job.vehicle)}</span>}{n.job && <Link href={`/app/jobs/${n.job.id}`} className="font-mono text-sm font-semibold">J-{n.job.number}</Link>}<span className="text-sm text-ink-2">{n.author} · {new Date(n.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {Math.floor(n.durationSecs / 60)}:{String(n.durationSecs % 60).padStart(2, "0")}</span></div>
      <div className="flex flex-col gap-2"><div className="flex"><span className="rounded-full bg-[#fdf0c8] px-2.5 py-[3px] text-xs font-[650] text-[#7a4b05]">AI transcript · check before saving</span></div>
        {edit ? <><textarea aria-label="Hindi text" className={FIELD_TEXTAREA} rows={2} value={hi} onChange={(e) => setHi(e.target.value)} /><textarea aria-label="English text" className={FIELD_TEXTAREA} rows={2} value={en} onChange={(e) => setEn(e.target.value)} /></>
          : <>{n.transcriptHi && <p className="m-0 text-base">{n.transcriptHi}</p>}{n.transcriptEn && <p className="m-0 text-sm text-ink-2">{n.transcriptEn}</p>}</>}</div>
      {n.suggested.length > 0 && <div className="flex flex-col gap-2.5 rounded-xl border border-line-soft bg-paper p-3.5"><span className="text-sm font-[650]">Turn into job card lines</span>{n.suggested.map((l: J, i: number) => <div key={i} className="flex justify-between gap-2.5 py-1.5 text-sm"><span>{l.name}</span><span className="font-[650]">{money && l.unitPaise ? inr(l.unitPaise) : ""}</span></div>)}</div>}
      <div className="flex flex-wrap items-center gap-2.5">
        {n.jobId && (n.addedAt ? <span className="text-sm font-semibold text-[#135c32]">{d.can.addToJob ? "Added to the job card" : "Sent to the job card"}</span> : <Btn className="max-w-xs" onClick={() => addJob.mutate(n.id)} disabled={addJob.isPending}><Ico d={ICON.plus} />{d.can.addToJob ? "Add to job card" : "Send to job card"}</Btn>)}
        {!n.addedAt && (edit ? <Btn kind="secondary" onClick={() => save.mutate()} disabled={save.isPending}>Save text</Btn> : <Btn kind="secondary" onClick={() => setEdit(true)}>Edit text</Btn>)}
      </div>
    </article>
  );
}

const ASKS = ["Aaj kitna collection hua?", "Kaun si gaadi ready hai?", "Sanjay Bansal ka kitna baaki hai?"];

/** "Ask KEPLIX": owner-only. Answers come from the garage's own numbers by simple rules, no AI service. */
function Assistant() {
  const [asked, setAsked] = useState(ASKS[0]!); const [typed, setTyped] = useState(""); const [listening, setListening] = useState(false);
  const sum = useQuery({ queryKey: ["today-summary"], queryFn: api.todaySummary });
  const ready = useQuery({ queryKey: ["jobs", "ready"], queryFn: () => api.jobs({ status: "ready" }) });
  const t = sum.data; const when = new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  const answer = (() => {
    const q = asked.toLowerCase();
    if (/collection|kitna.*(hua|aaya)|collect/.test(q) && t?.money) {
      const m = t.money;
      return { big: formatPaise(m.collectedPaise), text: `Aaj ${formatPaise(m.collectedPaise)} collect hua. UPI ${formatPaise(m.upiPaise)}, cash ${formatPaise(m.cashPaise)}.${m.expensesPaise !== undefined ? ` Kharcha ${formatPaise(m.expensesPaise)}${m.drawerPaise !== undefined ? `, drawer mein cash ${formatPaise(m.drawerPaise)}` : ""}.` : ""}`, link: true };
    }
    if (/ready|taiyaar/.test(q)) {
      const list = ready.data ?? [];
      return { big: String(list.length), text: list.length ? `Ready gaadiyan: ${list.map((j) => `J-${j.number} ${j.vehicle?.plate ?? ""}`).join(", ")}.` : "Abhi koi gaadi ready nahi hai.", link: false };
    }
    if (/baaki|udhaar|owe|bakaya/.test(q) && t?.udhaar) {
      const row = t.udhaar.rows.find((r) => q.includes(r.customer.name.toLowerCase().split(" ")[0]!));
      return row ? { big: formatPaise(row.balancePaise), text: `${row.customer.name} ka ${formatPaise(row.balancePaise)} baaki hai (${row.billCount} bill).`, link: false }
        : { big: formatPaise(t.udhaar.totalPaise), text: `Kul udhaar ${formatPaise(t.udhaar.totalPaise)}, ${t.udhaar.customerCount} customers ka.`, link: false };
    }
    return { big: "", text: "Main abhi collection, ready gaadiyan aur udhaar ke sawaal ka jawab de sakta hoon.", link: false };
  })();
  const listen = () => {
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!C) { window.alert("This browser cannot listen. Type your question instead."); return; }
    const r = new C(); r.lang = "hi-IN"; r.continuous = false; r.interimResults = false;
    r.onresult = (e) => setAsked(e.results[0]![0]!.transcript); r.onend = () => setListening(false); setListening(true); r.start();
  };
  return (
    <aside className="sticky top-4 flex min-w-0 flex-[1_1_320px] flex-col gap-4">
      <section className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
        <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Ask KEPLIX</h2>
        <div className="flex items-center gap-3"><button type="button" aria-label="Hold to speak" onMouseDown={listen} className="grid size-14 flex-none place-items-center rounded-full text-white" style={{ background: listening ? "#b42318" : "#c2410c" }}><Ico d={ICON.mic} s={22} /></button><span className="text-sm leading-normal text-ink-2">Hold the mic and ask in Hindi or English. Only you can use this.</span></div>
        <div className="flex flex-wrap gap-2">{ASKS.map((a) => <button key={a} type="button" onClick={() => setAsked(a)} className="min-h-10 rounded-full border px-3.5 text-sm font-semibold" style={asked === a ? { background: "#fff0e6", borderColor: "#c2410c" } : { background: "#fff", borderColor: "#d4cec2" }}>{a}</button>)}</div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { setAsked(typed.trim()); setTyped(""); } }}><input aria-label="Type a question" className={FIELD_INPUT} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type a question" /><Btn kind="secondary" type="submit">Ask</Btn></form>
        <div className="rounded-xl bg-[#f2efe8] px-3.5 py-3 text-sm"><span className="text-xs font-[650] text-muted">YOU ASKED</span><br /><span className="text-[17px]">“{asked}”</span></div>
        <div className="flex flex-col gap-2 rounded-2xl border-2 border-accent bg-white p-4"><span className="text-xs font-[650] text-ink-2">ANSWER</span>{answer.big && <span className="font-heading text-[34px] font-bold tabular-nums text-[#15803d]">{answer.big}</span>}<span className="text-[15px] leading-normal">{answer.text}</span><span className="text-[13px] text-muted">From today’s bills and payments, {when}. AI answers can be wrong, so check before you act.</span>{answer.link && <Link href="/app/cash" className="text-sm font-semibold underline">Open daily hisab</Link>}</div>
      </section>
      <span className="text-[13px] text-muted">Voice notes are kept 90 days. Mechanics see only their own jobs and never see prices.</span>
    </aside>
  );
}
