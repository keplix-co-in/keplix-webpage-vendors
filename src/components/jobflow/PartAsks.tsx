"use client";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useT } from "@/lib/i18n";
import { api, type JobLine } from "@/lib/api";
import { steps } from "@/lib/steps";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { ErrorNote } from "@/components/ui";
import { Btn, FIELD_INPUT } from "@/components/work";

/** Parts the mechanic asked for. Shown only to people who may set prices (the server checks jobs.prices again). */
export function PartAsks({ jobId, asks, onDone }: { jobId: string; asks: JobLine[]; onDone: () => void }) {
  const tr = useT();
  if (!asks.length) return null;
  return (
    <ul aria-label={tr("Parts asked for")} className="m-0 flex list-none flex-col gap-2.5 p-0">
      {asks.map((l) => <Ask key={l.id} jobId={jobId} line={l} onDone={onDone} />)}
    </ul>
  );
}

function Ask({ jobId, line, onDone }: { jobId: string; line: JobLine; onDone: () => void }) {
  const tr = useT();
  const [price, setPrice] = useState(""); const [bad, setBad] = useState("");
  const approve = useMutation({
    mutationFn: async (v: { unitPaise: number; yes: boolean }) => {
      await api.updateLine(jobId, line.id, { unitPaise: v.unitPaise });
      if (v.yes) await steps.approveByCall(jobId, [line.id]);
    },
    onSettled: onDone,
  });
  const reject = useMutation({ mutationFn: () => api.deleteLine(jobId, line.id, "Part request rejected"), onSuccess: onDone });
  const busy = approve.isPending || reject.isPending;
  const run = (yes: boolean) => {
    const unitPaise = rupeesToPaise(price);
    if (!unitPaise) { setBad(tr("Enter a price more than 0.")); return; }
    setBad("");
    if (yes && !window.confirm(tr("Did the customer agree to {a} for {b}? It will be added to the bill.", { a: line.name, b: formatPaise(Math.round(line.qty * unitPaise)) }))) return;
    approve.mutate({ unitPaise, yes });
  };
  return (
    <li className="flex flex-col gap-2.5 rounded-xl border border-[#e8c26a] bg-[#fff8e6] p-4">
      <span className="text-[13px] font-semibold text-[#7a4b05]">{tr("Asked by the mechanic")}</span>
      <b className="text-[17px]">{line.name}{line.qty !== 1 ? ` × ${line.qty}` : ""}</b>
      <label className="flex max-w-[200px] flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">{tr("Price (₹)")}</span>
        <input aria-label={tr("Price for {a}", { a: line.name })} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className={FIELD_INPUT} /></label>
      {bad && <span role="alert" className="text-[13px] text-bad">{bad}</span>}
      <ErrorNote error={approve.error ?? reject.error} />
      <div className="flex flex-wrap gap-2.5">
        <Btn type="button" disabled={busy} onClick={() => run(true)}>{tr("Approve part")}</Btn>
        <Btn type="button" kind="secondary" disabled={busy} onClick={() => run(false)}>{tr("Save price, ask the customer")}</Btn>
        <Btn type="button" kind="secondary" disabled={busy} onClick={() => { if (window.confirm(tr("Reject {a}?", { a: line.name }))) reject.mutate(); }}>{tr("Reject")}</Btn>
      </div>
    </li>
  );
}
