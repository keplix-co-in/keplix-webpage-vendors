"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ApptFull } from "@/lib/groupE";
import { startJob } from "@/lib/jobflow";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtTime, todayIST } from "@/lib/dates";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { ALink, Chip, NoAccess, Page, Plate, Segmented, TABLE_HEAD, TitleBlock, btnClass } from "@/components/work";
import { ApptForm } from "@/components/work/ApptForm";

const addDays = (d: string, n: number) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const weekStart = (d: string) => { const dow = new Date(`${d}T00:00:00Z`).getUTCDay(); return addDays(d, -((dow + 6) % 7)); };
const fmtDay = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", ...o });
const istDay = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
const KIND: Record<string, [string, string, string]> = { pickup_drop: ["Pick-up & drop", "#dde8fd", "#1d3f99"], periodic: ["Periodic service", "#d8f3e1", "#135c32"], drop_in: ["Drop-in", "#efece5", "#4a443b"] };
const ST: Record<string, [string, string, string]> = { booked: ["Scheduled", "#dde8fd", "#1d3f99"], confirmed: ["Confirmed", "#dde8fd", "#1d3f99"], arrived: ["In work", "#d8f3e1", "#135c32"], no_show: ["No-show", "#fde0dc", "#9b1c1c"], cancelled: ["Cancelled", "#efece5", "#4a443b"] };
const SLOT_MS = 90 * 60_000;

/** Concurrent cars get Bay 1, 2, 3 ... : first bay that is free at that time. */
function laneOf(list: ApptFull[]) {
  const ends: number[] = []; const out = new Map<string, number>();
  for (const a of [...list].sort((x, y) => x.startsAt.localeCompare(y.startsAt))) {
    const t = +new Date(a.startsAt); let i = ends.findIndex((e) => e <= t);
    if (i < 0) { i = ends.length; ends.push(0); }
    ends[i] = t + SLOT_MS; out.set(a.id, i);
  }
  return out;
}

