"use client";
import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorNote } from "@/components/ui";
import { Btn, Chip, FIELD_INPUT, FIELD_TEXTAREA, HINT, FIELD_LABEL, NoAccess, Page, Section, btnClass, carName } from "@/components/work";
import { Ico, ICON, LoadGate, PhotoPick, StepHeader } from "@/components/steps";
import { useCan, useMe } from "@/hooks/useMe";
import { steps, toPaise, waLink, type J } from "@/lib/steps";

const GAUGE = ["Empty", "1/4", "1/2", "3/4", "Full"];
const BELONGINGS = ["Spare wheel", "Jack and wheel spanner", "Tool kit", "Music system / head unit", "Documents (RC, insurance)", "Charging cable (Type 2)"];
const TAGS = ["Steering pulls left", "Tyres wearing on the edge", "Humming sound at speed", "Range has dropped", "Brake noise", "AC not cooling"];
const KINDS = ["Scratch", "Dent", "Chip", "Crack", "Other"];

export default function CheckInPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const me = useMe().data;
  const q = useQuery({ queryKey: ["checkin", id], queryFn: () => steps.checkin(id), enabled: can(["jobs.view_all", "jobs.view_own"]) });
  if (!can(["jobs.view_all", "jobs.view_own"])) return <Page><NoAccess need="Check in cars" role={me?.role.name} person={me?.user.name} phone="Check-in is done at the counter or by the mechanic. Roles are set by the owner in Staff and roles." /></Page>;
  return <Page><LoadGate q={q}>{(d) => <Form key={d.checkIn?.updatedAt ?? "new"} id={id} d={d} />}</LoadGate></Page>;
}

