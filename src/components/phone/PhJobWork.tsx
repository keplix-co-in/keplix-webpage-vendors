"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { isBillable, approvalOf, workDoneBlocked } from "@/lib/jobflow";
import { steps } from "@/lib/steps";
import { Plate, carName, jobNo } from "@/components/work";
import { Ico, ICON } from "@/components/steps";
import { JobPhotos } from "@/components/jobflow/JobPhotos";
import { PH_CHIP, PhChip, PhDenied } from "./index";
import { ErrorNote } from "@/components/ui";

/** Ph-JobWork: the mechanic's phone screen for one car. Tasks to tick, photos, ask for a part, work done · tell the counter. No prices. */
const TONE: Record<string, [string, keyof typeof PH_CHIP]> = { received: [tk("Received"), "grey"], inspecting: [tk("Received"), "grey"], estimate_sent: [tk("Waiting"), "amber"], approved: [tk("Approved"), "blue"], in_progress: [tk("In work"), "blue"], qc: [tk("Done"), "green"], ready: [tk("Done"), "green"], delivered: [tk("Done"), "green"] };
export function PhJobWork({ id }: { id: string }) {
  const tr = useT();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["job", id], queryFn: () => api.job(id) });
  const photos = useQuery({ queryKey: ["job-photos", id], queryFn: () => steps.photos(id, "job") });
  const [sheet, setSheet] = useState(false); const [part, setPart] = useState(""); const [sent, setSent] = useState(false);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["job", id] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); void qc.invalidateQueries({ queryKey: ["job-steps", id] }); };
  const tick = useMutation({ mutationFn: (v: { l: string; d: boolean }) => steps.tick(id, v.l, v.d), onSuccess: refresh });
  const done = useMutation({ mutationFn: () => api.updateJob(id, { status: "ready" }), onSuccess: refresh });
  const ask = useMutation({ mutationFn: () => steps.askPart(id, part), onSuccess: () => { setSheet(false); setPart(""); setSent(true); refresh(); } });
  const addPhoto = useMutation({ mutationFn: (d: string) => steps.addPhoto(id, { area: "job", label: "Job photo", dataUrl: d }), onSuccess: () => void qc.invalidateQueries({ queryKey: ["job-photos", id] }) });
  const j = q.data;
  if (q.isError) return <PhDenied text={tr("Job work is for mechanics and the counter. Ask the owner if you need it. Roles are set in Staff and roles.")} />;
  if (!j) return <p className="p-4 text-sm text-muted">{tr("Loading…")}</p>;
  // the server sends a full number only to people the owner allows; a masked one contains x
  const digits = /x/i.test(j.customer?.phone ?? "") ? "" : (j.customer?.phone ?? "").replace(/\D/g, "").slice(-10);
  const [label, tone] = TONE[j.status] ?? [tk("Received"), "grey"];
  const tasks = (j.lines ?? []).filter((l) => isBillable(approvalOf(l)));
  const finished = ["qc", "ready", "delivered"].includes(j.status);
  // the server refuses changes to a billed or closed job
  const locked = finished || !!j.bill || j.status === "cancelled";
  const pics: { id: string; label?: string; dataUrl: string }[] = photos.data?.photos ?? [];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <Link href="/app/jobs" aria-label={tr("Back to jobs")} className="grid size-11 flex-none place-items-center rounded-xl border border-line bg-white text-ink"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg></Link>
        <div className="flex min-w-0 flex-1 flex-col"><span className="font-mono text-xs text-muted">{jobNo(j.number)}</span><span className="truncate text-base font-bold">{carName(j.vehicle)}</span></div>
        <PhChip tone={tone}>{label}</PhChip>
      </div>
      <Plate plate={j.vehicle?.plate} />
      {j.customer && <section className="flex items-center justify-between gap-2.5 rounded-2xl border border-line bg-white p-3.5"><span className="min-w-0 truncate text-base font-[650]">{j.customer.name}</span>
        {digits.length === 10 && <a href={`tel:+91${digits}`} className="inline-flex min-h-11 flex-none items-center justify-center rounded-xl border border-line-strong bg-white px-4 font-semibold text-ink no-underline">{tr("Call")}</a>}</section>}
      <section className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-3.5"><h2 className="m-0 text-base font-[650]">{tr("Tasks")}</h2>
        {tasks.map((l) => (
          <div key={l.id} className="flex flex-col items-start gap-1">
          <button type="button" aria-pressed={!!l.done} disabled={tick.isPending || locked} onClick={() => tick.mutate({ l: l.id, d: !l.done })} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent p-0 text-left">
            <span aria-hidden className="grid size-7 flex-none place-items-center rounded-lg border-2 text-white" style={{ borderColor: l.done ? "#135c32" : "#5f594f", background: l.done ? "#135c32" : "#fff" }}>{l.done ? <Ico d={ICON.check} s={16} /> : null}</span>
            <span className={`text-base font-semibold ${l.done ? "line-through opacity-60" : ""}`}>{l.name}</span></button>
          {l.takenAt && <span className="text-[13px] font-semibold text-[#135c32]">{tr("Taken from stock")}{l.takenBy ? ` · ${l.takenBy}` : ""}</span>}
          </div>))}
        {tasks.length === 0 && <span className="text-sm text-ink-2">{tr("No approved work lines yet.")}</span>}
      </section>
      <section className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-3.5"><h2 className="m-0 text-base font-[650]">{tr("Photos")}</h2>
        <div className="flex flex-wrap gap-2.5">
          {pics.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p.id} src={p.dataUrl} alt={p.label ?? tr("Job photo")} className="h-24 w-[104px] rounded-xl border border-line object-cover" />))}
          
        </div>
            <JobPhotos saved={(photos.data?.photos ?? []).length} onSave={(d) => addPhoto.mutateAsync(d)} /></section>
      {sheet && (
        <section role="dialog" aria-label={tr("Ask for a part")} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-lg"><span className="text-base font-[650]">{tr("Ask for a part")}</span>
          <div className="flex flex-col gap-1.5"><label htmlFor="ph-part" className="text-[13px] font-semibold text-ink-2">{tr("Which part?")}</label><input id="ph-part" value={part} onChange={(e) => setPart(e.target.value)} placeholder={tr("Brake fluid DOT 4, 1 litre")} className="h-12 rounded-xl border border-[#d4cec2] bg-white px-3 text-[15px]" /></div>
          <div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setSheet(false)} className="min-h-12 cursor-pointer rounded-xl border border-[#d4cec2] bg-white text-[15px] font-semibold">{tr("Cancel")}</button><button type="button" disabled={part.trim().length < 2 || ask.isPending} onClick={() => ask.mutate()} className="min-h-12 cursor-pointer rounded-xl border-0 bg-accent text-[15px] font-semibold text-white disabled:opacity-50">{tr("Send to counter")}</button></div></section>)}
      <div className="flex flex-col gap-2.5">
        <ErrorNote error={tick.error ?? addPhoto.error ?? ask.error ?? done.error} />
        {sent && <div role="status" className="rounded-xl bg-[#d8f3e1] p-3 text-sm font-semibold text-[#135c32]">{tr("Sent to the counter.")}</div>}
        {!locked && !sheet && <button type="button" onClick={() => setSheet(true)} className="min-h-12 cursor-pointer rounded-xl border border-[#d4cec2] bg-white text-[15px] font-semibold">{tr("Ask for a part")}</button>}
        {!locked && <button type="button" disabled={done.isPending || workDoneBlocked(j.status, j.lines ?? [])} onClick={() => done.mutate()} className="min-h-[52px] cursor-pointer rounded-xl border-0 bg-accent text-base font-semibold text-white disabled:opacity-50">{tr("Work done · tell the counter")}</button>}
        {!locked && workDoneBlocked(j.status, j.lines ?? []) && <span className="text-[13px] font-semibold text-[#7a4b05]">{tr("Nothing is approved yet. Get the customer's yes first.")}</span>}
        {finished && <div role="status" className="rounded-xl bg-[#d8f3e1] p-3.5 text-[15px] font-semibold text-[#135c32]">{tr("Work done. The counter has been told.")}</div>}
      </div>
    </div>
  );
}
