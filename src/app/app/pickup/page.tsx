"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiE, type Run } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { FIELD_INPUT, NoAccess, Page, Plate, Segmented, Tile, TILE_GRID, TitleBlock, ALink } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { todayIST } from "@/lib/dates";

const GRID = "grid-cols-[30px_80px_minmax(0,1.5fr)_minmax(0,1.5fr)_110px_110px_80px]";
const ST: Record<string, [string, string, string]> = { done: ["Done", "#d8f3e1", "#135c32"], on_the_way: ["On the way", "#dde8fd", "#1d3f99"], waiting: ["Waiting", "#fdf0c8", "#7a4b05"], scheduled: ["Scheduled", "#dde8fd", "#1d3f99"], cancelled: ["Cancelled", "#efece5", "#4a443b"] };
const addDay = (d: string, n: number) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);

function RunRow({ r, drivers, canEdit, price, onChange }: { r: Run; drivers: { id: string; name: string }[]; canEdit: boolean; price: boolean; onChange: () => void }) {
  const patch = useMutation({ mutationFn: (b: { driverId?: string | null; status?: string }) => apiE.patchRun(r.id, b), onSuccess: onChange });
  const st = ST[r.status] ?? ST.scheduled!;
  const sel = "h-9 max-w-full rounded-lg border border-transparent bg-transparent px-1 text-sm hover:border-line-strong";
  return (
    <div role="row" className={`grid items-center gap-3 border-t border-[#f0ece4] px-1 py-3 text-[15px] ${GRID}`}>
      <span role="cell"><span className="grid size-[26px] place-items-center rounded-full bg-ink text-[13px] font-[650] text-white">{r.n}</span></span>
      <span role="cell"><span className="inline-block rounded-full px-2.5 py-[3px] text-xs font-[650]" style={r.kind === "pickup" ? { background: "#efece5", color: "#4a443b" } : { background: "#dde8fd", color: "#1d3f99" }}>{r.kind === "pickup" ? "Pickup" : "Drop"}</span></span>
      <span role="cell" className="flex min-w-0 flex-col"><span className="font-semibold">{r.customer?.name}</span><span className="text-[13px] text-ink-2">{r.address}</span>{r.customer?.phone && <span className="text-[13px] text-muted"><Phone value={r.customer.phone} /></span>}</span>
      <span role="cell" className="flex flex-col gap-1">{r.vehicle && <span><Plate plate={r.vehicle.plate} size="sm" /></span>}<span className="text-[13px] text-ink-2">{r.from} to {r.to}</span></span>
      <span role="cell">{canEdit ? (
        <select aria-label={`Driver for run ${r.n}`} value={r.driverId ?? ""} onChange={(e) => patch.mutate({ driverId: e.target.value || null })} className={sel}><option value="">No driver</option>{drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
      ) : r.driverName ?? "—"}</span>
      <span role="cell">{canEdit ? (
        <select aria-label={`Status of run ${r.n}`} value={r.status} onChange={(e) => patch.mutate({ status: e.target.value })} className="h-8 rounded-full border-0 px-2.5 text-xs font-[650]" style={{ background: st[1], color: st[2] }}>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select>
      ) : <span className="inline-block rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: st[1], color: st[2] }}>{st[0]}</span>}</span>
      <span role="cell" className="tabular-nums">{price ? (r.feePaise ? formatPaise(r.feePaise) : "Free") : "•••"}</span>
      {patch.error && <span className="col-span-full"><ErrorNote error={patch.error} /></span>}
    </div>
  );
}

function Fees({ s, drivers, onSaved }: { s: NonNullable<Awaited<ReturnType<typeof apiE.pickup>>["settings"]>; drivers: { id: string; name: string }[]; onSaved: () => void }) {
  const rs = (p?: number) => (p === undefined ? "" : String(p / 100));
  const [f, setF] = useState({ one: rs(s.oneWayPaise), both: rs(s.bothWaysPaise), free: rs(s.freeAbovePaise), drv: s.defaultDriverId ?? "" });
  const save = useMutation({ mutationFn: () => apiE.pickupSettings({ ...(s.oneWayPaise !== undefined ? { oneWayPaise: Math.round(Number(f.one) * 100), bothWaysPaise: Math.round(Number(f.both) * 100), freeAbovePaise: Math.round(Number(f.free) * 100) } : {}), defaultDriverId: f.drv || null }), onSuccess: onSaved });
  const Fld = ({ id, label, hint, k }: { id: string; label: string; hint: string; k: "one" | "both" | "free" }) => (
    <div className="flex flex-col gap-1.5"><label htmlFor={id} className="text-[13px] font-semibold text-ink-2">{label}</label><input id={id} inputMode="numeric" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/[^\d.]/g, "") })} onBlur={() => save.mutate()} className={FIELD_INPUT} /><span className="text-[13px] text-muted">{hint}</span></div>
  );
  return (
    <section aria-labelledby="fee-h" className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
      <h2 id="fee-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Fee rules</h2>
      <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))]">
        {s.oneWayPaise !== undefined && <>{Fld({ id: "fee-1", label: "Fee for one way", k: "one", hint: "Within 10 km of the garage." })}{Fld({ id: "fee-2", label: "Fee for both ways", k: "both", hint: "Pickup and drop on the same job." })}{Fld({ id: "fee-3", label: "Free above bill of", k: "free", hint: "Pickup and drop is free when the bill is above this." })}</>}
        <div className="flex flex-col gap-1.5"><label htmlFor="fee-d" className="text-[13px] font-semibold text-ink-2">Default driver</label>
          <select id="fee-d" value={f.drv} onChange={(e) => { setF({ ...f, drv: e.target.value }); }} onBlur={() => save.mutate()} className={FIELD_INPUT}><option value="">None</option>{drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          <span className="text-[13px] text-muted">A driver is a staff member with a phone login.</span></div>
      </div>
      <ErrorNote error={save.error} />{save.isSuccess && <span role="status" className="text-sm font-semibold text-ok">Saved.</span>}
    </section>
  );
}

