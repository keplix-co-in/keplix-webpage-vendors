"use client";
import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { publicCrm } from "@/lib/groupE";
import { Plate } from "@/components/work";
import { btnLine, callHref, card, fmtDay, fmtTimeIST, LinkFrame, LinkState, mapsHref, waHref } from "@/components/customer/LinkFrame";

/** The heading says what is really happening: "being worked on" was shown even before the customer had agreed to anything. */
function headline(status: string, name: string): string {
  if (status === "delivered") return `Your ${name} was delivered`;
  if (status === "ready") return `Your ${name} is ready`;
  if (status === "cancelled") return `The job on your ${name} was cancelled`;
  if (status === "estimate_sent") return `The estimate for your ${name} was sent to you`;
  if (status === "approved") return `Work on your ${name} starts soon`;
  if (status === "in_progress" || status === "qc") return `Your ${name} is being worked on`;
  return `We have your ${name}`;
}

/** C-Status: job status in six steps with times. No login. Refreshes every minute. */
export default function StatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const q = useQuery({ queryKey: ["status", token], queryFn: () => publicCrm.status(token), retry: false, refetchInterval: 60_000 });
  if (q.isLoading) return <LinkState loading />;
  const d = q.data;
  if (!d) return <LinkState error={q.error} />;
  const name = [d.vehicle.make, d.vehicle.model].filter(Boolean).join(" ") || "car";
  const ready = d.job.status === "ready" || d.job.status === "delivered";
  const cancelled = d.job.status === "cancelled";
  const steps = d.steps as { label: string; state: string; time: string | null }[];
  const stamp = (s: { state: string; time: string | null }, i: number) => (s.time ? `${fmtDay(s.time)}, ${fmtTimeIST(s.time)}` : s.state === "next" && steps[i]!.label === "Ready" && d.job.promisedAt ? `Expected ${fmtTimeIST(d.job.promisedAt)}` : "");
  return (
    <LinkFrame garage={d.garage}>
      <header className="flex flex-col gap-1.5"><h1 className="m-0 font-heading text-[22px] font-bold">{headline(d.job.status, name)}</h1><div className="flex flex-wrap items-center gap-2"><Plate plate={d.vehicle.plate} size="sm" /><span className="text-sm text-ink-2">J-{d.job.number} · {d.customer}</span></div></header>
      {d.job.promisedAt && !ready && !cancelled && <div className="rounded-xl bg-[#fdf0c8] p-3 text-sm font-semibold text-[#7a4b05]">Expected ready {fmtDay(d.job.promisedAt)} by {fmtTimeIST(d.job.promisedAt)}</div>}
      {!cancelled && <section aria-label="Job steps" className={`${card} gap-0`}>
        {steps.map((s, i, a) => (
          <div key={s.label} className="flex gap-3"><div className="flex flex-col items-center"><span className={`mt-0.5 size-4 flex-none rounded-full border-2 ${s.state === "done" ? "border-[#135c32] bg-[#135c32]" : s.state === "now" ? "border-accent bg-accent ring-4 ring-[#fde0cc]" : "border-line-strong bg-white"}`} />{i < a.length - 1 && <span className={`w-0.5 flex-1 ${s.state === "done" ? "bg-[#135c32]" : "bg-line"}`} />}</div><div className="flex flex-col pb-4"><span className={`text-[15px] ${s.state === "next" ? "text-muted" : s.state === "now" ? "font-bold" : "font-medium"}`}>{s.label}</span><span className="text-[13px] text-muted">{s.state === "now" && !stamp(s, i) ? "Now" : stamp(s, i)}</span></div></div>
        ))}
      </section>}
      {d.mechanic && !cancelled && <span className="text-sm text-ink-2">Mechanic: {d.mechanic}</span>}
      <section className={card}>
        <span className="text-sm">{d.garage.address ?? d.garage.city}</span>
        <div className="flex gap-2">
          {mapsHref(d.garage) && <a href={mapsHref(d.garage)} className={btnLine}>Map</a>}
          {callHref(d.garage.phone) && <a href={callHref(d.garage.phone)} className={btnLine}>Call</a>}
          {waHref(d.garage.phone) && <a href={waHref(d.garage.phone)} className={btnLine}>WhatsApp</a>}
        </div>
      </section>
    </LinkFrame>
  );
}
