"use client";
import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { publicCrm } from "@/lib/groupE";
import { ErrorNote, Loading } from "@/components/ui";
import { Plate } from "@/components/work";
import { Pill } from "@/components/work/crm";

/** Customer link: job status. No login. Shows the steps of the job and how to reach the garage. */
export default function StatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const q = useQuery({ queryKey: ["status", token], queryFn: () => publicCrm.status(token), retry: false, refetchInterval: 60_000 });
  if (q.isLoading) return <main className="grid min-h-screen place-items-center"><Loading /></main>;
  const d = q.data;
  if (!d) return <main className="mx-auto max-w-md p-8 text-center"><h1 className="font-heading text-2xl font-bold">We could not open this link</h1><p className="text-ink-2">Ask the garage to send it again.</p><ErrorNote error={q.error} /></main>;
  const name = [d.vehicle.make, d.vehicle.model].filter(Boolean).join(" ") || "car";
  const ready = d.job.status === "ready" || d.job.status === "delivered";
  return (
    <main className="mx-auto flex min-h-screen max-w-[430px] flex-col gap-4 px-4 py-6">
      <header className="flex items-center gap-3"><span aria-hidden className="grid size-11 place-items-center rounded-xl bg-accent text-lg font-bold text-white">{d.garage.name.slice(0, 1)}</span><div className="flex min-w-0 flex-1 flex-col"><span className="font-semibold">{d.garage.name}</span><span className="text-[13px] text-muted">{d.garage.city}</span></div></header>
      <section className="flex flex-col gap-2"><h1 className="m-0 font-heading text-2xl font-bold">{d.job.status === "delivered" ? `Your ${name} was delivered` : ready ? `Your ${name} is ready` : `Your ${name} is being worked on`}</h1><div className="flex flex-wrap items-center gap-2"><Plate plate={d.vehicle.plate} size="sm" /><span className="text-sm text-ink-2">J-{d.job.number} · {d.customer}</span></div></section>
      {d.job.promisedAt && !ready && <div className="rounded-xl bg-[#fdf0c8] p-3 text-sm font-semibold text-[#7a4b05]">Expected ready by {new Date(d.job.promisedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}</div>}
      <section aria-label="Job steps" className="flex flex-col rounded-2xl border border-line bg-white p-4">
        {(d.steps as { label: string; state: string }[]).map((s, i, a) => (
          <div key={s.label} className="flex gap-3"><div className="flex flex-col items-center"><span className={`size-4 rounded-full ${s.state === "done" ? "bg-[#15803d]" : s.state === "now" ? "bg-accent ring-4 ring-[#fde0cc]" : "bg-[#d4cec2]"}`} />{i < a.length - 1 && <span className={`w-0.5 flex-1 ${s.state === "done" ? "bg-[#15803d]" : "bg-[#d4cec2]"}`} />}</div><div className="flex flex-col pb-4"><span className={`text-[15px] ${s.state === "next" ? "text-muted" : "font-semibold"}`}>{s.label}</span>{s.state === "now" && <Pill tone="amber">Now</Pill>}</div></div>
        ))}
      </section>
      {d.mechanic && <span className="text-sm text-ink-2">Mechanic: {d.mechanic}</span>}
      <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 text-sm"><span>{d.garage.address ?? d.garage.city}</span><a href={`tel:${d.garage.phone}`} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-ink font-semibold text-paper no-underline">Call the garage</a></section>
      <footer className="mt-auto py-3 text-center text-xs text-muted">Made with KEPLIX</footer>
    </main>
  );
}
