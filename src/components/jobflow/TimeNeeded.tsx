"use client";
import { useT } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ErrorNote } from "@/components/ui";
import { FIELD_INPUT } from "@/components/work";

const QUICK: [string, number][] = [["1 h", 1], ["2 h", 2], ["4 h", 4], ["Full day", 9]];
const chip = "min-h-11 cursor-pointer rounded-xl border px-4 text-sm font-semibold disabled:cursor-default disabled:opacity-50";

/** Hours the counter expects the job to take. The mechanic workload card adds these up; empty counts as labour quantity or 2 h. */
export function TimeNeeded({ jobId, value, canEdit }: { jobId: string; value?: number | null; canEdit: boolean }) {
  const tr = useT();
  const qc = useQueryClient();
  const [typed, setTyped] = useState("");
  const save = useMutation({
    mutationFn: (h: number | null) => api.updateJob(jobId, { estHours: h }),
    onSuccess: () => { setTyped(""); for (const k of ["job", "job-checkin", "workload"]) void qc.invalidateQueries({ queryKey: [k] }); },
  });
  const hours = Number(typed);
  return (
    <section aria-label={tr("Time needed")} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4">
      <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Time needed")}</h2>
      <p className="m-0 text-[15px]">{value ? <>{tr("This job should take")} <b>{value} h</b>.</> : <span className="text-muted">{tr("Not set. The workload card is guessing.")}</span>}</p>
      {canEdit && (
        <div className="flex flex-wrap items-center gap-2">
          {QUICK.map(([label, h]) => <button key={h} type="button" aria-pressed={value === h} disabled={save.isPending} onClick={() => save.mutate(h)} className={`${chip} ${value === h ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink"}`}>{tr(label)}</button>)}
          <input aria-label={tr("Other number of hours")} inputMode="decimal" placeholder={tr("Hours")} value={typed} onChange={(e) => setTyped(e.target.value)} className={`${FIELD_INPUT} !w-24`} />
          <button type="button" disabled={save.isPending || !(hours >= 0.5 && hours <= 200)} onClick={() => save.mutate(hours)} className={`${chip} border-line-strong bg-white text-ink`}>{tr("Set")}</button>
        </div>
      )}
      <ErrorNote error={save.error} />
    </section>
  );
}
