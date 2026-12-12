"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { ErrorNote } from "@/components/ui";
import { Btn, FIELD_LABEL, FIELD_TEXTAREA } from "@/components/work";
import { Note, Pill } from "@/components/work/crm";

export interface MsgEvent { key: string; name: string; when: string; on: boolean; en: string; hi: string }
const SAMPLE: Record<string, string> = { name: "Neha", plate: "HR 26 EB 1092", car: "Hyundai Creta", amount: "₹4,484", link: "keplix.in/e/9xk2", garage: "Sharma Auto Works" };
export const preview = (t: string) => t.replace(/\{(\w+)\}/g, (m, k) => SAMPLE[k] ?? m);

/** Edit one WhatsApp message: language, text, variables, and what the customer will see. The text is saved on our server and sent as a click-to-send link. */
export function TemplateEditor({ ev, canEdit, onSaved }: { ev: MsgEvent; canEdit: boolean; onSaved?: () => void }) {
  const qc = useQueryClient();
  const [lang, setLang] = useState<"hi" | "en">("en"); const [text, setText] = useState({ en: ev.en, hi: ev.hi }); const [saved, setSaved] = useState(false);
  const save = useMutation({ mutationFn: () => apiC.saveMessages([{ key: ev.key, en: text.en, hi: text.hi }]), onSuccess: () => { setSaved(true); void qc.invalidateQueries({ queryKey: ["crm"] }); onSaved?.(); } });
  const body = text[lang]; const tooLong = body.length > 1024;
  return (
    <div className="flex flex-wrap items-start gap-5">
      <div className="flex min-w-[min(320px,100%)] flex-[1_1_320px] flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3"><h2 className="m-0 text-[17px] font-[650]">{ev.name}</h2>
          <div role="group" aria-label="Language" className="flex gap-1 rounded-xl bg-[#efece5] p-1">{(["hi", "en"] as const).map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${lang === l ? "bg-white" : "text-ink-2"}`}>{l === "hi" ? "Hindi" : "English"}</button>)}</div></div>
        <label htmlFor={`tpl-${ev.key}`} className={FIELD_LABEL}>Message text</label>
        <textarea id={`tpl-${ev.key}`} rows={6} disabled={!canEdit} value={body} onChange={(e) => { setSaved(false); setText({ ...text, [lang]: e.target.value }); }} className={`${FIELD_TEXTAREA} ${tooLong ? "!border-bad" : ""}`} />
        <span className={`text-[13px] ${tooLong ? "text-bad" : "text-muted"}`}>{body.length} of 1,024 characters. Variables are filled in for each customer.</span>
        <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Tap to add into the text</span>
          <div className="flex flex-wrap gap-2">{["{name}", "{plate}", "{car}", "{amount}", "{link}", "{garage}"].map((v) => <button key={v} type="button" disabled={!canEdit} onClick={() => setText({ ...text, [lang]: `${body} ${v}` })} className="rounded-lg border border-line-strong bg-white px-2.5 py-1 font-mono text-sm disabled:opacity-50">{v}</button>)}</div></div>
        <div className="flex items-center gap-2"><Pill tone="green">No approval needed</Pill><span className="text-[13px] text-muted">Sent from your own WhatsApp, so WhatsApp does not check the words.</span></div>
        <ErrorNote error={save.error} />
        {saved && <Note>Saved.</Note>}
        {canEdit ? <div><Btn disabled={save.isPending || tooLong || !body.trim()} onClick={() => save.mutate()}>Save message</Btn></div> : <span className="text-sm text-ink-2">Only the Owner can change messages.</span>}
      </div>
      <div className="flex min-w-[min(300px,100%)] flex-[1_1_300px] flex-col gap-2">
        <span className={FIELD_LABEL}>What the customer sees</span>
        <div className="rounded-2xl bg-[#e9e4d8] p-4"><div className="max-w-[300px] whitespace-pre-wrap rounded-xl rounded-tl-sm bg-white p-3 text-sm leading-relaxed shadow-sm"><div className="mb-1 text-xs font-semibold text-[#15803d]">{SAMPLE.garage}</div>{preview(body)}</div></div>
        <span className="text-[13px] text-muted">The preview uses Neha Gupta’s Creta as the example.</span>
      </div>
    </div>
  );
}
