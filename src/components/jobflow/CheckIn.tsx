"use client";
import { useT, tk } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { Btn, Chip, FIELD_INPUT, HINT, btnClass } from "@/components/work";
import { Ico, ICON, PhotoPick } from "@/components/steps";

export interface Mark { n: number; side: "front" | "back"; x: number; y: number; place: string; note: string; kind: string }
export const BELONGINGS: string[] = [tk("Spare wheel"), tk("Jack and wheel spanner"), tk("Tool kit"), tk("Music system / head unit"), tk("Documents (RC, insurance)"), tk("Charging cable (Type 2)")];
export const PHOTO_SLOTS = [tk("Front"), tk("Rear"), tk("Left side"), tk("Right side"), tk("Dashboard"), tk("Interior"), tk("Extra 1"), tk("Extra 2")];
const KINDS = [tk("Scratch"), tk("Dent"), tk("Chip"), tk("Crack"), tk("Other")];

/** Names for the spots on the car (front at the top): a tap takes the nearest one. */
const PARTS: [string, number, number][] = [
  ["", 0, 0], ["Front bumper", 50, 7], ["", 0, 0],
  ["Left headlight", 24, 13], ["Bonnet", 50, 20], ["Right headlight", 76, 13],
  ["Left front fender", 24, 27], ["Front glass", 50, 35], ["Right front fender", 76, 27],
  ["Left front door", 24, 44], ["Roof", 50, 53], ["Right front door", 76, 44],
  ["Left rear door", 24, 60], ["Rear glass", 50, 70], ["Right rear door", 76, 60],
  ["Left rear fender", 24, 76], ["Boot", 50, 83], ["Right rear fender", 76, 76],
  ["", 0, 0], ["Rear bumper", 50, 93], ["", 0, 0],
];

const nearestPart = (x: number, y: number) => PARTS.filter((p) => p[0]).reduce((a, b) => (Math.hypot(a[1] - x, (a[2] - y) * 2) <= Math.hypot(b[1] - x, (b[2] - y) * 2) ? a : b))[0];

