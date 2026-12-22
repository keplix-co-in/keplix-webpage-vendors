"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { team2, type PayRow } from "@/lib/team2";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { Button, ErrorNote } from "@/components/ui";

const MODES = [["cash", tk("Cash")], ["upi", tk("UPI")], ["bank", tk("Bank transfer")]] as const;

/** Give a staff member an advance (owner only; the server refuses anyone else). It comes off their salary this month. */
export function StaffAdvance({ rows, month }: { rows: PayRow[]; month: string }) {
  const tr = useT();
  const qc = useQueryClient();
  const [who, setWho] = useState(""); const [amt, setAmt] = useState(""); const [mode, setMode] = useState<"cash" | "upi" | "bank">("cash"); const [note, setNote] = useState(""); const [done, setDone] = useState("");
  const paise = rupeesToPaise(amt);
  const add = useMutation({
    mutationFn: () => team2.addAdvance({ membershipId: who, amountPaise: paise ?? 0, mode, deductMonth: month, ...(note.trim() ? { note: note.trim() } : {}) }),
    onSuccess: () => { setDone(tr("{a} given to {b}.", { a: formatPaise(paise ?? 0), b: rows.find((r) => r.membershipId === who)?.name ?? tr("staff") })); setAmt(""); setNote(""); void qc.invalidateQueries({ queryKey: ["payroll"] }); void qc.invalidateQueries({ queryKey: ["expenses"] }); void qc.invalidateQueries({ queryKey: ["cash"] }); },
  });
  const input = "h-11 rounded-[10px] border border-line-strong bg-white px-3 text-[15px]";
  return (
    <section aria-label={tr("Give an advance")} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4">
      <h2 className="m-0 font-sans text-[17px] font-[650]">{tr("Give an advance")}</h2>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-2">{tr("Who")}<select value={who} onChange={(e) => { setWho(e.target.value); setDone(""); }} className={input}><option value="">{tr("Choose a person")}</option>{rows.map((r) => <option key={r.membershipId} value={r.membershipId}>{r.name}</option>)}</select></label>
        <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-2">{tr("Amount (₹)")}<input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} className={input} /></label>
        <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-2">{tr("Given by")}<select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} className={input}>{MODES.map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}</select></label>
        <label className="flex min-w-[160px] flex-1 flex-col gap-1 text-[13px] font-semibold text-ink-2">{tr("Note (optional)")}<input value={note} onChange={(e) => setNote(e.target.value)} className={input} /></label>
        <Button disabled={!who || paise === null || paise <= 0 || add.isPending} onClick={() => add.mutate()}>{add.isPending ? tr("Saving…") : tr("Give advance")}</Button>
      </div>
      <span className="text-[13px] text-muted">{tr("It is cut from this month's salary and counted as money paid out.")}</span>
      {done && <span role="status" className="text-sm font-semibold text-ok">{done}</span>}
      <ErrorNote error={add.error} />
    </section>
  );
}
