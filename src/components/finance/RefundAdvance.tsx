"use client";
import { useT } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type PayMethod } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { ErrorNote } from "@/components/ui";
import { Btn, FIELD_INPUT } from "@/components/work";

/**
 * Give back advance money that no bill used. Only people who can record payments see it (payments.record, server-checked),
 * and only when the job still holds unused advance. The amount cannot be more than that.
 */
export function RefundAdvance({ jobId, unappliedPaise }: { jobId: string; unappliedPaise?: number }) {
  const tr = useT();
  const can = useCan(); const qc = useQueryClient();
  const [open, setOpen] = useState(false); const [amt, setAmt] = useState(""); const [method, setMethod] = useState<PayMethod>("cash"); const [note, setNote] = useState("");
  const left = unappliedPaise ?? 0;
  const paise = rupeesToPaise(amt);
  const bad = paise === null || paise <= 0 || paise > left;
  const go = useMutation({
    mutationFn: () => api.refundAdvance(jobId, { amountPaise: paise ?? 0, method, ...(note.trim() ? { note: note.trim() } : {}) }),
    onSuccess: () => { setOpen(false); setAmt(""); setNote(""); void qc.invalidateQueries({ queryKey: ["job", jobId] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); void qc.invalidateQueries({ queryKey: ["cash"] }); void qc.invalidateQueries({ queryKey: ["daybook"] }); },
  });
  if (!can("payments.record") || left <= 0) return null;
  return (
    <section aria-label={tr("Advance money")} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[15px]">{tr("Advance not used on a bill:")} <b className="tabular-nums">{formatPaise(left)}</b></span>
        {!open && <Btn kind="secondary" onClick={() => { setOpen(true); setAmt(String(left / 100)); }}>{tr("Give advance back")}</Btn>}
      </div>
      {open && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1"><label htmlFor="ra-amt" className="text-[13px] font-semibold text-ink-2">{tr("Amount to give back (₹)")}</label><input id="ra-amt" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} className={FIELD_INPUT} /></div>
          <div className="flex flex-col gap-1"><label htmlFor="ra-mode" className="text-[13px] font-semibold text-ink-2">{tr("Given back by")}</label>
            <select id="ra-mode" value={method} onChange={(e) => setMethod(e.target.value as PayMethod)} className={FIELD_INPUT}><option value="cash">{tr("Cash")}</option><option value="upi">{tr("UPI")}</option><option value="bank">{tr("Bank")}</option><option value="card">{tr("Card")}</option></select></div>
          <div className="flex min-w-[180px] flex-1 flex-col gap-1"><label htmlFor="ra-note" className="text-[13px] font-semibold text-ink-2">{tr("Note (optional)")}</label><input id="ra-note" value={note} onChange={(e) => setNote(e.target.value)} className={FIELD_INPUT} /></div>
          <Btn disabled={bad || go.isPending} onClick={() => go.mutate()}>{go.isPending ? tr("Saving…") : tr("Give back")}</Btn>
          <Btn kind="secondary" onClick={() => setOpen(false)}>{tr("Cancel")}</Btn>
        </div>
      )}
      {open && paise !== null && paise > left && <span role="alert" className="text-[13px] text-bad">{tr("That is more than the {a} left.", { a: formatPaise(left) })}</span>}
      <ErrorNote error={go.error} />
    </section>
  );
}
