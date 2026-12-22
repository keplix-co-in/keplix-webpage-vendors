"use client";
import { useT } from "@/lib/i18n";
import Link from "next/link";
import { use, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC, apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { useSeesCustomers } from "@/hooks/useSeesCustomers";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, FIELD_INPUT, NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, TitleBlock } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDate } from "@/lib/dates";
import { Back, Card, Pill } from "@/components/work/crm";

const HG = "grid-cols-[minmax(0,.9fr)_minmax(0,.8fr)_minmax(0,2fr)_minmax(0,.9fr)_minmax(0,.9fr)]";
const days = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);

/** One vehicle: service history, odometer, next service, owner, documents. */
export default function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const tr = useT();
  const { id } = use(params);
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = useSeesCustomers();
  const q = useQuery({ queryKey: ["crm", "vehicle", id], queryFn: () => apiC.vehicle(id), enabled: allowed });
  const [docs, setDocs] = useState<{ name: string; expiresOn: string | null }[] | null>(null);
  const ownerFull = useQuery({ queryKey: ["customers", "one", q.data?.owner?.id], queryFn: () => apiE.customerFull(q.data!.owner!.id), enabled: !!q.data?.owner }).data;
  const save = useMutation({ mutationFn: (d: { name: string; expiresOn: string | null }[]) => apiC.vehicleDocs(id, d), onSuccess: () => { setDocs(null); void qc.invalidateQueries({ queryKey: ["crm", "vehicle", id] }); } });
  const [ve, setVe] = useState<{ variant: string; year: string; gearbox: string; vin: string; engineNo: string } | null>(null);
  const saveVe = useMutation({
    mutationFn: (e: NonNullable<typeof ve>) => apiC.patchVehicle(id, { variant: e.variant.trim() || null, year: e.year ? Number(e.year) : null, gearbox: e.gearbox || null, vin: e.vin.trim().toUpperCase() || null, engineNo: e.engineNo.trim() || null }),
    onSuccess: () => { setVe(null); void qc.invalidateQueries({ queryKey: ["crm", "vehicle", id] }); },
  });
  if (!allowed) return <Page><NoAccess need={tr("View vehicles")} role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const v = d.vehicle; const name = [v.make, v.model].filter(Boolean).join(" ") || tr("Vehicle");
  const maxKm = Math.max(1, ...(d.odometer as { km: number }[]).map((o) => o.km));
  const spent = (d.history as { amountPaise?: number | null }[]).some((h) => h.amountPaise !== undefined) ? (d.history as { amountPaise?: number | null }[]).reduce((t, h) => t + (h.amountPaise ?? 0), 0) : null;
  const editing = docs ?? d.docs as { name: string; expiresOn: string | null }[];
  return (
    <Page>
      {d.owner && <Back href={`/app/customers/${d.owner.id}`}>{d.owner.name}</Back>}
      <TitleBlock title={name} subtitle={[v.fuel && `${v.fuel[0].toUpperCase()}${v.fuel.slice(1)}`, v.odometerKm && tr("{a} km at last visit", { a: v.odometerKm.toLocaleString("en-IN") })].filter(Boolean).join(" · ") || tr("Everything done on this car, and what is due next.")}>
        {ownerFull?.phone && !/x/i.test(ownerFull.phone) && <a href={`tel:+91${ownerFull.phone.replace(/\D/g, "").slice(-10)}`} className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-white px-4 font-semibold text-ink no-underline">{tr("Call owner")}</a>}
        {can("jobs.create") && <Link href={`/app/jobs/new?q=${encodeURIComponent(v.plate)}`} className="inline-flex min-h-11 items-center rounded-xl bg-accent px-4 font-semibold text-white no-underline">{tr("New job for this vehicle")}</Link>}
        {!can("jobs.create") && <Pill tone="grey">{tr("View only")}</Pill>}
      </TitleBlock>
      <div className="flex flex-wrap items-center gap-3"><Plate plate={v.plate} /></div>
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))]">
        {d.owner && <Card title={<span className="text-xs font-[650] uppercase tracking-wide text-ink-2">{tr("Owner")}</span>}><Link href={`/app/customers/${d.owner.id}`} className="text-lg font-[650]">{ownerFull?.type === "company" ? ownerFull.companyName : d.owner.name}</Link><span className="text-sm text-ink-2">{ownerFull?.type === "company" && ownerFull.contactName ? `${ownerFull.contactName} · ` : ""}{ownerFull?.phone ?? ""}</span></Card>}
        <Card title={<span className="text-xs font-[650] uppercase tracking-wide text-ink-2">{tr("Next service due")}</span>}><span className="text-lg font-[650]">{d.nextServiceOn ? fmtDate(d.nextServiceOn) : tr("Not set")}</span><span className="text-sm text-ink-2">{d.nextServiceKm ? tr("or at {a} km", { a: d.nextServiceKm.toLocaleString("en-IN") }) : tr("No service yet")}</span></Card>
        {spent !== null && <Card title={<span className="text-xs font-[650] uppercase tracking-wide text-ink-2">{tr("Total spent here")}</span>}><span className="text-lg font-[650] tabular-nums">{formatPaise(spent)}</span><span className="text-sm text-ink-2">{tr("{a} job{b}", { a: d.history.length, b: d.history.length === 1 ? "" : "s" })}</span></Card>}
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Card title={tr("Service history")} aside={<span className="text-[13px] text-muted">{tr("{a} jobs", { a: d.history.length })}</span>}>
            <div role="table" aria-label={tr("Service history")} className="overflow-x-auto"><div className="min-w-[560px]">
              <div role="row" className={`${TABLE_HEAD} ${HG}`}><span role="columnheader">{tr("Date")}</span><span role="columnheader">{tr("Job")}</span><span role="columnheader">{tr("Work done")}</span><span role="columnheader">{tr("Kilometres")}</span><span role="columnheader" className="text-right">{tr("Bill")}</span></div>
              {(d.history as any[]).map((j) => (  
                <Link key={j.id} role="row" href={`/app/jobs/${j.id}`} className={`${TABLE_ROW} ${HG} text-ink no-underline hover:bg-paper`}>
                  <span role="cell">{fmtDate(j.at)}</span><span role="cell" className="font-mono text-[13px] font-semibold">J-{j.number}</span><span role="cell">{j.work}</span><span role="cell">{j.km ? j.km.toLocaleString("en-IN") : "-"}</span><span role="cell" className="text-right tabular-nums">{j.amountPaise != null ? formatPaise(j.amountPaise) : "-"}</span>
                </Link>
              ))}
            </div></div>
            {d.history.length === 0 && <span className="text-sm text-ink-2">{tr("No jobs on this car yet.")}</span>}
          </Card>
          <Card title={tr("Odometer history")}>
            <div className="flex items-end gap-4">{(d.odometer as { km: number; at: string }[]).map((o) => <div key={o.at} className="flex flex-col items-center gap-1 text-xs text-muted"><span className="font-semibold text-ink">{o.km.toLocaleString("en-IN")}</span><span className="w-8 rounded-t bg-line-strong" style={{ height: `${Math.max(12, (o.km / maxKm) * 90)}px` }} /><span>{new Date(o.at).toLocaleDateString("en-IN", { month: "short", year: "2-digit", timeZone: "Asia/Kolkata" })}</span></div>)}</div>
            {d.perMonth ? <span className="text-[13px] text-muted">{tr("About")} {d.perMonth.toLocaleString("en-IN")} {tr("km a month.")}</span> : <span className="text-[13px] text-muted">{tr("Kilometres are noted at each check-in.")}</span>}
          </Card>
        </div>
        <div className="flex min-w-[min(320px,100%)] flex-[1_1_320px] flex-col gap-5">
          <Card title={tr("Vehicle details")}><dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm"><dt className="text-muted">{tr("Make and model")}</dt><dd className="m-0">{name}</dd><dt className="text-muted">{tr("Fuel")}</dt><dd className="m-0">{v.fuel ?? "-"}</dd><dt className="text-muted">{tr("Variant")}</dt><dd className="m-0">{v.variant ?? "-"}</dd><dt className="text-muted">{tr("Year")}</dt><dd className="m-0">{v.year ?? "-"}</dd><dt className="text-muted">{tr("Gearbox")}</dt><dd className="m-0 capitalize">{v.gearbox ?? "-"}</dd><dt className="text-muted">{tr("VIN")}</dt><dd className="m-0 break-all font-mono text-[13px]">{v.vin ?? "-"}</dd><dt className="text-muted">{tr("Engine number")}</dt><dd className="m-0 font-mono text-[13px]">{v.engineNo ?? "-"}</dd><dt className="text-muted">{tr("Plate")}</dt><dd className="m-0">{v.plate}</dd></dl>
            {d.canEdit && (ve ? (
              <div className="flex flex-col gap-2">
                <input aria-label={tr("Variant")} placeholder={tr("Variant")} value={ve.variant} onChange={(e) => setVe({ ...ve, variant: e.target.value })} className={FIELD_INPUT} />
                <input aria-label={tr("Year")} placeholder={tr("Year")} inputMode="numeric" maxLength={4} value={ve.year} onChange={(e) => setVe({ ...ve, year: e.target.value.replace(/\D/g, "") })} className={FIELD_INPUT} />
                <select aria-label={tr("Gearbox")} value={ve.gearbox} onChange={(e) => setVe({ ...ve, gearbox: e.target.value })} className={FIELD_INPUT}><option value="">{tr("Gearbox")}</option><option value="manual">{tr("Manual")}</option><option value="automatic">{tr("Automatic")}</option></select>
                <input aria-label="VIN" placeholder={tr("VIN (17 characters)")} maxLength={17} value={ve.vin} onChange={(e) => setVe({ ...ve, vin: e.target.value })} className={`${FIELD_INPUT} uppercase`} />
                <input aria-label={tr("Engine number")} placeholder={tr("Engine number")} maxLength={30} value={ve.engineNo} onChange={(e) => setVe({ ...ve, engineNo: e.target.value })} className={`${FIELD_INPUT} uppercase`} />
                <div className="flex gap-2"><Btn disabled={saveVe.isPending} onClick={() => saveVe.mutate(ve)}>{tr("Save")}</Btn><Btn kind="secondary" onClick={() => setVe(null)}>{tr("Cancel")}</Btn></div>
                <ErrorNote error={saveVe.error} />
              </div>
            ) : <div><Btn kind="secondary" onClick={() => setVe({ variant: v.variant ?? "", year: v.year ? String(v.year) : "", gearbox: v.gearbox ?? "", vin: v.vin ?? "", engineNo: v.engineNo ?? "" })}>{tr("Edit details")}</Btn></div>)}
          </Card>
          <Card title={tr("Documents")}>
            {editing.map((x, i) => d.canEdit && docs ? (
              <div key={i} className="flex gap-2"><input aria-label={tr("Document name")} value={x.name} onChange={(e) => setDocs(editing.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))} className={FIELD_INPUT} /><input aria-label={tr("Expires on")} type="date" value={x.expiresOn ?? ""} onChange={(e) => setDocs(editing.map((y, j) => (j === i ? { ...y, expiresOn: e.target.value || null } : y)))} className={FIELD_INPUT} /></div>
            ) : (
              <div key={i} className="flex items-center justify-between gap-2 border-t border-[#f0ece4] pt-2 text-sm"><span className="flex flex-col"><span className="font-semibold">{x.name}</span><span className="text-[13px] text-muted">{x.expiresOn ? tr("Expires {a}", { a: fmtDate(x.expiresOn) }) : tr("No date")}</span></span>{x.expiresOn && <Pill tone={days(x.expiresOn) < 0 ? "red" : days(x.expiresOn) <= 30 ? "amber" : "green"}>{days(x.expiresOn) < 0 ? tr("Expired") : days(x.expiresOn) <= 30 ? tr("Due in {a} days", { a: days(x.expiresOn) }) : tr("Valid")}</Pill>}</div>
            ))}
            {editing.length === 0 && !docs && <span className="text-sm text-ink-2">{tr("No papers saved. Add insurance and PUC dates to get reminders.")}</span>}
            {d.canEdit && (docs ? <div className="flex gap-2"><Btn kind="secondary" onClick={() => setDocs([...docs, { name: "", expiresOn: null }])}>{tr("Add document")}</Btn><Btn disabled={save.isPending} onClick={() => save.mutate(docs.filter((x) => x.name.trim()))}>{tr("Save")}</Btn></div> : <div><Btn kind="secondary" onClick={() => setDocs([...editing, ...(editing.length ? [] : [{ name: "Insurance policy", expiresOn: null }, { name: "Pollution (PUC)", expiresOn: null }])])}>{tr("Edit documents")}</Btn></div>)}
            <ErrorNote error={save.error} />
          </Card>
        </div>
      </div>
    </Page>
  );
}
