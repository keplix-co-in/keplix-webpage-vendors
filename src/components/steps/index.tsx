"use client";
import { useT } from "@/lib/i18n";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ErrorNote, Loading } from "@/components/ui";
import { Plate, carName, jobNo } from "@/components/work";
import { STEP_LABELS, STEP_ROUTES, type J } from "@/lib/steps";

const noSub = () => () => {};

/** Canvas JobSteps: 4 steps, each with its own page once the job exists. Steps before the active one show as done. */
export function JobSteps({ jobId, active }: { jobId?: string; active: "new" | "work" | "bill" | "handover" }) {
  const tr = useT();
  const keys = Object.keys(STEP_LABELS);
  const at = keys.indexOf(active);
  // Board JobSteps: a full-width strip between the top bar and the page, so it renders into the shell's slot.
  // useSyncExternalStore: null on the server and first hydration pass, the element afterwards (no setState inside an effect).
  const slot = useSyncExternalStore(noSub, () => document.getElementById("step-slot"), () => null);
  const bar = (
    <nav aria-label={tr("Job steps")} className="w-full overflow-x-auto border-b border-line bg-white px-4 py-2.5 md:px-8">
      <ol className="m-0 flex min-w-max list-none items-center gap-1.5 p-0">
        <li className="pr-2 text-xs font-[650] uppercase tracking-[.08em] text-ink-2">{tr("Job steps")}</li>
        {keys.map((key, i) => {
          const on = key === active;
          const done = i < at;
          const href = jobId ? STEP_ROUTES[key]?.(jobId) : undefined;
          const cls = `inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-[13px] no-underline ${on ? "border-[#c2410c] bg-[#c2410c] font-[650] text-white" : "border-line-strong bg-white font-medium text-ink"}`;
          const inner = (<>
            <span className="grid size-5 place-items-center rounded-full text-[11px] font-bold" style={{ background: on ? "#fff" : done ? "#d8f3e1" : "#efece5", color: on ? "#c2410c" : done ? "#135c32" : "#4a443b" }}>{i + 1}</span>
            {tr(STEP_LABELS[key]!)}
          </>);
          return (
            <li key={key} className="flex items-center gap-1.5">
              {href ? <Link href={href} aria-current={on ? "step" : undefined} className={cls}>{inner}</Link> : <span aria-current={on ? "step" : undefined} className={cls}>{inner}</span>}
              {i < keys.length - 1 && <span aria-hidden className="text-[#b3ab9e]">›</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
  return slot ? createPortal(bar, slot) : bar;
}

/** The one top card of the job card, bill and handover pages: who and which car, with the call button, then the step bar. */
export function StepHeader({ job, title, chip, active, sub, actions }: { job: J; title?: string; chip?: ReactNode; active: "new" | "work" | "bill" | "handover"; sub?: ReactNode; actions?: ReactNode }) {
  const tr = useT();
  const phone: string = job.customer?.phone ?? "";
  const tel = /x/i.test(phone) ? "" : phone.replace(/\D/g, "").slice(-10);
  return (
    <div className="flex flex-col gap-2.5">
      <Link href={title ? `/app/jobs/${job.id}` : "/app/jobs"} className="inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold no-underline"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>{title ? tr("Job card") : tr("Jobs board")}</Link>
      <header className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-line bg-white p-5">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3.5">
            <Plate plate={job.vehicle?.plate} />
            <h1 className="m-0 font-heading text-[26px] font-bold tracking-[-0.025em]">{title ? `${title} · ` : ""}{carName(job.vehicle)}</h1>
            {chip}
          </div>
          <p className="m-0 text-sm text-ink-2">{tr("Job")} <span className="font-mono font-semibold">{jobNo(job.number)}</span>{sub ? <> · {sub}</> : null}</p>
          {job.complaint && <p className="m-0 text-[15px] font-semibold">{job.complaint}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {job.customer && (
            <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-[#f2efe8] p-3.5">
              <span aria-hidden className="grid size-12 flex-none place-items-center rounded-full bg-ink text-xl font-bold text-white">{(job.customer.name ?? "?").trim()[0]?.toUpperCase()}</span>
              <div className="flex flex-col"><span className="font-heading text-xl font-bold tracking-[-0.02em]">{job.customer.name}</span>{phone && <span className="text-[17px] font-bold tabular-nums">{phone}</span>}</div>
              {tel.length === 10 && (
                <div className="flex gap-2">
                  <a href={`tel:+91${tel}`} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-ink px-5 text-[15px] font-bold text-white no-underline">{tr("Call customer")}</a>
                  <a href={`https://wa.me/91${tel}`} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#135c32] px-5 text-[15px] font-bold text-white no-underline">{tr("WhatsApp")}</a>
                </div>
              )}
            </div>
          )}
          {actions}
        </div>
      </header>
      <JobSteps jobId={job.id} active={active} />
    </div>
  );
}

/** Work on the left, money and the main button on the right. Same on all three pages. */
export function JobColumns({ rail, children }: { rail: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">{children}</div>
      <aside className="sticky top-4 flex min-w-0 flex-[1_1_320px] flex-col gap-4">{rail}</aside>
    </div>
  );
}

/** The first card on the right: what to do now, the amounts, and the buttons. */
export function RailCard({ next, children }: { next: ReactNode; children: ReactNode }) {
  const tr = useT();
  return (
    <section aria-label={tr("Next step")} className="flex flex-col overflow-hidden rounded-2xl border border-ink bg-white">
      <div className="flex flex-col gap-0.5 bg-ink px-[18px] py-3.5 text-white">
        <span className="text-xs font-[650] uppercase tracking-[.08em] opacity-70">{tr("Next step")}</span>
        <span className="text-[17px] font-[650] leading-snug">{next}</span>
      </div>
      <div className="flex flex-col gap-2.5 p-[18px]">{children}</div>
    </section>
  );
}

export function LoadGate({ q, children }: { q: { isLoading: boolean; data?: J; error: unknown }; children: (d: J) => ReactNode }) {
  const tr = useT();
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorNote error={q.error ?? new Error(tr("Not found"))} />;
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
