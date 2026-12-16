"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ErrorNote } from "@/components/ui";
import { FIELD_INPUT } from "@/components/work";
import { steps } from "@/lib/steps";
import type { JobLine } from "@/lib/api";

const BTN = "min-h-10 cursor-pointer rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold text-ink disabled:cursor-default disabled:opacity-50";

/** A stock part on a job: take it off the shelf (and say who did), or put it back. Stock moves on the server. */
export function PartTaken({ jobId, line, people, defaultPerson, locked }: { jobId: string; line: JobLine; people?: { id: string; name: string }[]; defaultPerson?: string | null; locked?: boolean }) {
  const qc = useQueryClient();
  const [who, setWho] = useState("");
  const move = useMutation({
    mutationFn: () => (line.takenAt ? steps.returnPart(jobId, line.id) : steps.takePart(jobId, line.id, who || defaultPerson || undefined)),
    onSuccess: () => { for (const k of ["job", "parts", "part"]) void qc.invalidateQueries({ queryKey: [k] }); },
  });
  return (
    <span className="flex flex-wrap items-center gap-2 text-[13px] font-medium">
      {line.takenAt ? <span className="font-semibold text-[#135c32]">Taken by {line.takenBy ?? "staff"}</span> : null}
      {!locked && !line.takenAt && !!people?.length && (
        <select aria-label={`Who took ${line.name}`} value={who || defaultPerson || ""} onChange={(e) => setWho(e.target.value)} className={`${FIELD_INPUT} !min-h-10 !w-auto !py-1 !text-sm`}>
          {!defaultPerson && <option value="">Me</option>}
          {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      )}
      {!locked && <button type="button" disabled={move.isPending} onClick={() => move.mutate()} className={BTN}>{line.takenAt ? "Returned" : "Part taken"}</button>}
      <ErrorNote error={move.error} />
    </span>
  );
}
