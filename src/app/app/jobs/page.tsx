"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, type JobSummary } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { Empty, ErrorNote, LinkButton, Loading, Money, PageHeader, PlateChip, StatusPill } from "@/components/ui";

const COLUMNS = ["received", "inspecting", "estimate_sent", "approved", "in_progress", "qc", "ready", "delivered"] as const;

function JobCard({ j }: { j: JobSummary }) {
  return (
    <Link href={`/app/jobs/${j.id}`} className="block rounded-lg border border-line bg-card p-3 text-sm hover:border-accent">
      <div className="flex items-center justify-between"><span className="font-mono text-xs text-muted">#{j.number}</span><PlateChip plate={j.vehicle?.plate} /></div>
      <div className="mt-1 line-clamp-2">{j.complaint}</div>
      <div className="mt-1 flex justify-between text-xs text-muted"><span>{j.customer?.name ?? "—"}</span><Money paise={j.estimatePaise} /></div>
      {j.assignedTo && <div className="mt-1 text-xs text-muted">{j.assignedTo.name}</div>}
    </Link>
  );
}

function Jobs() {
  const sp = useSearchParams();
  const status = sp.get("status") ?? undefined;
  const can = useCan();
  const [view, setView] = useState<"board" | "list">("board");
  const q = useQuery({ queryKey: ["jobs", status], queryFn: () => api.jobs({ status }) });
  const jobs = q.data ?? [];
  return (
    <>
      <PageHeader title="Jobs">
        <div role="group" aria-label="View" className="inline-flex rounded-lg border border-line bg-card p-1 text-sm">
          {(["board", "list"] as const).map((v) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)} className={`rounded-md px-3 py-1 capitalize ${view === v ? "bg-night text-white" : ""}`}>{v}</button>)}
        </div>
        {can("jobs.create") && <LinkButton href="/app/jobs/new">+ New job</LinkButton>}
      </PageHeader>
      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />
      {!q.isLoading && jobs.length === 0 && <Empty>No jobs yet.</Empty>}
      {view === "board" ? (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {COLUMNS.map((s) => {
            const items = jobs.filter((j) => j.status === s);
            return (
              <div key={s} className="w-64 shrink-0 space-y-2">
                <div className="flex items-center justify-between"><StatusPill status={s} /><span className="text-xs text-muted">{items.length}</span></div>
                {items.map((j) => <JobCard key={j.id} j={j} />)}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">{jobs.map((j) => <div key={j.id} className="flex items-center gap-2"><div className="flex-1"><JobCard j={j} /></div><StatusPill status={j.status} /></div>)}</div>
      )}
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading />}><Jobs /></Suspense>; }
