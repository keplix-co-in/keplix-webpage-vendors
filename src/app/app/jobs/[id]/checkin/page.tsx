"use client";
import { useT } from "@/lib/i18n";
import { use } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Btn, NoAccess, Page, Section } from "@/components/work";
import { TimeNeeded } from "@/components/jobflow/TimeNeeded";
import { StepHeader } from "@/components/steps";
import { steps, type J } from "@/lib/steps";

/** Step 1 of an existing job: what was recorded when the car came in, and the button that starts the job. */
export default function CheckInPage({ params }: { params: Promise<{ id: string }> }) {
  const tr = useT();
  const { id } = use(params);
  const router = useRouter(); const qc = useQueryClient(); const can = useCan();
  const q = useQuery({ queryKey: ["job-checkin", id], queryFn: () => steps.checkin(id), enabled: can(["jobs.view_all", "jobs.view_own"]) });
  const start = useMutation({
    mutationFn: () => api.updateJob(id, { status: "inspecting" }),
    onSuccess: () => {
      for (const k of ["job", "jobs", "job-checkin", "today"]) void qc.invalidateQueries({ queryKey: [k] });
      router.push(`/app/jobs/${id}`);
    },
  });
  if (!can(["jobs.view_all", "jobs.view_own"])) return <Page><NoAccess need={tr("See all jobs")} /></Page>;
  if (q.isLoading) return <Loading />;
  const d = q.data;
  if (!d) return <Page><ErrorNote error={q.error ?? new Error(tr("Job not found"))} /></Page>;
  const job: J = d.job; const ci: J = d.checkIn ?? {};
  const waiting = job.status === "received";
  // only the counter may move a job from "received"; the server checks the same
  const canStart = waiting && can("jobs.edit") && can("jobs.view_all");
  const marks: J[] = ci.marks ?? []; const belongings: string[] = ci.belongings ?? []; const photos: J[] = d.photos ?? [];
  const none = <p className="m-0 text-sm text-muted">{tr("Not recorded.")}</p>;
  return (
    <Page>
      <StepHeader job={job} active="new" />
      <Section id="ci-car" title={tr("Car when it came in")} className="gap-2.5">
        <p className="m-0 text-[15px]">{tr("Odometer:")} <b>{job.odometerKm != null ? `${Number(job.odometerKm).toLocaleString("en-IN")} km` : tr("not recorded")}</b></p>
        <p className="m-0 text-[15px]">Customer&apos;s words: <b>{ci.complaintText || job.complaint || tr("not recorded")}</b></p>
      </Section>
      <Section id="ci-marks" title={tr("Marks on the body")} className="gap-2">
        {marks.length ? <ul className="m-0 flex list-none flex-col gap-1.5 p-0">{marks.map((m) => <li key={m.n} className="text-[15px]"><b>{m.n}. {m.place}</b> ({m.side}) · {m.note}</li>)}</ul> : none}
      </Section>
      <Section id="ci-photos" title={tr("Check-in photos")} className="gap-2">
        {photos.length ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {photos.map((p) => <figure key={p.id} className="m-0"><img src={p.dataUrl} alt={p.label ?? p.slot ?? tr("Photo")} className="aspect-[4/3] w-full rounded-xl object-cover" /><figcaption className="text-xs text-muted">{p.label ?? p.slot}</figcaption></figure>)}
          </div>
        ) : none}
      </Section>
      <Section id="ci-things" title={tr("Things left in the car")} className="gap-2">
        {belongings.length ? <p className="m-0 text-[15px]">{belongings.join(", ")}</p> : none}
        {ci.signedByName && <p className="m-0 text-sm text-muted">{tr("Signed by {a}.", { a: ci.signedByName })}</p>}
      </Section>
      <TimeNeeded jobId={id} value={job.estHours} canEdit={can("jobs.edit") && can("jobs.view_all")} />
      {start.error && <ErrorNote error={start.error} />}
      <div className="flex flex-wrap items-center gap-3">
        {canStart
          ? <Btn disabled={start.isPending} onClick={() => start.mutate()}>{start.isPending ? tr("Starting…") : tr("Start job")}</Btn>
          : <ALink kind="primary" href={`/app/jobs/${id}`}>{tr("Go to estimate and work")}</ALink>}
        {canStart && <ALink href={`/app/jobs/${id}`}>{tr("Open without starting")}</ALink>}
      </div>
    </Page>
  );
}
