"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type WorkJob, type WorkloadResult } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, FOOT_NOTE, NoAccess, Page, Plate, Segmented, TitleBlock, carName, jobNo } from "@/components/work";

/** Mechanic workload: each mechanic, their cars and status, plus the jobs not given to anyone. Data: GET /workload. */
const WHY: Record<string, string> = { estimate_sent: tk("waiting for approval"), ready: tk("ready") };

const plus = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>;

const LOAD = {
  full: { label: tk("Almost full"), tone: "estimate" as const, bar: "#b45309" },
  busy: { label: tk("Busy"), tone: "work" as const, bar: "#1d4ed8" },
  room: { label: tk("Has room"), tone: "done" as const, bar: "#15803d" },
};
const loadOf = (h: number, day: number) => (h >= day * 0.85 ? LOAD.full : h >= day * 0.55 ? LOAD.busy : LOAD.room);
const initials = (n: string) => n.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
const fmt = (n: number) => String(Math.round(n * 10) / 10);

function JobTile({ k, children }: { k: WorkJob; children?: React.ReactNode }) {
  const tr = useT();
  return (
    <li className={`flex flex-col gap-2.5 rounded-xl border border-line p-3 ${k.done ? "bg-[#f3fbf6]" : "bg-white"}`}>
      <Link href={`/app/jobs/${k.id}`} className="flex flex-col gap-2 text-ink no-underline">
        <span className="flex flex-wrap items-center justify-between gap-2"><Plate plate={k.plate} size="sm" /><Chip status={k.status} /></span>
        <span className="text-[15px] font-[650] leading-tight">{carName(k)}</span>
        <span className="text-[13px] text-ink-2">{k.complaint}</span>
        <span className="text-xs text-muted">{jobNo(k.number)}{k.hours ? tr(" · about {a} h", { a: fmt(k.hours) }) : ""}{WHY[k.status] ? ` · ${tr(WHY[k.status]!)}` : ""}</span>
      </Link>
      {children}
    </li>
  );
}

function Stat({ label, value, warn }: { label: string; value: string | number; warn?: boolean }) {
  return <div className={`flex flex-col gap-0.5 rounded-2xl border p-3.5 ${warn ? "border-[#f0d99a] bg-[#fdf0c8]" : "border-line bg-white"}`}><span className="text-[13px] text-ink-2">{label}</span><span className="font-heading text-[26px] font-bold tabular-nums">{value}</span></div>;
}