export default function Pickup() {
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const today = todayIST(); const [day, setDay] = useState(today);
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["pickup", day], queryFn: () => apiE.pickup(day), enabled: allowed });
  if (!allowed) return <Page><NoAccess need="Plan pickups and drops" role={me?.role.name} person={me?.user.name} /></Page>;
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["pickup"] }); void qc.invalidateQueries({ queryKey: ["pickup-fee"] }); };
  const d = q.data; const price = d?.summary.feesPaise !== undefined;
  const word = day === today ? "today" : day === addDay(today, 1) ? "tomorrow" : "that day";
  const longDay = new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const stops = d?.runs.length ?? 0;
  const pts = [[107, 202], [172, 147], [232, 107], [292, 57]];
  return (
    <Page>
      <Link href="/app/appointments" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 no-underline"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg>Appointments</Link>
      <TitleBlock title="Pickup and drop" subtitle={`Cars the garage collects from home and returns after the job. ${longDay}.`}>
        <ALink kind="primary" href="/app/appointments/new"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>Add pickup or drop</ALink>
      </TitleBlock>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {d && (<>
        <div className={TILE_GRID}>
          <Tile label={`Runs ${word}`} value={d.summary.runs} note={`${d.summary.pickups} pickups, ${d.summary.drops} drops`} />
          <Tile label="Still to go" value={d.summary.left} note="Not done yet" />
          <Tile label="Drivers out" value={d.summary.driversOut.length} note={d.summary.driversOut.join(", ") || "None"} />
          <Tile label={`Fees ${word}`} value={price ? formatPaise(d.summary.feesPaise!) : "•••"} note="Fee shown only to roles with money access" />
        </div>
        <Segmented label="Day" value={day === today ? "today" : "tomorrow"} onChange={(v) => setDay(v === "today" ? today : addDay(today, 1))} options={[{ value: "today", label: "Today" }, { value: "tomorrow", label: "Tomorrow" }]} />
        {!d.dbReady && <p role="status" className="m-0 text-sm text-ink-2">Pickup runs will show here once the latest database update is applied.</p>}
        <div className="flex flex-wrap items-start gap-5">
          <section aria-labelledby="runs-h" className="flex min-w-0 flex-[999_1_620px] flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
            <h2 id="runs-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Runs</h2>
            <div role="table" aria-label="Pickup and drop runs" className="flex flex-col overflow-x-auto"><div style={{ minWidth: 820 }}>
              <div role="row" className={`grid gap-3 px-1 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2 ${GRID}`}><span role="columnheader">No</span><span role="columnheader">Type</span><span role="columnheader">Customer and address</span><span role="columnheader">Vehicle and window</span><span role="columnheader">Driver</span><span role="columnheader">Status</span><span role="columnheader">Fee</span></div>
              {d.runs.map((r) => <RunRow key={r.id} r={r} drivers={d.drivers} canEdit price={price} onChange={refresh} />)}
              {d.runs.length === 0 && <div className="px-4 py-8 text-center text-sm text-ink-2">No pickups or drops {word}. Book one from <Link href="/app/appointments/new" className="font-semibold">New appointment</Link>.</div>}
            </div></div>
          </section>
          <section aria-labelledby="map-h" className="flex min-w-0 flex-[1_1_340px] flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
            <h2 id="map-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Route map</h2>
            <div role="img" aria-label="Drawn route sketch showing the garage and the stops" className="relative h-[300px] overflow-hidden rounded-xl border border-line bg-[#f2efe8]">
              <svg width="100%" height="300" viewBox="0 0 340 300" preserveAspectRatio="none" aria-hidden><path d="M0 220 L340 160 M0 90 L340 120 M80 0 L110 300 M230 0 L200 300" stroke="#d4cec2" strokeWidth="9" fill="none" /><path d="M60 250 L110 205 L170 150 L230 110 L290 60" className="stroke-accent" strokeWidth="3" strokeDasharray="7 6" fill="none" /></svg>
              <span className="absolute left-10 top-[238px] inline-flex items-center rounded-lg bg-[#16130e] px-2.5 py-1 text-xs font-[650] text-[#ede8df]">Garage, {me?.garage.city ?? "garage"}</span>
              {pts.slice(0, Math.min(4, stops)).map(([x, y], i) => <span key={i} className="absolute grid size-6 place-items-center rounded-full bg-accent text-xs font-[650] text-white" style={{ left: x! - 12, top: y! - 12 }}>{i + 1}</span>)}
            </div>
            <p className="m-0 text-[13px] text-muted">A sketch, not a live map. Stops are numbered in the order of the list on the left.</p>
          </section>
        </div>
        <Fees key={JSON.stringify(d.settings)} s={d.settings} drivers={d.drivers} onSaved={refresh} />
      </>)}
      <p className="m-0 text-[13px] text-muted">Owner and Manager plan and assign runs. Mechanics see only the run for the car they are working on, inside the job card. Accountants do not need this page.</p>
    </Page>
  );
}
