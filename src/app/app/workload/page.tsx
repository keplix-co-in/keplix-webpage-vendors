"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type WorkJob, type WorkloadResult } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, FOOT_NOTE, NoAccess, Page, Plate, TitleBlock, carName, jobNo } from "@/components/work";

/** Mechanic workload: each mechanic, their cars and status, plus the jobs not given to anyone. Data: GET /workload. */
const WHY: Record<string, string> = { estimate_sent: "waiting for approval", ready: "ready" };

const plus = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>;

function CarRow({ k, children }: { k: WorkJob; children?: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[#f0ece4] py-2.5">
      <Link href={`/app/jobs/${k.id}`} className="flex min-w-0 flex-1 flex-wrap items-center gap-3 text-ink no-underline">
        <Plate plate={k.plate} size="sm" />
        <span className="flex min-w-0 flex-col"><span className="text-[15px] font-[650]">{carName(k)} · {k.complaint}</span><span className="text-[13px] text-muted">{jobNo(k.number)}{WHY[k.status] ? ` · ${WHY[k.status]}` : ""}</span></span>
      </Link>
      <Chip status={k.status} />
      {children}
    </li>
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
  const d: WorkloadResult | undefined = q.data;

  if (!allowed) return <Page><NoAccess need="See all jobs" role={me?.role.name} person={me?.user.name} /></Page>;

  const now = new Date();
  const date = `${now.toLocaleDateString("en-GB", { weekday: "long" })}, ${now.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
  const suggest = d ? [...d.mechanics].sort((a, b) => b.freeHours - a.freeHours)[0] : undefined;
  return (
    <Page>
      <div className="flex flex-col gap-3.5">
        <Link href="/app/jobs" className="inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold no-underline"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>Jobs board</Link>
        <TitleBlock title="Mechanic workload" subtitle="Each mechanic, their cars and the status.">
          {canManage && <ALink href="/app/jobs/all">Jobs list</ALink>}
          {can("jobs.create") && <ALink kind="primary" href="/app/jobs/new">{plus}New job</ALink>}
        </TitleBlock>
      </div>
      <span className="text-sm font-[650]">{date}</span>
      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />
      <ErrorNote error={assign.error} />

      {canManage && !!d?.unassigned?.length && (
        <section aria-label="Not given to a mechanic" className="rounded-2xl border border-[#f0d99a] bg-[#fffaf0] px-4 py-3">
          <h2 className="m-0 pb-2 font-sans text-[17px] font-[650] tracking-normal">Not given to a mechanic yet ({d.unassigned.length})</h2>
          <ul className="m-0 list-none p-0">
            {d.unassigned.map((k) => (
              <CarRow key={k.id} k={k}>
                <span className="flex w-full flex-wrap gap-2">{d.mechanics.map((m) => <button key={m.id} type="button" disabled={assign.isPending} onClick={() => assign.mutate({ jobId: k.id, mid: m.id })} className={`min-h-11 cursor-pointer rounded-xl px-4 text-sm font-semibold disabled:opacity-50 ${m.id === suggest?.id ? "border-0 bg-accent text-white" : "border border-line-strong bg-white text-ink"}`}>Assign {m.name.split(" ")[0]}</button>)}</span>
              </CarRow>
            ))}
          </ul>
        </section>
      )}

      {d?.mechanics.map((m) => (
        <section key={m.id} aria-label={m.name} className="rounded-2xl border border-line bg-white px-4 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2"><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{m.name}</h2><span className="text-[13px] text-muted">{m.jobs.length} {m.jobs.length === 1 ? "car" : "cars"} today</span></div>
          {m.jobs.length > 0 ? <ul className="m-0 list-none p-0">{m.jobs.map((k) => <CarRow key={k.id} k={k} />)}</ul> : <p className="m-0 pb-2 text-sm text-ink-2">No car right now.</p>}
          {canManage && (
            pick === m.id ? (
              <select autoFocus aria-label={`Assign a job to ${m.name}`} defaultValue="" onChange={(e) => e.target.value && assign.mutate({ jobId: e.target.value, mid: m.id })} onBlur={() => setPick(null)} className="min-h-11 rounded-xl border border-line-strong bg-white px-3 text-sm">
                <option value="" disabled>Choose a job</option>
                {[...(d.unassigned ?? []), ...d.mechanics.filter((x) => x.id !== m.id).flatMap((x) => x.jobs.filter((j) => !j.done))].map((j) => <option key={j.id} value={j.id}>{jobNo(j.number)} · {carName(j)}</option>)}
              </select>
            ) : <button type="button" onClick={() => setPick(m.id)} className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold underline">Assign a job to {m.name}</button>
          )}
        </section>
      ))}
      {d && d.mechanics.length === 0 && !q.isLoading && <p className="m-0 text-[15px] text-ink-2">No mechanics have jobs today.</p>}
      <p className={FOOT_NOTE}>{isMech ? "You see your own cars only. Prices and customer numbers stay with the counter." : "Assigning a job changes the mechanic on its job card and is saved in the audit log."}</p>
    </Page>
  );
}
