"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { ErrorNote, Loading } from "@/components/ui";
import { Chip, Plate, carName, jobNo } from "@/components/work";
import { STEP_LABELS, STEP_ROUTES, steps, type J } from "@/lib/steps";

/** The 9-step bar: New job, Check-in, Health check, Estimate, Work, Extra work, QC, Handover, Bill. Every step is a link. */
export function JobSteps({ jobId, active }: { jobId: string; active?: string }) {
  const q = useQuery({ queryKey: ["job-steps", jobId], queryFn: () => steps.steps(jobId) });
  const list: { key: string; state: string; current: boolean }[] = q.data?.steps ?? Object.keys(STEP_LABELS).map((key) => ({ key, state: "todo", current: false }));
  const billId = q.data?.flags?.billId as string | null | undefined;
  // Board JobSteps: a full-width strip between the top bar and the page, so it renders into the shell's slot.
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => { setSlot(document.getElementById("step-slot")); }, []);
  const bar = (
    <nav aria-label="Job steps" className="w-full overflow-x-auto border-b border-line bg-white px-4 py-2.5 md:px-8">
      <ol className="m-0 flex min-w-max list-none items-center gap-1.5 p-0">
        <li className="pr-2 text-xs font-[650] uppercase tracking-[.08em] text-ink-2">Job steps</li>
        {list.map((s, i) => {
          const on = s.key === active || (!active && s.current);
          const done = s.state === "done";
          const href = s.key === "bill" && billId ? `/app/bills/${billId}` : STEP_ROUTES[s.key]!(jobId);
          return (
            <li key={s.key} className="flex items-center gap-1.5">
              <Link href={href} aria-current={on ? "step" : undefined} className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-[13px] no-underline ${on ? "border-[#c2410c] bg-[#c2410c] font-[650] text-white" : "border-line-strong bg-white font-medium text-ink"}`}>
                <span className="grid size-5 place-items-center rounded-full text-[11px] font-bold" style={{ background: on ? "#fff" : done ? "#d8f3e1" : s.state === "blocked" ? "#fde0dc" : "#efece5", color: on ? "#c2410c" : done ? "#135c32" : s.state === "blocked" ? "#9b1c1c" : "#4a443b" }}>{i + 1}</span>
                {STEP_LABELS[s.key]}{s.state === "blocked" ? " (paused)" : ""}
              </Link>
              {i < list.length - 1 && <span aria-hidden className="text-[#b3ab9e]">›</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
  return slot ? createPortal(bar, slot) : bar;
}

/** Common header of every job-step page: back link, plate, title, chip, subtitle, actions, then the 9-step bar. */
export function StepHeader({ job, title, chip, active, sub, actions, noPlate }: { noPlate?: boolean; job: J; title: string; chip?: ReactNode; active: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3.5">
      <Link href={`/app/jobs/${job.id}`} className="inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold no-underline"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>Job {jobNo(job.number)}</Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3.5">
            {!noPlate && <Plate plate={job.vehicle?.plate} />}
            <h1 className="m-0 font-heading text-[28px] font-bold tracking-[-0.025em]">{title}</h1>
            {chip}
          </div>
          <p className="m-0 max-w-[760px] text-[15px] text-ink-2">{sub ?? `${carName(job.vehicle)} · ${job.customer?.name ?? ""} · Job ${jobNo(job.number)}`}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      </div>
      <JobSteps jobId={job.id} active={active} />
    </div>
  );
}

export function useStepQuery(key: string, fn: () => Promise<J>) {
  const q = useQuery({ queryKey: [key], queryFn: fn });
  return q;
}
export function LoadGate({ q, children }: { q: { isLoading: boolean; data?: J; error: unknown }; children: (d: J) => ReactNode }) {
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorNote error={q.error ?? new Error("Not found")} />;
  return <>{children(q.data)}</>;
}

/** Shrinks a camera photo to a small JPEG data URL (the API stores thumbnails, not originals). */
export async function shrink(file: File, max = 360): Promise<string> {
  const bmp = await createImageBitmap(file);
  const r = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * r); c.height = Math.round(bmp.height * r);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.6);
}
export function PhotoPick({ onData, className = "", label, children }: { onData: (d: string) => void; className?: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={ref} type="file" accept="image/*" capture="environment" hidden aria-label={label} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onData(await shrink(f)); }} />
      <button type="button" aria-label={label} className={className} onClick={() => ref.current?.click()}>{children}</button>
    </>
  );
}
export const ICON = {
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", plus: "M12 5v14M5 12h14", mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  check: "M5 12l5 5 9-10", print: "M7 9V4h10v5M7 17H5v-6h14v6h-2M7 14h10v6H7z", send: "M4 12l16-8-6 16-3-6z", clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2", x: "M6 6l12 12M18 6L6 18",
};
export const Ico = ({ d, s = 18 }: { d: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
