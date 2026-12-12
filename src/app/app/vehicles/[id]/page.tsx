"use client";
import Link from "next/link";
import { use, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, FIELD_INPUT, NoAccess, Page, Plate, TitleBlock } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDate } from "@/lib/dates";
import { Back, Card, Pill } from "@/components/work/crm";

const JOB_TONE: Record<string, "green" | "blue" | "amber" | "grey"> = { delivered: "green", ready: "green", in_progress: "blue", approved: "blue", estimate_sent: "amber" };
const days = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);

/** One vehicle: service history, odometer, next service, owner, documents. */
export default function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("customers.view");
  const q = useQuery({ queryKey: ["crm", "vehicle", id], queryFn: () => apiC.vehicle(id), enabled: allowed });
  const [docs, setDocs] = useState<{ name: string; expiresOn: string | null }[] | null>(null);
  const save = useMutation({ mutationFn: (d: { name: string; expiresOn: string | null }[]) => apiC.vehicleDocs(id, d), onSuccess: () => { setDocs(null); void qc.invalidateQueries({ queryKey: ["crm", "vehicle", id] }); } });
  if (!allowed) return <Page><NoAccess need="View vehicles" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const v = d.vehicle; const name = [v.make, v.model].filter(Boolean).join(" ") || "Vehicle";
  const maxKm = Math.max(1, ...(d.odometer as { km: number }[]).map((o) => o.km));
  const editing = docs ?? d.docs as { name: string; expiresOn: string | null }[];
  return (
    <Page>
      {d.owner && <Back href={`/app/customers/${d.owner.id}`}>{d.owner.name}</Back>}
      <TitleBlock title={name} subtitle="Everything done on this car, and what is due next.">
        {can("jobs.create") && <Link href={`/app/jobs/new?plate=${encodeURIComponent(v.plate)}`} className="inline-flex min-h-11 items-center rounded-xl bg-accent px-4 font-semibold text-white no-underline">New job for this car</Link>}
        {!can("jobs.create") && <Pill tone="grey">View only</Pill>}
      </TitleBlock>
      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
        <div className="flex flex-wrap items-center gap-3"><Plate plate={v.plate} /><span className="text-sm text-ink-2">{[v.fuel && `${v.fuel[0].toUpperCase()}${v.fuel.slice(1)}`, v.odometerKm && `${v.odometerKm.toLocaleString("en-IN")} km`].filter(Boolean).join(" · ")}</span>{d.owner && <Link href={`/app/customers/${d.owner.id}`} className="text-sm font-semibold">Owner: {d.owner.name}</Link>}{d.openJob && <Pill tone="blue">Open job: J-{d.openJob}</Pill>}</div>
        <div className="flex flex-wrap gap-6">
          <div className="flex flex-col"><span className="text-[13px] text-muted">Next service due</span><span className="text-xl font-bold tabular-nums">{d.nextServiceKm ? `${d.nextServiceKm.toLocaleString("en-IN")} km` : "-"}</span><span className="text-[13px] text-muted">{d.nextServiceOn ? `or ${fmtDate(d.nextServiceOn)}` : "No service yet"}</span></div>
          <div className="flex flex-col"><span className="text-[13px] text-muted">Odometer today</span><span className="text-xl font-bold tabular-nums">{v.odometerKm ? `${v.odometerKm.toLocaleString("en-IN")} km` : "-"}</span><span className="text-[13px] text-muted">Noted at check-in</span></div>
        </div>
      </section>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Card title="Service history" aside={<span className="text-[13px] text-muted">{d.history.length} jobs</span>}>
            {(d.history as any[]).map((j) => (  
              <Link key={j.id} href={`/app/jobs/${j.id}`} className="flex flex-wrap items-center gap-3 border-t border-[#f0ece4] pt-2.5 text-ink no-underline">
                <span className="w-16 font-mono text-[13px] font-semibold">J-{j.number}</span>
                <span className="flex min-w-0 flex-1 flex-col"><span className="font-semibold">{j.work}</span><span className="text-[13px] text-muted">{fmtDate(j.at)}{j.km ? ` · ${j.km.toLocaleString("en-IN")} km` : ""}{j.who ? ` · ${j.who}` : ""}</span></span>
                {j.amountPaise != null && <span className="tabular-nums">{formatPaise(j.amountPaise)}</span>}<Pill tone={JOB_TONE[j.status] ?? "grey"}>{j.status.replace("_", " ")}</Pill>
              </Link>
            ))}
            {d.history.length === 0 && <span className="text-sm text-ink-2">No jobs on this car yet.</span>}
          </Card>
          <Card title="Odometer history">
            <div className="flex items-end gap-4">{(d.odometer as { km: number; at: string }[]).map((o) => <div key={o.at} className="flex flex-col items-center gap-1 text-xs text-muted"><span className="font-semibold text-ink">{o.km.toLocaleString("en-IN")}</span><span className="w-8 rounded-t bg-line-strong" style={{ height: `${Math.max(12, (o.km / maxKm) * 90)}px` }} /><span>{new Date(o.at).toLocaleDateString("en-IN", { month: "short", year: "2-digit", timeZone: "Asia/Kolkata" })}</span></div>)}</div>
            {d.perMonth ? <span className="text-[13px] text-muted">About {d.perMonth.toLocaleString("en-IN")} km a month.</span> : <span className="text-[13px] text-muted">Kilometres are noted at each check-in.</span>}
          </Card>
        </div>
        <div className="flex min-w-[min(320px,100%)] flex-[1_1_320px] flex-col gap-5">
          <Card title="Vehicle details"><dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm"><dt className="text-muted">Make and model</dt><dd className="m-0">{name}</dd><dt className="text-muted">Fuel</dt><dd className="m-0">{v.fuel ?? "-"}</dd><dt className="text-muted">Plate</dt><dd className="m-0">{v.plate}</dd></dl></Card>
          <Card title="Documents">
            {editing.map((x, i) => d.canEdit && docs ? (
              <div key={i} className="flex gap-2"><input aria-label="Document name" value={x.name} onChange={(e) => setDocs(editing.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))} className={FIELD_INPUT} /><input aria-label="Expires on" type="date" value={x.expiresOn ?? ""} onChange={(e) => setDocs(editing.map((y, j) => (j === i ? { ...y, expiresOn: e.target.value || null } : y)))} className={FIELD_INPUT} /></div>
            ) : (
              <div key={i} className="flex items-center justify-between gap-2 border-t border-[#f0ece4] pt-2 text-sm"><span className="flex flex-col"><span className="font-semibold">{x.name}</span><span className="text-[13px] text-muted">{x.expiresOn ? `Expires ${fmtDate(x.expiresOn)}` : "No date"}</span></span>{x.expiresOn && <Pill tone={days(x.expiresOn) < 0 ? "red" : days(x.expiresOn) <= 30 ? "amber" : "green"}>{days(x.expiresOn) < 0 ? "Expired" : days(x.expiresOn) <= 30 ? `Due in ${days(x.expiresOn)} days` : "Valid"}</Pill>}</div>
            ))}
            {editing.length === 0 && !docs && <span className="text-sm text-ink-2">No papers saved. Add insurance and PUC dates to get reminders.</span>}
            {d.canEdit && (docs ? <div className="flex gap-2"><Btn kind="secondary" onClick={() => setDocs([...docs, { name: "", expiresOn: null }])}>Add document</Btn><Btn disabled={save.isPending} onClick={() => save.mutate(docs.filter((x) => x.name.trim()))}>Save</Btn></div> : <div><Btn kind="secondary" onClick={() => setDocs([...editing, ...(editing.length ? [] : [{ name: "Insurance policy", expiresOn: null }, { name: "Pollution (PUC)", expiresOn: null }])])}>Edit documents</Btn></div>)}
            <ErrorNote error={save.error} />
          </Card>
        </div>
      </div>
    </Page>
  );
}
