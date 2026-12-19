"use client";
import { useT } from "@/lib/i18n";
import { useState } from "react";
import { FIELD_INPUT } from "@/components/work";

/** The customer has already seen this part, so the garage writes why it is coming off. It goes into the part's history. */
export function RemoveReason({ name, busy, onSave, onKeep }: { name: string; busy?: boolean; onSave: (reason: string) => void; onKeep: () => void }) {
  const tr = useT();
  const [reason, setReason] = useState("");
  return (
    <form className="flex flex-col gap-2 rounded-lg bg-[#fdf0c8] p-3" onSubmit={(e) => { e.preventDefault(); onSave(reason.trim()); }}>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-[#7a4b05]">{tr("Why is")} {name} {tr("being removed? It goes back to stock.")}
        <input aria-label={tr("Reason for removing")} required minLength={3} maxLength={200} autoFocus placeholder={tr("e.g. Customer does not want it")} value={reason} onChange={(e) => setReason(e.target.value)} className={FIELD_INPUT} />
      </label>
      <span className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy || reason.trim().length < 3} className="min-h-10 cursor-pointer rounded-lg border-0 bg-bad px-3 text-sm font-semibold text-white disabled:opacity-50">{tr("Put back and remove")}</button>
        <button type="button" onClick={onKeep} className="min-h-10 cursor-pointer rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold text-ink">{tr("Keep it")}</button>
      </span>
    </form>
  );
}
