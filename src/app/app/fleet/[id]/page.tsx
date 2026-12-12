"use client";
import Link from "next/link";
import { use, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, FIELD_INPUT, LField, NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, TitleBlock } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { waLink } from "@/components/work/ApptForm";
import { Back, Card, FLEET_TONE, Note, Pill } from "@/components/work/crm";

const GRID = "grid-cols-[170px_minmax(0,1fr)_100px_minmax(0,1.2fr)_110px_110px]";

/** One fleet account: vehicles with driver and open job, credit terms, and the open bills. */
export default function FleetDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("money.view") || can("jobs.prices");
  const q = useQuery({ queryKey: ["crm", "fleet", id], queryFn: () => apiC.fleetOne(id), enabled: allowed });
  const [saved, setSaved] = useState(false);
  const save = useMutation({ mutationFn: (b: object) => apiC.saveFleet(id, b), onSuccess: () => { setSaved(true); void qc.invalidateQueries({ queryKey: ["crm"] }); } });
  if (!allowed) return <Page><NoAccess need="View fleet accounts" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const a = q.data; if (!a) return <Page><ErrorNote error={q.error} /></Page>;
  const edit = can("customers.edit");
  const remind = a.canWhatsapp && a.owedPaise > 0 && a.phone && !a.phone.includes("x") ? waLink(a.phone, `Hello ${a.name.split(" ")[0]}, ${formatPaise(a.owedPaise)} is due on your fleet account at ${me?.garage.name ?? "our garage"}. Thank you.`) : null;
  return (
    <Page>
      <Back href="/app/fleet">Fleet accounts</Back>
      <TitleBlock title={a.name} subtitle={`Fleet account since ${a.since ? new Date(a.since).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "-"} · ${a.vehicles.length} vehicles · ${a.termsDays} day credit`}>
        <Link href={`/app/fleet/${id}/statement`} className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-white px-4 font-semibold text-ink no-underline">Open statement</Link>
        {remind && <a href={remind} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-xl bg-accent px-4 font-semibold text-white no-underline">Remind on WhatsApp</a>}
      </TitleBlock>
      <div className="flex flex-wrap items-start gap-5">
        <Card title="Vehicles" className="flex-[999_1_620px]">
          <div role="table" aria-label="Fleet vehicles" className="overflow-x-auto"><div className="min-w-[760px]">
            <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Plate</span><span role="columnheader">Driver</span><span role="columnheader">Km</span><span role="columnheader">Open job</span><span role="columnheader">Status</span><span role="columnheader">Next service</span></div>
            {(a.vehicles as any[]).map((v) => (  
              <div role="row" key={v.id} className={`${TABLE_ROW} ${GRID}`}>
                <span role="cell"><Link href={`/app/vehicles/${v.id}`} className="no-underline"><Plate plate={v.plate} size="sm" /></Link></span><span role="cell">{v.driver || "-"}</span><span role="cell" className="tabular-nums">{v.km?.toLocaleString("en-IN") ?? "-"}</span>
                <span role="cell">{v.openJob ?? "None"}</span><span role="cell"><Pill tone={FLEET_TONE[v.status] ?? "grey"}>{v.status}</Pill></span><span role="cell" className="text-[13px] text-muted">{v.next}</span>
              </div>
            ))}
          </div></div>
        </Card>
        <div className="flex min-w-[min(320px,100%)] flex-[1_1_320px] flex-col gap-5">
          {a.bills && <Card title="Outstanding"><div className="font-heading text-[30px] font-bold tabular-nums text-bad">{formatPaise(a.owedPaise)}</div><span className="text-sm text-ink-2">Oldest bill {a.oldestDays} days · limit {a.limitPaise ? formatPaise(a.limitPaise) : "not set"}</span>{(a.bills as any[]).map((b) => <div key={b.id} className="flex justify-between border-t border-[#f0ece4] pt-2 text-sm"><Link href={`/app/bills/${b.id}`}>Bill {b.number}</Link><span className="tabular-nums">{formatPaise(b.pendingPaise)}</span></div>)}</Card>}
          {edit && <Terms key={`${a.termsDays}-${a.limitPaise}-${a.intervalKm}`} a={a} pending={save.isPending} onSave={(b) => { setSaved(false); save.mutate(b); }} />}
          <ErrorNote error={save.error} />{saved && <Note>Saved.</Note>}
        </div>
      </div>
    </Page>
  );
}

function Terms({ a, pending, onSave }: { a: any; pending: boolean; onSave: (b: object) => void }) {  
  const [days, setDays] = useState(String(a.termsDays)); const [lim, setLim] = useState(a.limitPaise !== undefined ? String(Math.round(a.limitPaise / 100)) : ""); const [km, setKm] = useState(String(a.intervalKm));
  return (
    <Card title="Credit terms">
      <LField id="ft" label="Pay within (days)"><input id="ft" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} className={FIELD_INPUT} /></LField>
      {a.limitPaise !== undefined && <LField id="fl" label="Credit limit (rupees)"><input id="fl" inputMode="numeric" value={lim} onChange={(e) => setLim(e.target.value)} className={FIELD_INPUT} /></LField>}
      <LField id="fk" label="Service every (km)"><input id="fk" inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value)} className={FIELD_INPUT} /></LField>
      <div><Btn disabled={pending} onClick={() => onSave({ termsDays: Number(days) || 0, intervalKm: Number(km) || 10000, ...(lim ? { limitPaise: Math.round(Number(lim.replace(/,/g, "")) * 100) } : {}) })}>Save</Btn></div>
    </Card>
  );
}