/** "3. Marks on the body": tap the part of the car, tap the kind of damage. No pop-ups. */
export function BodyMarks({ marks, onChange }: { marks: Mark[]; onChange: (m: Mark[]) => void }) {
  const tr = useT();
  const [part, setPart] = useState<[string, number, number] | null>(null);
  const [note, setNote] = useState(""); const [other, setOther] = useState("");
  const renumber = (m: Mark[]) => m.map((x, i) => ({ ...x, n: i + 1 }));
  const tap = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * 100), y = Math.round(((e.clientY - r.top) / r.height) * 100);
    setPart([nearestPart(x, y), x, y]);
  };
  const add = (kind: string) => {
    if (!part) return;
    const [place, x, y] = part;
    onChange([...marks, { n: marks.length + 1, side: "front", x, y, place: place.slice(0, 80), note: (note.trim() || kind).slice(0, 200), kind }]);
    setPart(null); setNote("");
  };
  return (
    <div className="flex flex-wrap items-start gap-5">
      <div className="flex flex-none flex-col items-center gap-2 rounded-2xl border border-line bg-[#faf8f4] p-4">
        <span className="text-xs font-[650] uppercase tracking-[.06em] text-ink-2">{tr("Front")}</span>
        <svg width="220" viewBox="0 0 200 400" className="block max-w-full cursor-crosshair" role="img" aria-label={tr("Top view of the car with numbered damage marks")} onClick={tap}>
          <g fill="#fff" stroke="#17140f" strokeWidth="2.5" strokeLinejoin="round"><rect x="38" y="82" width="14" height="52" rx="5" fill="#3b362f" /><rect x="148" y="82" width="14" height="52" rx="5" fill="#3b362f" /><rect x="38" y="272" width="14" height="52" rx="5" fill="#3b362f" /><rect x="148" y="272" width="14" height="52" rx="5" fill="#3b362f" /><path d="M60 34 Q100 16 140 34 L152 118 L152 300 L142 372 Q100 388 58 372 L48 300 L48 118 Z" /></g>
          <g fill="#f2efe8" stroke="#17140f" strokeWidth="2" strokeLinejoin="round"><path d="M66 124 Q100 112 134 124 L130 166 L70 166 Z" /><rect x="70" y="166" width="60" height="96" rx="6" fill="#fff" /><path d="M70 262 L130 262 L134 296 Q100 306 66 296 Z" /></g>
          <path d="M60 52 Q100 40 140 52M62 352 Q100 364 138 352" fill="none" stroke="#17140f" strokeWidth="2" />
          {marks.map((m) => <g key={m.n}><circle cx={m.x * 2} cy={m.y * 4} r="11" fill="#b42318" stroke="#fff" strokeWidth="2" /><text x={m.x * 2} y={m.y * 4 + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">{m.n}</text></g>)}
          {part && <circle cx={part[1] * 2} cy={part[2] * 4} r="11" fill="#c2410c" fillOpacity=".5" stroke="#c2410c" strokeWidth="2" />}
        </svg>
        <span className="text-xs font-[650] uppercase tracking-[.06em] text-ink-2">{tr("Back")}</span>
        <span className="text-[13px] text-ink-2">{tr("The nearest part is named for you.")}</span>
      </div>
      <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-3">
        {part ? (
          <div className="flex flex-col gap-2.5 rounded-2xl border-2 border-[#c2410c] p-3.5">
            <span className="text-[17px] font-bold">{tr("{a}: what is wrong?", { a: tr(part[0]) })}</span>
            <input aria-label={tr("Short note")} className={FIELD_INPUT} value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("Optional note, e.g. 8 cm long")} maxLength={200} />
            <div className="flex flex-wrap gap-2">{[...KINDS.filter((k) => k !== "Other"), tk("Broken"), tk("Other")].map((k) => <button key={k} type="button" onClick={() => add(k)} className="min-h-11 cursor-pointer rounded-xl border-0 bg-ink px-4 text-sm font-bold text-white">{tr(k)}</button>)}</div>
          </div>
        ) : <span className="rounded-2xl bg-[#f2efe8] p-3.5 text-sm font-semibold">{tr("Tap the car where it is damaged.")}</span>}
        <ol aria-label={tr("Marks list")} className="m-0 flex list-none flex-col gap-2 p-0">
          {marks.map((m, i) => (
            <li key={i} className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-3 py-1.5">
              <span className="grid size-6 flex-none place-items-center rounded-full bg-[#b42318] text-xs font-bold text-white">{m.n}</span>
              <span className="flex min-w-0 flex-1 flex-col"><span className="text-sm font-[650]">{tr(m.place)}</span><span className="text-[13px] text-ink-2">{tr(m.note)}</span></span>
              <Chip tone="received">{tr(m.kind)}</Chip>
              <button type="button" aria-label={tr("Remove mark {a}", { a: m.n })} className="min-h-8 min-w-8 text-bad" onClick={() => onChange(renumber(marks.filter((_, x) => x !== i)))}>×</button>
            </li>
          ))}
          {marks.length === 0 && <li className="text-sm text-ink-2">{tr("No marks yet.")}</li>}
        </ol>
        <div className="flex gap-2">
          <input aria-label={tr("Another place")} className={FIELD_INPUT} value={other} onChange={(e) => setOther(e.target.value)} placeholder={tr("Another place, e.g. side mirror")} maxLength={80} />
          <button type="button" disabled={!other.trim()} onClick={() => { setPart([other.trim(), 50, 50]); setOther(""); }} className={btnClass("secondary")}><Ico d={ICON.plus} />{tr("Add")}</button>
        </div>
        <span className={HINT}>{tr("These marks are printed on the job card.")}</span>
      </div>
    </div>
  );
}

/** Board "4. Photos": 8 slots, kept here as small pictures until the job is created. */
export function PhotoSlots({ photos, onChange }: { photos: Record<string, string>; onChange: (p: Record<string, string>) => void }) {
  const tr = useT();
  return (
    <div className="grid gap-2.5 grid-cols-[repeat(auto-fill,minmax(min(150px,100%),1fr))]">
      {PHOTO_SLOTS.map((s, i) => photos[s] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <div key={s} className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[#d4cec2] bg-[#e9e5dc]"><img src={photos[s]} alt={tr(s)} className="size-full object-cover" /><span className="absolute bottom-2 left-2 rounded-md bg-white px-2 py-0.5 text-xs font-[650]">{i + 1} {tr(s)}</span><button type="button" aria-label={tr("Remove photo {a}", { a: tr(s) })} className="kx-x absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-white text-bad" onClick={() => { const { [s]: _gone, ...rest } = photos; void _gone; onChange(rest); }}>×</button></div>
      ) : (
        <PhotoPick key={s} label={tr("Take photo: {a} {b}", { a: i + 1, b: tr(s) })} onData={(d) => onChange({ ...photos, [s]: d })} className="flex aspect-[4/3] min-h-16 flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-[#b8b1a3] bg-[#faf8f4] text-[13px] font-semibold text-ink-2"><Ico d={ICON.camera} />{i + 1} {s.startsWith("Extra") ? tr("Add photo") : tr(s)}</PhotoPick>
      ))}
    </div>
  );
}

export function Belongings({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const tr = useT();
  const [own, setOwn] = useState("");
  const addOwn = () => { const t = own.trim(); if (t && !value.includes(t)) onChange([...value, t]); setOwn(""); };
  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid gap-2.5 grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))]">
        {[...BELONGINGS, ...value.filter((x) => !BELONGINGS.includes(x))].map((b) => <label key={b} className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-3.5 text-[15px]"><input type="checkbox" className="size-5" checked={value.includes(b)} onChange={() => onChange(value.includes(b) ? value.filter((x) => x !== b) : [...value, b])} />{tr(b)}</label>)}
      </div>
      <div className="flex gap-2">
        <input aria-label={tr("Something else left in the car")} className={FIELD_INPUT} value={own} maxLength={80} placeholder={tr("Something else, e.g. sunglasses, child seat")} onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addOwn(); } }} />
        <button type="button" disabled={!own.trim()} onClick={addOwn} className={btnClass("secondary")}><Ico d={ICON.plus} />{tr("Add")}</button>
      </div>
    </div>
  );
}