function Pill({ s }: { s: [string, string, string] }) { return <span className="inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: s[1], color: s[2] }}>{s[0]}</span>; }

function TodayRow({ a, onChange }: { a: ApptFull; onChange: () => void }) {
  const can = useCan();
  const patch = useMutation({ mutationFn: (status: "booked" | "no_show") => api.updateAppointment(a.id, { status }), onSuccess: onChange });
  const open = a.status === "booked" || a.status === "confirmed";
  const manage = can("appointments.manage");
  const st = ST[a.status] ?? ST.booked!;
  return (
    <div role="row" className="flex flex-col gap-1.5 border-t border-[#f0ece4] py-2.5 text-[15px]">
      <div className="grid grid-cols-[70px_minmax(0,1.4fr)_150px_minmax(0,1.6fr)_110px_minmax(0,1.3fr)] items-center gap-3 max-md:grid-cols-2">
        <span role="cell" className="font-[650] tabular-nums">{fmtTime(a.startsAt)}</span>
        <span role="cell" className="flex min-w-0 flex-col"><Link href={`/app/appointments/${a.id}`} className="font-semibold text-ink no-underline">{a.customer?.name ?? "—"}</Link><span className="text-[13px] text-muted"><Phone value={a.customer?.phone} /></span></span>
        <span role="cell">{a.vehicle ? <Plate plate={a.vehicle.plate} size="sm" /> : <span className="text-sm text-muted">Not set</span>}</span>
        <span role="cell" className="text-ink-2">{a.serviceNote}</span>
        <span role="cell"><Pill s={st} /></span>
        <span role="cell" className="flex flex-wrap items-center gap-2">
          {open && manage && can("jobs.create") && <Link href={startJob(a)} className={btnClass("small")}>Arrived: start job</Link>}
          {open && manage && <button type="button" className={btnClass("small")} onClick={() => patch.mutate("no_show")}>Mark no-show</button>}
          {a.status === "no_show" && manage && <button type="button" className={btnClass("small")} onClick={() => patch.mutate("booked")}>Undo no-show</button>}
          {a.jobId && <Link href={`/app/jobs/${a.jobId}`} className="text-sm font-semibold underline">Open job</Link>}
        </span>
      </div>
      <ErrorNote error={patch.error} />
    </div>
  );
}

export default function Appointments() {
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const today = todayIST();
  const [view, setView] = useState<"day" | "week">("week");
  const [group, setGroup] = useState<"days" | "bays">("days");
  const [anchor, setAnchor] = useState(today);
  const from = view === "week" ? weekStart(anchor) : anchor;
  const to = view === "week" ? addDays(from, 6) : anchor;
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["appointments", from, to], queryFn: () => api.appointments({ from, to }), enabled: allowed });
  const tq = useQuery({ queryKey: ["appointments", today, today], queryFn: () => api.appointments({ from: today, to: today }), enabled: allowed });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["appointments"] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); void qc.invalidateQueries({ queryKey: ["slots"] }); };
  if (!allowed) return <Page><NoAccess need="Manage appointments" phone="Appointments are for the owner, manager and mechanics. Ask the owner if you need it. Roles are set in Staff and roles." role={me?.role.name} person={me?.user.name} /></Page>;
  const list = (q.data ?? []) as ApptFull[];
  const days = view === "week" ? Array.from({ length: 7 }, (_, i) => addDays(from, i)) : [anchor];
  const range = view === "week" ? `${fmtDay(from, { weekday: "short", day: "numeric" })} to ${fmtDay(to, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}` : fmtDay(anchor, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const pickups = ((tq.data ?? []) as ApptFull[]).filter((a) => a.pickupNeeded && a.status !== "cancelled");
  const lanes = laneOf(list);
  const nBays = Math.max(3, ...[...lanes.values()].map((i) => i + 1));
  type Col = { key: string; title: string; sub: string; today: boolean; items: ApptFull[]; empty: string; showDay: boolean };
  const byDay = (d: string) => list.filter((a) => istDay(a.startsAt) === d).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  let cols: Col[];
  if (view === "day" || group === "bays") {
    cols = Array.from({ length: nBays }, (_, i) => { const items = list.filter((a) => lanes.get(a.id) === i); return { key: `b${i}`, title: `Bay ${i + 1}`, sub: view === "day" ? "Cars at the same time" : "Cars at the same time", today: false, items, empty: view === "day" ? "Free all day" : "Free this week", showDay: view === "week" }; });
  } else cols = days.map((d) => { const items = byDay(d); return { key: d, title: fmtDay(d, { weekday: "short", day: "numeric" }), sub: d === today ? "Today" : `${items.length} booked`, today: d === today, items, empty: "Nothing booked", showDay: false }; });
  const bayOf = (a: ApptFull) => `Bay ${(lanes.get(a.id) ?? 0) + 1}`;

  return (
    <Page>
      <TitleBlock title="Appointments" subtitle={`Bookings for pick-up and drop, periodic services and walk-in slots. ${view === "week" ? "Week of " : ""}${range}.`}>
        {can("appointments.manage") && <ALink href="/app/settings/booking">Booking settings</ALink>}
        <ALink kind="primary" href="/app/appointments/new"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>New appointment</ALink>
      </TitleBlock>
      <div className="flex flex-wrap items-center gap-3.5">
        <Segmented label="Calendar view" value={view} onChange={setView} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }]} />
        {view === "week" && <Segmented label="Columns" value={group} onChange={setGroup} options={[{ value: "days", label: "Columns: days" }, { value: "bays", label: "Columns: bays" }]} />}
        <div className="flex items-center gap-2">
          <button type="button" className={btnClass("small")} aria-label="Previous" onClick={() => setAnchor(addDays(anchor, view === "week" ? -7 : -1))}>‹</button>
          <input type="date" aria-label="Pick a day" value={anchor} onChange={(e) => e.target.value && setAnchor(e.target.value)} className="h-10 rounded-[10px] border border-line-strong bg-white px-2 text-sm" />
          <button type="button" className={btnClass("small")} aria-label="Next" onClick={() => setAnchor(addDays(anchor, view === "week" ? 7 : 1))}>›</button>
          <button type="button" className={btnClass("small")} onClick={() => setAnchor(today)}>Today</button>
        </div>
        <span className="text-sm font-semibold">{range}</span>
        <span className="ml-auto text-sm text-ink-2" aria-live="polite">{list.length} {list.length === 1 ? "appointment" : "appointments"} {view === "week" ? "this week" : "today"}</span>
      </div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      <div className="flex flex-wrap items-start gap-5">
        <section aria-label="Calendar" className="min-w-0 flex-[999_1_640px] overflow-x-auto rounded-2xl border border-line bg-white p-4">
          <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))`, minWidth: cols.length === 7 ? 980 : 560 }}>
            {cols.map((c) => (
              <div key={c.key} className={`flex min-h-[260px] flex-col gap-2 rounded-xl p-2.5 ${c.today ? "bg-[#fff0e6]" : "bg-paper"}`}>
                <div className="flex flex-col gap-0.5 border-b border-line pb-1.5"><span className="text-sm font-[650]">{c.title}</span><span className="text-xs text-ink-2">{c.sub}</span></div>
                {c.items.map((a) => {
                  const k = KIND[a.kind ?? "drop_in"] ?? KIND.drop_in!;
                  return (
                    <Link key={a.id} href={`/app/appointments/${a.id}`} className="flex flex-col gap-1.5 rounded-[10px] border border-line bg-white p-2.5 text-ink no-underline hover:border-line-strong">
                      <div className="flex items-center justify-between gap-1.5"><span className="text-[13px] font-[650] tabular-nums">{fmtTime(a.startsAt)}</span><Pill s={k} /></div>
                      <span className="text-sm font-semibold leading-tight">{a.customer?.name ?? "—"}</span>
                      {a.vehicle && <span><Plate plate={a.vehicle.plate} size="sm" /></span>}
                      <span className="text-xs leading-snug text-ink-2">{a.serviceNote}</span>
                      <span className="text-xs text-muted">{c.showDay ? `${fmtDay(istDay(a.startsAt), { weekday: "short", day: "numeric" })} · ` : ""}{bayOf(a)}{a.status === "no_show" ? " · No-show" : a.status === "cancelled" ? " · Cancelled" : ""}</span>
                    </Link>
                  );
                })}
                {c.items.length === 0 && !q.isLoading && <span className="px-0.5 py-2 text-[13px] text-muted">{c.empty}</span>}
              </div>
            ))}
          </div>
        </section>
        <aside aria-labelledby="new-h" className="flex min-w-0 flex-[1_1_340px] flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
          <h2 id="new-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">New appointment</h2>
          <ApptForm date={anchor} onDone={refresh} />
        </aside>
      </div>
      <section aria-labelledby="td-h" className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-[18px]">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="td-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Today, {fmtDay(today, { weekday: "long", day: "numeric", month: "long" })}</h2><span className="text-[13px] text-muted">A no-show is kept on the customer record. No message is sent.</span></div>
        <div role="table" aria-label="Today appointments" className="flex flex-col">
          <div role="row" className={`${TABLE_HEAD} !bg-transparent !px-0 grid-cols-[70px_minmax(0,1.4fr)_150px_minmax(0,1.6fr)_110px_minmax(0,1.3fr)] max-md:hidden`}><span role="columnheader">Time</span><span role="columnheader">Customer</span><span role="columnheader">Vehicle</span><span role="columnheader">Service</span><span role="columnheader">Status</span><span role="columnheader">Action</span></div>
          {((tq.data ?? []) as ApptFull[]).map((a) => <TodayRow key={a.id} a={a} onChange={refresh} />)}
          {tq.data?.length === 0 && <p className="m-0 border-t border-[#f0ece4] py-4 text-sm text-ink-2">No appointments today.</p>}
        </div>
      </section>
      <section aria-labelledby="pd-h" className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-[18px]">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="pd-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Pickup and drop today</h2><span className="text-[13px] text-muted">{pickups.length} {pickups.length === 1 ? "pickup" : "pickups"} today. Set pickup and drop on each appointment. Open an appointment to change it.</span></div>
        <div role="table" aria-label="Pickup and drop today" className="flex flex-col">
          <div role="row" className={`${TABLE_HEAD} !bg-transparent !px-0 grid-cols-[50px_90px_minmax(0,2fr)_110px_110px] max-md:hidden`}><span role="columnheader">No</span><span role="columnheader">Type</span><span role="columnheader">Customer and address</span><span role="columnheader">Time</span><span role="columnheader">Status</span></div>
          {pickups.map((a, i) => (
            <div role="row" key={a.id} className="grid grid-cols-[50px_90px_minmax(0,2fr)_110px_110px] items-center gap-3 border-t border-[#f0ece4] py-2.5 text-[15px] max-md:grid-cols-2">
              <span role="cell" className="font-[650] tabular-nums">{i + 1}</span><span role="cell">Pickup</span>
              <span role="cell" className="flex min-w-0 flex-col"><Link href={`/app/appointments/${a.id}`} className="font-semibold text-ink no-underline">{a.customer?.name ?? "—"}</Link><span className="text-[13px] text-muted">{a.pickupAddress ?? ""}</span></span>
              <span role="cell" className="tabular-nums">{fmtTime(a.startsAt)}</span><span role="cell"><Pill s={ST[a.status] ?? ST.booked!} /></span>
            </div>
          ))}
          {pickups.length === 0 && <p className="m-0 border-t border-[#f0ece4] py-4 text-sm text-ink-2">No pickups today.</p>}
        </div>
      </section>
      <p className="m-0 text-[13px] text-muted">Owner and Manager book and change slots. Mechanics see their own jobs on the jobs board, not this calendar.</p>
    </Page>
  );
}