function Form({ id, d }: { id: string; d: J }) {
  const qc = useQueryClient(); const can = useCan();
  const ci = d.checkIn ?? {};
  const isEv = d.job.vehicle?.fuel === "ev";
  const [odo, setOdo] = useState(String(ci.odometerKm ?? d.job.odometerKm ?? ""));
  const [level, setLevel] = useState<string>(isEv ? String(ci.batteryPct ?? "") : "");
  const [gauge, setGauge] = useState<number | null>(ci.fuelGauge ?? null);
  const [marks, setMarks] = useState<J[]>(ci.marks ?? []);
  const [side, setSide] = useState<"front" | "back">("front");
  const [belong, setBelong] = useState<string[]>(ci.belongings ?? []);
  const [tags, setTags] = useState<string[]>(ci.complaintTags ?? []);
  const [text, setText] = useState(ci.complaintText ?? "");
  const [promise, setPromise] = useState(d.job.promisedAt ? toLocal(d.job.promisedAt) : "");
  const [advance, setAdvance] = useState(ci.advancePaise != null ? String(ci.advancePaise / 100) : "");
  const [saved, setSaved] = useState("");
  const photos: J[] = d.photos ?? [];
  const money = d.can.money; const manager = d.can.send;
  const [now] = useState(() => Date.now());
  const past = promise && new Date(promise).getTime() < now;
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["checkin", id] }); void qc.invalidateQueries({ queryKey: ["job-steps", id] }); void qc.invalidateQueries({ queryKey: ["job", id] }); };
  const save = useMutation({
    mutationFn: () => steps.saveCheckin(id, {
      odometerKm: odo ? Number(odo.replace(/\D/g, "")) : null, ...(isEv ? { batteryPct: level ? Number(level.replace(/\D/g, "")) : null } : { fuelGauge: gauge }),
      marks, belongings: belong, complaintTags: tags, complaintText: text || null,
      ...(manager && promise ? { promisedAt: new Date(promise).toISOString() } : {}),
      ...(money && advance !== "" ? { advancePaise: toPaise(advance) ?? 0, advanceMode: "upi" } : {}),
    }),
    onSuccess: () => { setSaved("Check-in saved."); refresh(); },
  });
  const photo = useMutation({ mutationFn: (v: { slot: string; dataUrl: string }) => steps.addPhoto(id, { area: "checkin", slot: v.slot, label: v.slot, dataUrl: v.dataUrl }), onSuccess: refresh });
  const toggle = (arr: string[], set: (v: string[]) => void, v: string) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const pin = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!can("jobs.edit")) return;
    const r = e.currentTarget.getBoundingClientRect();
    const place = window.prompt("Where on the car? (for example: Front bumper, left)") ?? "";
    if (!place.trim()) return;
    const note = window.prompt("What does it look like? (for example: 8 cm scratch, paint only)") ?? "";
    const kind = KINDS.find((k) => note.toLowerCase().includes(k.toLowerCase())) ?? "Scratch";
    setMarks([...marks, { n: marks.length + 1, side, x: Math.round(((e.clientX - r.left) / r.width) * 100), y: Math.round(((e.clientY - r.top) / r.height) * 100), place: place.trim(), note: note.trim(), kind }]);
  };
  const addTyped = () => {
    const place = window.prompt("Where on the car?"); if (!place?.trim()) return;
    const note = window.prompt("What does it look like?") ?? "";
    setMarks([...marks, { n: marks.length + 1, side, x: 50, y: 50, place: place.trim(), note: note.trim(), kind: "Other" }]);
  };
  const renumber = (m: J[]) => m.map((x, i) => ({ ...x, n: i + 1 }));
  const taken = new Set(photos.map((p) => p.slot));
  const slots: string[] = [...(d.slots as string[]), "Extra 1", "Extra 2"];
  const signed = !!ci.signedAt;

  return (
    <>
      <StepHeader job={d.job} title="Vehicle check-in" active="checkin" chip={<Chip tone={signed ? "done" : "received"}>{signed ? "Done" : "Draft"}</Chip>}
        sub={`${carName(d.job.vehicle)} · ${d.job.customer?.name ?? ""} · Job J-${d.job.number} · came in ${new Date(d.job.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })} today. Note what the car looks like before we touch it, so there is no argument later.`}
        actions={!d.can.edit && <Chip tone="received">View only</Chip>} />
      <ErrorNote error={save.error ?? photo.error} />
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Section id="ci1" title="1. Vehicle reading">
            <div className="grid gap-3.5 md:grid-cols-2">
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Odometer (km)</span><input className={FIELD_INPUT} inputMode="numeric" value={odo} onChange={(e) => setOdo(e.target.value)} /><span className={HINT}>Read it off the dash. Photo of the dash is slot 5 below.</span></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{isEv ? "Battery charge (this is an EV)" : "Fuel level"}</span>
                {isEv ? <input className={FIELD_INPUT} inputMode="numeric" placeholder="68%" value={level} onChange={(e) => setLevel(e.target.value)} /> : <input className={FIELD_INPUT} disabled value={gauge === null ? "Use the gauge below" : GAUGE[gauge]} readOnly />}
                <span className={HINT}>For petrol and diesel cars this field is fuel level.</span></label>
            </div>
            <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Level on the gauge</span>
              <div role="group" aria-label="Fuel gauge" className="grid grid-cols-5 overflow-hidden rounded-[10px] border border-line-strong">
                {GAUGE.map((g, i) => <button key={g} type="button" aria-pressed={gauge === i} onClick={() => setGauge(i)} className={`min-h-11 text-sm font-semibold ${gauge === i ? "bg-[#17140f] text-white" : "bg-white text-ink"}`}>{g}</button>)}
              </div></div>
          </Section>
          <Section id="ci2" title="2. Marks on the body">
            <div className="flex flex-wrap items-start gap-4">
              <div className="flex flex-col gap-2">
                <div role="group" aria-label="Side" className="flex overflow-hidden rounded-[10px] border border-line-strong">
                  {(["front", "back"] as const).map((s) => <button key={s} type="button" aria-pressed={side === s} onClick={() => setSide(s)} className={`min-h-9 flex-1 px-4 text-sm font-semibold capitalize ${side === s ? "bg-[#17140f] text-white" : "bg-white"}`}>{s === "front" ? "Front" : "Back"}</button>)}
                </div>
                <svg viewBox="0 0 100 200" width="180" height="360" className="cursor-crosshair rounded-xl bg-[#f2efe8]" role="img" aria-label="Car outline. Tap to drop a pin." onClick={pin}>
                  <rect x="22" y="12" width="56" height="176" rx="22" fill="#fff" stroke="#17140f" strokeWidth="2" />
                  <rect x="30" y={side === "front" ? 40 : 90} width="40" height="46" rx="8" fill="#e6e1d7" stroke="#17140f" strokeWidth="1.5" />
                  {marks.filter((m) => m.side === side).map((m) => <g key={m.n}><circle cx={m.x} cy={m.y * 2} r="6" fill="#c2410c" /><text x={m.x} y={m.y * 2 + 3} textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">{m.n}</text></g>)}
                </svg>
                <span className={HINT}>Tap the car to drop the next pin.</span>
              </div>
              <div className="flex min-w-[240px] flex-1 flex-col gap-2.5">
                <ol aria-label="Marks list" className="m-0 flex list-none flex-col gap-2 p-0">
                  {marks.map((m, i) => (
                    <li key={i} className="flex items-start gap-2.5 rounded-xl border border-line p-2.5">
                      <span className="grid size-6 flex-none place-items-center rounded-full bg-accent text-xs font-bold text-white">{m.n}</span>
                      <span className="flex min-w-0 flex-1 flex-col"><span className="text-[15px] font-semibold">{m.place}</span><span className="text-sm text-ink-2">{m.note}</span></span>
                      <Chip tone="received">{m.kind}</Chip>
                      {d.can.edit && <button type="button" aria-label={`Remove mark ${m.n}`} className="min-h-8 min-w-8 text-bad" onClick={() => setMarks(renumber(marks.filter((_, k) => k !== i)))}>×</button>}
                    </li>
                  ))}
                  {marks.length === 0 && <li className="text-sm text-ink-2">No marks yet.</li>}
                </ol>
                {d.can.edit && <button type="button" onClick={addTyped} className={btnClass("secondary")}><Ico d={ICON.plus} />Add a mark by typing</button>}
                <span className={HINT}>Customer sees the same list and numbers in the copy sent on WhatsApp.</span>
              </div>
            </div>
          </Section>
          <Section id="ci3" title="3. Photos" aside={<span className="font-normal text-ink-2">{photos.length} of {slots.length} taken · 4 needed</span>}>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {slots.map((s, i) => { const p = photos.find((x) => x.slot === s); return p ? (
                // eslint-disable-next-line @next/next/no-img-element
                <div key={s} className="relative"><img src={p.dataUrl} alt={s} className="h-28 w-full rounded-xl border border-line object-cover" /><span className="absolute left-1.5 top-1.5 rounded-md bg-white/90 px-1.5 text-xs font-semibold">{i + 1} {s}</span></div>
              ) : (
                <PhotoPick key={s} label={`Take photo: ${i + 1} ${s}`} onData={(dataUrl) => photo.mutate({ slot: s, dataUrl })} className="flex h-28 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#b8b1a3] bg-white text-sm font-semibold text-ink-2"><Ico d={ICON.camera} s={22} />{i + 1} {taken.has(s) ? s : s}</PhotoPick>
              ); })}
            </div>
          </Section>
          <Section id="ci4" title="4. Things left in the car">
            <div className="grid gap-2.5 md:grid-cols-2">
              {BELONGINGS.map((b) => <label key={b} className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-3.5 text-[15px]"><input type="checkbox" className="size-5" checked={belong.includes(b)} onChange={() => toggle(belong, setBelong, b)} />{b}</label>)}
            </div>
          </Section>
          <Section id="ci5" title="5. What the customer says is wrong">
            <div className="flex flex-wrap gap-2">{TAGS.map((t) => <button key={t} type="button" aria-pressed={tags.includes(t)} onClick={() => toggle(tags, setTags, t)} className={`min-h-9 rounded-full border px-3.5 text-sm font-semibold ${tags.includes(t) ? "border-[#c2410c] bg-[#fff0e6]" : "border-line-strong bg-white"}`}>{t}</button>)}</div>
            <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>In their own words</span><textarea className={FIELD_TEXTAREA} rows={4} value={text} onChange={(e) => setText(e.target.value)} /><span className={HINT}>Write it the way they said it. Hindi is fine.</span></label>
            <VoiceRow jobId={id} canEdit={!!d.can.edit} />
          </Section>
        </div>
        <aside className="sticky top-4 flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <Section id="ci-p" title="Promise and advance">
            <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Promised delivery</span><input type="datetime-local" className={FIELD_INPUT} value={promise} disabled={!manager} onChange={(e) => setPromise(e.target.value)} aria-invalid={!!past} /><span className={HINT}>Shown to the customer as &quot;Ready by&quot;.</span>{past && <span role="alert" className="text-[13px] font-semibold text-bad">That time has already passed. Pick a time after {new Date(now).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase()}.</span>}</label>
            {money && <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Advance taken (₹)</span><input className={FIELD_INPUT} inputMode="decimal" value={advance} onChange={(e) => setAdvance(e.target.value)} /><span className={HINT}>{d.upiId ? `Paid by UPI to ${d.upiId} · ` : ""}adjusted against the final bill.</span></label>}
          </Section>
          <Section id="ci-c" title="Customer">
            <span className="text-lg font-[650]">{d.job.customer?.name}</span>
            {money || !/x/i.test(d.job.customer?.phone ?? "") ? <span className="tabular-nums">{d.job.customer?.phone}</span> : null}
            <span className="text-sm text-ink-2">{carName(d.job.vehicle)} · {d.earlierVisits ? `${d.earlierVisits} earlier visits` : "first visit"}</span>
          </Section>
          <Section id="ci-s" title="Customer signature">
            {signed ? <div className="flex items-center gap-2 rounded-xl bg-[#e8f7ee] p-3 text-[15px] font-semibold text-[#135c32]"><Ico d={ICON.check} />Signed by {ci.signedByName} at {new Date(ci.signedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}</div>
              : <SignPad onSign={(name, strokes) => steps.sign(id, { name, strokes }).then(refresh)} name={d.job.customer?.name ?? ""} disabled={!d.can.edit || !d.checkIn} />}
            {!signed && !d.checkIn && <span className={HINT}>Save the check-in first, then the customer can sign.</span>}
            <span className={HINT}>By signing, the customer agrees the marks, photos and belongings above are correct.</span>
          </Section>
          <div className="flex flex-col gap-2.5">
            {d.can.edit && <Btn onClick={() => save.mutate()} disabled={save.isPending || !!past}><Ico d={ICON.check} />Save check-in</Btn>}
            {saved && <span role="status" className="text-sm font-semibold text-[#135c32]">{saved}</span>}
            {d.can.send && <a className={btnClass("secondary")} target="_blank" rel="noreferrer" href={waLink(d.job.customer?.phone, `Check-in for ${carName(d.job.vehicle)} (${d.job.vehicle?.plate}). Marks: ${marks.map((m) => `${m.n}. ${m.place}: ${m.note}`).join("; ") || "none"}.`)}><Ico d={ICON.send} />Send check-in copy on WhatsApp</a>}
            <Link href={`/app/jobs/${id}/print`} className={btnClass("secondary")}><Ico d={ICON.print} />Print job card</Link>
            <span className={HINT}>{!d.can.send ? "You can fill this in and save it. Sending it to the customer is done at the counter." : "Saving does not message the customer. WhatsApp is sent only when you press the button."}</span>
          </div>
        </aside>
      </div>
    </>
  );
}

const toLocal = (iso: string) => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

function SignPad({ onSign, name, disabled }: { onSign: (name: string, strokes: number[][][]) => void; name: string; disabled: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<number[][][]>([]); const drawing = useRef(false);
  const [n, setN] = useState(name);
  useEffect(() => { const c = ref.current!; const x = c.getContext("2d")!; x.lineWidth = 2; x.lineCap = "round"; }, []);
  const pt = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * 300), Math.round(((e.clientY - r.top) / r.height) * 120)]; };
  return (
    <div className="flex flex-col gap-2.5">
      <canvas ref={ref} width={300} height={120} aria-label="Customer signs here with a finger" className="h-[120px] w-full touch-none rounded-xl border-2 border-dashed border-[#b8b1a3] bg-white"
        onPointerDown={(e) => { if (disabled) return; drawing.current = true; const p = pt(e); strokes.current.push([p]); const x = ref.current!.getContext("2d")!; x.beginPath(); x.moveTo(p[0]!, p[1]!); }}
        onPointerMove={(e) => { if (!drawing.current) return; const p = pt(e); strokes.current.at(-1)!.push(p); const x = ref.current!.getContext("2d")!; x.lineTo(p[0]!, p[1]!); x.stroke(); }}
        onPointerUp={() => { drawing.current = false; }} />
      <input className={FIELD_INPUT} aria-label="Customer name" value={n} onChange={(e) => setN(e.target.value)} />
      <div className="flex gap-2">
        <Btn kind="secondary" type="button" onClick={() => { strokes.current = []; ref.current!.getContext("2d")!.clearRect(0, 0, 300, 120); }}>Clear</Btn>
        <Btn type="button" disabled={disabled} onClick={() => { if (!strokes.current.some((s) => s.length > 1)) return; onSign(n, strokes.current as number[][][]); }}>Save signature</Btn>
      </div>
    </div>
  );
}

type Rec = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; start(): void; stop(): void };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Board "Record a voice note": speak in Hindi, the text is saved on this job. The audio itself is never kept (DPDP: text only). */
function VoiceRow({ jobId, canEdit }: { jobId: string; canEdit: boolean }) {
  const qc = useQueryClient();
  const notes = useQuery({ queryKey: ["voice"], queryFn: steps.voice });
  const [rec, setRec] = useState(false); const [secs, setSecs] = useState(0); const [msg, setMsg] = useState("");
  const r = useRef<Rec | null>(null); const t0 = useRef(0); const txt = useRef("");
  const create = useMutation({ mutationFn: (b: J) => steps.createVoice(b), onSuccess: () => { setMsg(""); void qc.invalidateQueries({ queryKey: ["voice"] }); } });
  const mine: J[] = ((notes.data as J)?.notes ?? []).filter((n: J) => n.jobId === jobId);
  const last = mine[0];
  const toggle = () => {
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (rec) { r.current?.stop(); return; }
    if (!C) { setMsg("This browser cannot listen. Type it in the box above instead."); return; }
    const x = new C(); x.lang = "hi-IN"; x.continuous = true; x.interimResults = false; txt.current = "";
    x.onresult = (e) => { let t = ""; for (let i = 0; i < e.results.length; i++) t += e.results[i]![0]!.transcript + " "; txt.current = t.trim(); };
    x.onend = () => { setRec(false); const secs2 = Math.min(600, Math.round((Date.now() - t0.current) / 1000)); setSecs(secs2); if (txt.current) create.mutate({ jobId, durationSecs: secs2, transcriptHi: txt.current }); else setMsg("Nothing was heard. Try again."); };
    r.current = x; t0.current = Date.now(); setMsg(""); x.start(); setRec(true);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line px-3.5 py-2">
        {canEdit && <button type="button" aria-label={rec ? "Stop recording" : "Record a voice note"} onClick={toggle} className="grid size-11 place-items-center rounded-full border-0 bg-[#17140f] text-[#faf8f4]"><Ico d={rec ? ICON.check : ICON.mic} /></button>}
        <span className="text-sm font-[650]">{rec ? "Listening…" : last ? `Voice note · ${clock(last.durationSecs ?? secs)}` : "No voice note yet"}</span>
        <span aria-hidden className="h-1.5 min-w-20 flex-1 overflow-hidden rounded-full bg-[#efece5]"><span className="block h-full bg-[#b3ab9e]" style={{ width: last || rec ? "100%" : "0%" }} /></span>
        <span className={HINT}>Heard by the mechanic, not sent to the customer</span>
      </div>
      {last?.transcriptHi || last?.transcriptEn ? <span className="text-sm text-ink-2">{last.transcriptEn ?? last.transcriptHi}</span> : null}
      {msg && <span role="alert" className="text-[13px] font-semibold text-bad">{msg}</span>}
    </div>
  );
}