export interface Signature { name: string; strokes: number[][][] }
/** The server takes at most 40 strokes of 600 points each. Long strokes are thinned, keeping both ends. */
export const capStrokes = (s: number[][][]) => s.slice(0, 40).map((pts) => (pts.length <= 600 ? pts : Array.from({ length: 600 }, (_, i) => pts[Math.round((i * (pts.length - 1)) / 599)]!)));
/** Board "Customer signature": sign with a finger. Saved with the job once it is created. */
export function SignPad({ name, value, onChange }: { name: string; value: Signature | null; onChange: (s: Signature | null) => void }) {
  const tr = useT();
  const ref = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<number[][][]>([]); const drawing = useRef(false);
  const [typed, setN] = useState<string | null>(null);
  const n = typed ?? name; // the customer name is often typed after this box first appears
  const [inked, setInked] = useState(false);
  useEffect(() => { const x = ref.current!.getContext("2d")!; x.lineWidth = 2; x.lineCap = "round"; }, []);
  const pt = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * 300), Math.round(((e.clientY - r.top) / r.height) * 120)]; };
  if (value) return <div className="flex items-center gap-2 rounded-xl bg-[#e8f7ee] p-3 text-[15px] font-semibold text-[#135c32]"><Ico d={ICON.check} />{tr("Signed by")} {value.name}<button type="button" className="ml-auto text-sm underline" onClick={() => onChange(null)}>{tr("Sign again")}</button></div>;
  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative"><canvas ref={ref} width={300} height={120} aria-label={tr("Customer signs here with a finger")} className="h-[120px] w-full touch-none rounded-xl border-[1.5px] border-dashed border-[#b8b1a3] bg-[#faf8f4]"
        onPointerDown={(e) => { drawing.current = true; setInked(true); const p = pt(e); strokes.current.push([p]); const x = ref.current!.getContext("2d")!; x.beginPath(); x.moveTo(p[0]!, p[1]!); }}
        onPointerMove={(e) => { if (!drawing.current) return; const p = pt(e); strokes.current.at(-1)!.push(p); const x = ref.current!.getContext("2d")!; x.lineTo(p[0]!, p[1]!); x.stroke(); }}
        onPointerUp={() => { drawing.current = false; }} />{!inked && <span className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-ink-2">{tr("Customer signs here with a finger")}</span>}</div>
      <input className={FIELD_INPUT} aria-label={tr("Customer name")} value={n} onChange={(e) => setN(e.target.value)} />
      <div className="flex gap-2">
        <Btn kind="secondary" type="button" onClick={() => { strokes.current = []; setInked(false); ref.current!.getContext("2d")!.clearRect(0, 0, 300, 120); }}>{tr("Clear")}</Btn>
        <Btn type="button" onClick={() => { if (strokes.current.some((s) => s.length > 1)) onChange({ name: n.trim() || name.trim() || "Customer", strokes: capStrokes(strokes.current) }); }}>{tr("Save signature")}</Btn>
      </div>
      <span className={HINT}>{tr("By signing, the customer agrees the marks, photos and belongings above are correct.")}</span>
    </div>
  );
}