export default function Workload() {
  const tr = useT();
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
  const d: WorkloadResult | undefined = q.data;
  const [show, setShow] = useState<"all" | "room" | "busy">("all");

  if (!allowed) return <Page><NoAccess need={tr("See all jobs")} role={me?.role.name} person={me?.user.name} /></Page>;

  const now = new Date();
  const date = `${now.toLocaleDateString("en-GB", { weekday: "long" })}, ${now.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
  const suggest = d ? [...d.mechanics].sort((a, b) => b.freeHours - a.freeHours)[0] : undefined;
  const day = d?.dayHours || 9;
  const mechs = (d?.mechanics ?? []).filter((m) => show === "all" || (show === "room") === (loadOf(m.bookedHours, day) === LOAD.room));
  const cars = (d?.mechanics ?? []).reduce((n, m) => n + m.jobs.length, 0);
  return (
    <Page>
      <div className="flex flex-col gap-3.5">
        <Link href="/app/jobs" className="inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold no-underline"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>{tr("Jobs board")}</Link>
        <TitleBlock title={tr("Mechanic workload")} subtitle={tr("Each mechanic, their cars and the status.")}>
          {canManage && <ALink href="/app/jobs/all">{tr("Jobs list")}</ALink>}
          {can("jobs.create") && <ALink kind="primary" href="/app/jobs/new">{plus}{tr("New job")}</ALink>}
        </TitleBlock>
      </div>
      <span className="text-sm font-[650]">{date}</span>
      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />
      <ErrorNote error={assign.error} />

      {d && (
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
          <Stat label={tr("Mechanics")} value={d.mechanics.length} />
          <Stat label={tr("Cars with mechanics")} value={cars} />
          {!isMech && <Stat label={tr("Not given yet")} value={d.unassigned?.length ?? 0} warn={!!d.unassigned?.length} />}
          <Stat label={tr("Free hours today")} value={fmt(d.mechanics.reduce((n, m) => n + m.freeHours, 0))} />
        </div>
      )}

      {canManage && !!d?.unassigned?.length && (
        <section aria-label={tr("Not given to a mechanic")} className="flex flex-col gap-3 rounded-2xl border border-[#f0d99a] bg-[#fffaf0] p-4">
          <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Not given to a mechanic yet ({a})", { a: d.unassigned.length })}</h2>
          <ul className="m-0 grid list-none gap-3 p-0 grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))]">
            {d.unassigned.map((k) => (
              <JobTile key={k.id} k={k}>
                <div className="grid grid-cols-2 gap-2">{d.mechanics.map((m) => <button key={m.id} type="button" disabled={assign.isPending} onClick={() => assign.mutate({ jobId: k.id, mid: m.id })} className={`min-h-11 cursor-pointer rounded-xl px-2 text-sm font-semibold disabled:opacity-50 ${m.id === suggest?.id ? "border-0 bg-accent text-white" : "border border-line-strong bg-white text-ink"}`}>{m.name.split(" ")[0]}</button>)}</div>
                {suggest && <span className="text-xs text-ink-2">{tr("{a} has the most free time ({b} h).", { a: suggest.name.split(" ")[0], b: fmt(suggest.freeHours) })}</span>}
              </JobTile>
            ))}
          </ul>
        </section>
      )}

      {!isMech && !!d?.mechanics.length && <Segmented label={tr("Show")} value={show} onChange={setShow} options={[{ value: "all", label: tr("Everyone") }, { value: "room", label: tr("Has room") }, { value: "busy", label: tr("Busy") }]} />}

      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] items-start gap-4">
        {mechs.map((m) => {
          const l = loadOf(m.bookedHours, day);
          return (
            <section key={m.id} aria-label={m.name} className="flex min-w-0 flex-col gap-3.5 rounded-2xl border border-line bg-white p-4" style={{ borderTop: `5px solid ${l.bar}` }}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2.5"><span aria-hidden className="grid size-11 flex-none place-items-center rounded-full bg-ink font-bold text-white">{initials(m.name)}</span><span className="flex min-w-0 flex-col"><h2 className="m-0 truncate font-sans text-[17px] font-bold tracking-normal">{m.name}</h2><span className="text-[13px] text-muted">{m.jobs.length} {m.jobs.length === 1 ? "car" : "cars"} {tr("today")}</span></span></span>
                <Chip tone={l.tone}>{tr(l.label)}</Chip>
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[13px] text-ink-2"><span>{tr("Booked today")}</span><span className="font-[650] tabular-nums">{tr("{a} of {b} h", { a: fmt(m.bookedHours), b: day })}</span></div>
                <div role="img" aria-label={tr("{a} of {b} h booked", { a: fmt(m.bookedHours), b: day })} className="h-2.5 overflow-hidden rounded-full bg-[#efece5]"><div className="h-full rounded-full" style={{ width: `${Math.min(100, (m.bookedHours / day) * 100)}%`, background: l.bar }} /></div>
                <div className="flex flex-wrap gap-x-3.5 text-xs text-ink-2"><span>{tr("Done {a} h", { a: fmt(m.doneHours) })}</span><span>{tr("Open {a} h", { a: fmt(m.openHours) })}</span><span>{tr("Free {a} h", { a: fmt(m.freeHours) })}</span></div>
              </div>
              {m.jobs.length > 0 ? <ul className="m-0 flex list-none flex-col gap-2 p-0">{m.jobs.map((k) => <JobTile key={k.id} k={k} />)}</ul> : <p className="m-0 rounded-xl bg-[#f2efe8] p-3 text-sm text-ink-2">{tr("No car right now.")}</p>}
              {canManage && (
                pick === m.id ? (
                  <select autoFocus aria-label={tr("Assign a job to {a}", { a: m.name })} defaultValue="" onChange={(e) => e.target.value && assign.mutate({ jobId: e.target.value, mid: m.id })} onBlur={() => setPick(null)} className="min-h-11 w-full rounded-xl border border-line-strong bg-white px-3 text-sm">
                    <option value="" disabled>{tr("Choose a job")}</option>
                    {[...(d?.unassigned ?? []), ...(d?.mechanics ?? []).filter((x) => x.id !== m.id).flatMap((x) => x.jobs.filter((j) => !j.done))].map((j) => <option key={j.id} value={j.id}>{jobNo(j.number)} · {carName(j)}</option>)}
                  </select>
                ) : <button type="button" onClick={() => setPick(m.id)} className="min-h-11 cursor-pointer rounded-xl border border-dashed border-[#b8b1a3] bg-transparent text-sm font-semibold text-ink">{tr("Assign a job to {a}", { a: m.name })}</button>
              )}
            </section>
          );
        })}
      </div>
      {d && mechs.length === 0 && !q.isLoading && <p className="m-0 text-[15px] text-ink-2">{d.mechanics.length ? tr("Nobody in this group.") : tr("No mechanics have jobs today.")}</p>}
      <p className={FOOT_NOTE}>{isMech ? tr("You see your own cars only. Prices and customer numbers stay with the counter.") : tr("Assigning a job changes the mechanic on its job card and is saved in the audit log.")}</p>
    </Page>
  );
}
