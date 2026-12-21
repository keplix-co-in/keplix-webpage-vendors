"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type CashDay } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { ErrorNote } from "@/components/ui";
import { Btn, FIELD_INPUT, Section } from "@/components/work";

const KINDS = [["opening", tk("Opening cash in the drawer")], ["owner_in", tk("I put money in")], ["owner_out", tk("I took money out")]] as const;

/** Owner's own cash entries for one day. Needs cash.close (the owner has it); the server refuses a closed day. */
export function CashAdjust({ date, day }: { date: string; day: CashDay }) {
  const tr = useT();
  const can = useCan(); const qc = useQueryClient();
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("owner_in"); const [amt, setAmt] = useState(""); const [note, setNote] = useState("");
  const paise = rupeesToPaise(amt);
  const add = useMutation({
    mutationFn: () => api.addCashAdjustment({ kind, amountPaise: paise ?? 0, date, ...(note.trim() ? { note: note.trim() } : {}) }),
    onSuccess: () => { setAmt(""); setNote(""); void qc.invalidateQueries({ queryKey: ["cash"] }); void qc.invalidateQueries({ queryKey: ["daybook"] }); },
  });
  const list = day.adjustments ?? [];
  if (!can("cash.close") && list.length === 0) return null;
  const label = (k: string) => KINDS.find((x) => x[0] === k)?.[1] ?? k;
  return (
    <Section id="s-adj" title={tr("Your own cash entries")} className="p-5">
      {list.map((a) => <div key={a.id} className="flex justify-between gap-3 border-b border-[#f0ece4] py-2 text-[15px]"><span className="flex flex-col"><span className="font-semibold">{tr(label(a.kind))}</span>{a.note && <span className="text-[13px] text-muted">{a.note}</span>}</span><span className={`tabular-nums ${a.kind === "owner_out" ? "text-bad" : ""}`}>{a.kind === "owner_out" ? "− " : "+ "}{formatPaise(a.amountPaise)}</span></div>)}
      {list.length === 0 && <p className="m-0 text-sm text-ink-2">{tr("Nothing entered for this day.")}</p>}
      {can("cash.close") && !day.closing && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1"><label htmlFor="adj-kind" className="text-[13px] font-semibold text-ink-2">{tr("What happened")}</label>
            <select id="adj-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={FIELD_INPUT}>{KINDS.map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}</select></div>
          <div className="flex flex-col gap-1"><label htmlFor="adj-amt" className="text-[13px] font-semibold text-ink-2">{tr("Amount (₹)")}</label><input id="adj-amt" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} className={FIELD_INPUT} /></div>
          <div className="flex min-w-[180px] flex-1 flex-col gap-1"><label htmlFor="adj-note" className="text-[13px] font-semibold text-ink-2">{tr("Note (optional)")}</label><input id="adj-note" value={note} onChange={(e) => setNote(e.target.value)} className={FIELD_INPUT} /></div>
          <Btn disabled={paise === null || paise <= 0 || add.isPending} onClick={() => add.mutate()}>{add.isPending ? tr("Saving…") : tr("Add")}</Btn>
        </div>
      )}
      {can("cash.close") && day.closing && <p className="m-0 text-[13px] text-ink-2">{tr("This day is closed, so it cannot change. Add the entry on today’s date instead.")}</p>}
      <ErrorNote error={add.error} />
    </Section>
  );
}