type Rec = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; start(): void; stop(): void };
const VOICE_ERRORS: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Click the lock icon next to the address, allow Microphone, then try again.",
  "service-not-allowed": "This browser does not allow voice typing. Use Chrome, or type it in the box.",
  "audio-capture": "No microphone was found on this device.",
  network: "Voice typing needs internet and did not get through. It works in Chrome; other browsers may block it.",
  "no-speech": "Nothing was heard. Try again, closer to the microphone.",
};
/** Voice note: speak (Hindi) or type. Only the words are kept, never the sound (DPDP: text only). */
export function VoiceNote({ value, onChange }: { value: string; onChange: (t: string) => void }) {
  const tr = useT();
  const [rec, setRec] = useState(false); const [msg, setMsg] = useState("");
  const r = useRef<Rec | null>(null);
  const toggle = async () => {
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (rec) { r.current?.stop(); return; }
    if (!C) { setMsg(tr("This browser cannot listen. Type it in the box instead.")); return; }
    if (navigator.mediaDevices?.getUserMedia) {
      setMsg(tr("If the browser asks for the microphone, click Allow."));
      try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((t) => t.stop()); }
      catch (e) { setMsg(VOICE_ERRORS[(e as Error).name === "NotFoundError" ? "audio-capture" : "not-allowed"]!); return; }
    }
    const x = new C(); x.lang = "hi-IN"; x.continuous = true; x.interimResults = true; const before = value; let heard = ""; let failed = false;
    x.onresult = (e) => { let t = ""; for (let i = 0; i < e.results.length; i++) t += e.results[i]![0]!.transcript + " "; heard = t.trim(); onChange(before ? `${before} ${heard}` : heard); };
    x.onerror = (e) => { failed = true; setMsg((VOICE_ERRORS[e.error] ? tr(VOICE_ERRORS[e.error]!) : undefined) ?? tr("Voice typing stopped. Type it in the box instead.")); };
    x.onend = () => { setRec(false); if (!heard && !failed) setMsg(tr("Nothing was heard. Try again.")); };
    r.current = x; setMsg("");
    try { x.start(); setRec(true); } catch { setMsg(tr("Voice typing could not start. Try again.")); }
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line px-3.5 py-2">
        <button type="button" aria-label={rec ? tr("Stop recording") : tr("Record a voice note")} aria-pressed={rec} onClick={toggle} className="grid size-11 place-items-center rounded-full border-0 bg-[#17140f] text-[#faf8f4]"><Ico d={rec ? ICON.check : ICON.mic} /></button>
        <span className="text-sm font-[650]">{rec ? tr("Listening…") : tr("Voice note")}</span>
        <span className={HINT}>{tr("Tap to record, tap again to stop. The words are written down; the sound is not kept.")}</span>
      </div>
      <input aria-label={tr("Voice note, written down")} className={FIELD_INPUT} value={value} onChange={(e) => onChange(e.target.value)} placeholder={tr("What was said, in Hindi or English")} />
      {msg && <span role="alert" className="text-[13px] font-semibold text-bad">{msg}</span>}
    </div>
  );
}
