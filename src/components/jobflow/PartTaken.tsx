"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ErrorNote } from "@/components/ui";
import { steps } from "@/lib/steps";
import type { JobLine } from "@/lib/api";

const BTN = "min-h-10 cursor-pointer rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold text-ink disabled:cursor-default disabled:opacity-50";

/** A stock part on a job: take it off the shelf or put it back. The server records it for the job's mechanic. Stock moves on the server. */
export function PartTaken({ jobId, line, mechanic, locked }: { jobId: string; line: JobLine; mechanic?: string | null; locked?: boolean }) {
  const qc = useQueryClient();
  const move = useMutation({
    mutationFn: () => (line.takenAt ? steps.returnPart(jobId, line.id) : steps.takePart(jobId, line.id)),
    onSuccess: () => { for (const k of ["job", "parts", "part"]) void qc.invalidateQueries({ queryKey: [k] }); },
  });
  return (
    <span className="flex flex-wrap items-center gap-2 text-[13px] font-medium">
      {line.takenAt ? <span className="font-semibold text-[#135c32]">Given to {line.takenBy ?? "staff"} from stock</span> : <span className="text-ink-2">Still on the shelf</span>}
      {!locked && <button type="button" disabled={move.isPending} onClick={() => move.mutate()} className={BTN}>{line.takenAt ? "Put back" : mechanic ? `Give to ${mechanic}` : "Take from stock"}</button>}
      <ErrorNote error={move.error} />
    </span>
  );
}
