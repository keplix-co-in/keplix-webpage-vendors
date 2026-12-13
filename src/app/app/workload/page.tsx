"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type WorkJob, type WorkloadResult } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, FOOT_NOTE, NoAccess, Page, Plate, TitleBlock, carName, jobNo } from "@/components/work";

/** Mechanic workload (Workload board). Data: GET /workload. Assigning uses the job's own assign action; bays are saved as job events. */
const load = (h: number) => (h >= 8 ? { label: "Almost full", tone: "estimate" as const } : h >= 5 ? { label: "Busy", tone: "work" as const } : { label: "Has room", tone: "done" as const });
const initials = (n: string) => n.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
const fmt = (n: number) => String(Math.round(n * 10) / 10);
const WHY: Record<string, string> = { estimate_sent: "waiting for approval", ready: "ready" };
const plus = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>;

function JobTile({ k, mech }: { k: WorkJob; mech: string }) {
  return (
    <Link href={`/app/jobs/${k.id}`} className="flex flex-col gap-2 rounded-xl border border-line bg-white p-3 text-ink no-underline">
      <div className="flex items-center justify-between gap-2"><Plate plate={k.plate} size="sm" /><span className="text-xs text-muted">{jobNo(k.number)}</span></div>
      <span className="text-sm font-[650]">{carName(k)} · {k.complaint}</span>
      <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-2"><span aria-hidden className="inline-grid size-[22px] place-items-center rounded-full bg-[#efece5] text-[10px] font-bold">{initials(mech)}</span>Mechanic: {mech}</span>
      <div className="flex items-center justify-between gap-2 text-[13px] text-ink-2">
        <span className="inline-flex items-center gap-1.5"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" /></svg>{fmt(k.hours)} h · {k.bay ?? (k.status === "ready" ? "Yard · ready" : "In the yard")}</span>
        <Chip status={k.status} />
      </div>
    </Link>
  );
}

export default function Workload() {
  const can = useCan();
  const { data: me } = useMe();
  const qc = useQueryClient();
  const allowed = can(["jobs.view_all", "jobs.view_own"]);
  const canManage = can("jobs.view_all") && can("jobs.assign");
  const isMech = !can("jobs.view_all");
  const q = useQuery({ queryKey: ["workload"], queryFn: api.workload, enabled: allowed });
  const [pick, setPick] = useState<string | null>(null);
  const assign = useMutation({
    mutationFn: ({ jobId, mid }: { jobId: string; mid: string }) => api.assign(jobId, mid),
    onSuccess: () => { setPick(null); void qc.invalidateQueries({ queryKey: ["workload"] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); },
  });
  const bay = useMutation({ mutationFn: ({ jobId, name }: { jobId: string; name: string | null }) => api.setBay(jobId, name), onSuccess: () => void qc.invalidateQueries({ queryKey: ["workload"] }) });
  const d: WorkloadResult | undefined = q.data;

  if (!allowed) return <Page><NoAccess need="See all jobs" role={me?.role.name} person={me?.user.name} /></Page>;

  const now = new Date();
  const date = `${now.toLocaleDateString("en-GB", { weekday: "long" })}, ${now.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
  const suggest = d ? [...d.mechanics].sort((a, b) => b.freeHours - a.freeHours)[0] : undefined;
  const bays = d?.bays ?? [];
  const inUse = bays.filter((b) => b.job).length;
  const freeBay = bays.find((b) => !b.job);

  return (
    <Page>
      <div className="flex flex-col gap-3.5">
        <Link href="/app/jobs" className="inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold no-underline"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>Jobs board</Link>
        <TitleBlock title="Mechanic workload" subtitle="Who is doing what today, how full each day is, and which bay each car is in.">
          {canManage && <ALink href="/app/jobs/all">Jobs list</ALink>}
          {can("jobs.create") && <ALink kind="primary" href="/app/jobs/new">{plus}New job</ALink>}
        </TitleBlock>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm text-ink-2"><span className="font-[650] text-ink">{date}</span><span>Garage hours 9:00 am – 7:00 pm · one mechanic day = {d?.dayHours ?? 9} h of booked work</span></div>
      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />
      <ErrorNote error={assign.error ?? bay.error} />

      {canManage && d?.unassigned && d.unassigned.length > 0 && (
        <section aria-label="Not given to a mechanic" className="flex flex-col gap-3 rounded-2xl border border-[#f0d99a] bg-[#fffaf0] px-5 py-4">
          <div className="flex items-center gap-2.5"><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Not given to a mechanic yet</h2><span className="rounded-full border border-[#f0d99a] bg-white px-[9px] py-px text-xs font-[650]">{d.unassigned.length}</span></div>
          {d.unassigned.map((k) => (
            <div key={k.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-3.5"><Link href={`/app/jobs/${k.id}`} className="no-underline"><Plate plate={k.plate} size="sm" /></Link><div className="flex flex-col"><span className="font-[650]">{carName(k)} · {k.complaint}</span><span className="text-[13px] text-muted"><span className="font-mono">{jobNo(k.number)}</span> · about {fmt(k.hours)} h of work{WHY[k.status] ? ` · ${WHY[k.status]}` : ""}</span></div></div>
              <div className="flex flex-wrap items-center gap-2">
                {suggest && <span className="mr-1 text-[13px] text-ink-2">Suggest: {suggest.name.split(" ")[0]} ({fmt(suggest.freeHours)} h free)</span>}
                {d.mechanics.map((m) => (
                  <button key={m.id} type="button" disabled={assign.isPending} onClick={() => assign.mutate({ jobId: k.id, mid: m.id })} className={`min-h-11 cursor-pointer rounded-xl px-4 text-sm font-semibold disabled:opacity-50 ${m.id === suggest?.id ? "border-0 bg-accent text-white" : "border border-line-strong bg-white text-ink"}`}>Assign {m.name.split(" ")[0]}</button>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] items-start gap-4">
        {d?.mechanics.map((m) => {
          const l = load(m.bookedHours);
          const dayH = d.dayHours;
          return (
            <section key={m.id} aria-label={m.name} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2.5"><span className="inline-grid size-10 place-items-center rounded-full bg-[#efece5] font-bold">{initials(m.name)}</span><span className="flex flex-col"><span className="text-base font-[650]">{m.name}</span><span className="text-[13px] text-muted">{m.jobs.length} {m.jobs.length === 1 ? "job" : "jobs"} today</span></span></span>
                <Chip tone={l.tone}>{l.label}</Chip>
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[13px] text-ink-2"><span>Booked today</span><span className="font-[650] tabular-nums">{fmt(m.bookedHours)} of {dayH} h</span></div>
                <div role="img" aria-label={`${fmt(m.bookedHours)} of ${dayH} h`} className="flex h-2.5 overflow-hidden rounded-full bg-[#efece5]"><span style={{ width: `${(m.doneHours / dayH) * 100}%`, background: "#15803d" }} /><span style={{ width: `${Math.min(100, (m.openHours / dayH) * 100)}%`, background: m.bookedHours >= 8 ? "#b45309" : "#1d4ed8" }} /></div>
                <div className="flex gap-3.5 text-xs text-ink-2"><span>Done {fmt(m.doneHours)} h</span><span>Open {fmt(m.openHours)} h</span><span>Free {fmt(m.freeHours)} h</span></div>
              </div>
              <div className="flex flex-col gap-2">{m.jobs.map((k) => <JobTile key={k.id} k={k} mech={m.name} />)}</div>
              {canManage && (
                pick === m.id ? (
                  <select autoFocus aria-label={`Assign a job to ${m.name}`} defaultValue="" onChange={(e) => e.target.value && assign.mutate({ jobId: e.target.value, mid: m.id })} onBlur={() => setPick(null)} className="min-h-11 rounded-xl border border-line-strong bg-white px-3 text-sm">
                    <option value="" disabled>Choose a job</option>
                    {[...(d.unassigned ?? []), ...d.mechanics.filter((x) => x.id !== m.id).flatMap((x) => x.jobs.filter((j) => !j.done))].map((j) => <option key={j.id} value={j.id}>{jobNo(j.number)} · {carName(j)}</option>)}
                  </select>
                ) : <button type="button" onClick={() => setPick(m.id)} className="min-h-11 cursor-pointer rounded-xl border border-dashed border-[#b8b1a3] bg-transparent text-sm font-semibold text-ink">Assign a job to {m.name}</button>
              )}
            </section>
          );
        })}
      </div>
      {d && d.mechanics.length === 0 && !q.isLoading && <p className="m-0 text-[15px] text-ink-2">No mechanics have jobs today.</p>}

      {!isMech && d?.bays && (
        <section aria-label="Bays" className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Bays</h2><span className="text-sm text-ink-2">{inUse} of {bays.length} spots in use{freeBay ? ` · ${freeBay.name} is free` : ""}</span></div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-3">
            {bays.map((b) => (
              <div key={b.name} className="flex min-h-[132px] flex-col gap-2.5 rounded-[14px] border-[1.5px] p-3.5" style={{ borderStyle: b.job ? "solid" : "dashed", borderColor: b.job ? "#d4cec2" : "#9fd3b3", background: b.job ? "#ffffff" : "#f3fbf6" }}>
                <div className="flex items-center justify-between"><span className="text-xs font-[650] uppercase tracking-[.06em] text-ink-2">{b.name}</span><span className="text-xs font-[650] text-muted">{b.note}</span></div>
                {b.job ? (
                  <div className="flex flex-col gap-2"><Link href={`/app/jobs/${b.job.id}`} className="no-underline"><Plate plate={b.job.plate} size="sm" /></Link><span className="text-sm font-[650]">{carName(b.job)}</span><span className="text-[13px] text-ink-2">{b.job.complaint} · {d.mechanics.find((m) => m.jobs.some((j) => j.id === b.job!.id))?.name.split(" ")[0] ?? "Not given"}</span>
                    {canManage && <button type="button" onClick={() => bay.mutate({ jobId: b.job!.id, name: null })} className="cursor-pointer self-start border-0 bg-transparent p-0 text-[13px] font-semibold underline">Move to the yard</button>}</div>
                ) : <span className="text-[15px] font-[650] text-[#135c32]">Free</span>}
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 border-t border-[#f0ece4] pt-3.5">
            <span className="text-[13px] font-[650] text-ink-2">In the yard, waiting</span>
            <div className="flex flex-wrap gap-2.5">
              {(d.yard ?? []).map((y) => (
                <span key={y.id} className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-line bg-paper px-3 py-2">
                  <Link href={`/app/jobs/${y.id}`} className="no-underline"><Plate plate={y.plate} size="sm" /></Link>
                  <span className="text-[13px] text-ink-2">{y.car}{WHY[y.status] ? ` · ${WHY[y.status]}` : y.status === "received" ? " · waiting for a bay" : ""}</span>
                  {canManage && freeBay && !["ready", "estimate_sent"].includes(y.status) && <button type="button" onClick={() => bay.mutate({ jobId: y.id, name: freeBay.name })} className="cursor-pointer rounded-lg border border-line-strong bg-white px-2 py-0.5 text-xs font-semibold">Put in {freeBay.name}</button>}
                </span>
              ))}
              {(d.yard ?? []).length === 0 && <span className="text-[13px] text-muted">No car is waiting in the yard.</span>}
            </div>
          </div>
        </section>
      )}
      <p className={FOOT_NOTE}>{isMech ? "You see your own column only. Prices and customer numbers stay with the counter." : "Hours are the estimate each job was given when it was created. Assigning a job changes the mechanic on its job card and is saved in the audit log."}</p>
    </Page>
  );
}
