"use client";
import { useT, tk, useLang } from "@/lib/i18n";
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

const addDays = (d: string, n: number) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const weekStart = (d: string) => { const dow = new Date(`${d}T00:00:00Z`).getUTCDay(); return addDays(d, -((dow + 6) % 7)); };
const fmtDayIn = (locale: string) => (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T00:00:00Z`).toLocaleDateString(locale, { timeZone: "UTC", ...o });
const istDay = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
const KIND: Record<string, [string, string, string]> = { pickup_drop: [tk("Pick-up & drop"), "#dde8fd", "#1d3f99"], periodic: [tk("Periodic service"), "#d8f3e1", "#135c32"], drop_in: [tk("Drop-in"), "#efece5", "#4a443b"] };
const ST: Record<string, [string, string, string]> = { booked: [tk("Scheduled"), "#dde8fd", "#1d3f99"], confirmed: [tk("Confirmed"), "#dde8fd", "#1d3f99"], arrived: [tk("In work"), "#d8f3e1", "#135c32"], no_show: [tk("No-show"), "#fde0dc", "#9b1c1c"], cancelled: [tk("Cancelled"), "#efece5", "#4a443b"] };

function Pill({ s }: { s: [string, string, string] }) { const tr = useT(); return <span className="inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: s[1], color: s[2] }}>{tr(s[0])}</span>; }

function TodayRow({ a, onChange }: { a: ApptFull; onChange: () => void }) {
  const tr = useT();
  const can = useCan();
  const patch = useMutation({ mutationFn: (status: "booked" | "no_show") => api.updateAppointment(a.id, { status }), onSuccess: onChange });
  const open = a.status === "booked" || a.status === "confirmed";
  const manage = can("appointments.manage");
  const st = ST[a.status] ?? ST.booked!;
  return (
    <div role="row" className="flex flex-col gap-1.5 border-t border-[#f0ece4] py-2.5 text-[15px]">
      <div className="grid grid-cols-[70px_minmax(0,1.4fr)_150px_minmax(0,1.6fr)_110px_minmax(0,1.3fr)] items-center gap-3 max-md:grid-cols-2">
        <span role="cell" className="font-[650] tabular-nums">{fmtTime(a.startsAt)}</span>
        <span role="cell" className="flex min-w-0 flex-col">{manage ? <Link href={`/app/appointments/${a.id}`} className="font-semibold text-ink no-underline">{a.customer?.name ?? "—"}</Link> : <span className="font-semibold text-ink">{a.customer?.name ?? "—"}</span>}<span className="text-[13px] text-muted"><Phone value={a.customer?.phone} /></span></span>
        <span role="cell">{a.vehicle ? <Plate plate={a.vehicle.plate} size="sm" /> : <span className="text-sm text-muted">{tr("Not set")}</span>}</span>
        <span role="cell" className="text-ink-2">{a.serviceNote}</span>
        <span role="cell"><Pill s={st} /></span>
        <span role="cell" className="flex flex-wrap items-center gap-2">
          {open && manage && can("jobs.create") && <Link href={startJob(a)} className={btnClass("small")}>{tr("Arrived: start job")}</Link>}
          {open && manage && <button type="button" disabled={patch.isPending} className={btnClass("small")} onClick={() => patch.mutate("no_show")}>{tr("Mark no-show")}</button>}
          {a.status === "no_show" && manage && <button type="button" disabled={patch.isPending} className={btnClass("small")} onClick={() => patch.mutate("booked")}>{tr("Undo no-show")}</button>}
          {a.jobId && <Link href={`/app/jobs/${a.jobId}`} className="text-sm font-semibold underline">{tr("Open job")}</Link>}
        </span>
      </div>
      <ErrorNote error={patch.error} />
    </div>
  );
}

/** A calendar row: a link only for those who may open the appointment. */
function Row({ to, className, children }: { to: string | null; className: string; children: React.ReactNode }) {
  return to ? <Link href={to} className={className}>{children}</Link> : <div className={className}>{children}</div>;
}

export default function Appointments() {
  const tr = useT();
  const fmtDay = fmtDayIn(useLang() === "hi" ? "hi-IN" : "en-IN");
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const today = todayIST();
  const [view, setView] = useState<"day" | "week">("week");
  const [anchor, setAnchor] = useState(today);
  const from = view === "week" ? weekStart(anchor) : anchor;
  const to = view === "week" ? addDays(from, 6) : anchor;
  // server: GET /appointments needs appointments.view (mechanics have it); the buttons below stay behind appointments.manage
  const allowed = can("appointments.view");
  const q = useQuery({ queryKey: ["appointments", from, to], queryFn: () => api.appointments({ from, to }), enabled: allowed });
  const tq = useQuery({ queryKey: ["appointments", today, today], queryFn: () => api.appointments({ from: today, to: today }), enabled: allowed });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["appointments"] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); void qc.invalidateQueries({ queryKey: ["slots"] }); };
  if (!allowed) return <Page><NoAccess need={tr("View appointments")} phone={tr("Appointments are for the owner, manager and mechanics. Ask the owner if you need it. Roles are set in Staff and roles.")} role={me?.role.name} person={me?.user.name} /></Page>;
  const list = (q.data ?? []) as ApptFull[];
  const days = view === "week" ? Array.from({ length: 7 }, (_, i) => addDays(from, i)) : [anchor];
  const range = view === "week" ? tr("{a} to {b}", { a: fmtDay(from, { weekday: "short", day: "numeric" }), b: fmtDay(to, { weekday: "short", day: "numeric", month: "long", year: "numeric" }) }) : fmtDay(anchor, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const pickups = ((tq.data ?? []) as ApptFull[]).filter((a) => a.pickupNeeded && a.status !== "cancelled");
  const byDay = (d: string) => list.filter((a) => istDay(a.startsAt) === d).sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  return (
    <Page>
      <TitleBlock title={tr("Appointments")} subtitle={`${tr("Bookings for pick-up and drop, periodic services and walk-in slots.")} ${view === "week" ? tr("Week of ") : ""}${range}.`}>
        {can("appointments.manage") && <ALink href="/app/settings/booking">{tr("Booking settings")}</ALink>}
        {(can("appointments.manage") || can("appointments.create")) && <ALink kind="primary" href="/app/appointments/new"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>{tr("New appointment")}</ALink>}
      </TitleBlock>
      <div className="flex flex-wrap items-center gap-3.5">
        <Segmented label={tr("Calendar view")} value={view} onChange={setView} options={[{ value: "day", label: tr("Day") }, { value: "week", label: tr("Week") }]} />
        <div className="flex items-center gap-2">
          <button type="button" className={btnClass("small")} aria-label={tr("Previous")} onClick={() => setAnchor(addDays(anchor, view === "week" ? -7 : -1))}>‹</button>
          <input type="date" aria-label={tr("Pick a day")} value={anchor} onChange={(e) => e.target.value && setAnchor(e.target.value)} className="h-10 rounded-[10px] border border-line-strong bg-white px-2 text-sm" />
          <button type="button" className={btnClass("small")} aria-label={tr("Next")} onClick={() => setAnchor(addDays(anchor, view === "week" ? 7 : 1))}>›</button>
          <button type="button" className={btnClass("small")} onClick={() => setAnchor(today)}>{tr("Today")}</button>
        </div>
        <span className="text-sm font-semibold">{range}</span>
        <span className="ml-auto text-sm text-ink-2" aria-live="polite">{view === "week" ? (list.length === 1 ? tr("1 appointment this week") : tr("{n} appointments this week", { n: list.length })) : list.length === 1 ? tr("1 appointment today") : tr("{n} appointments today", { n: list.length })}</span>
      </div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      <div className="flex flex-wrap items-start gap-5">
        <section aria-label={tr("Calendar")} className="min-w-0 flex-1 rounded-2xl border border-line bg-white p-4">
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {days.map((d) => { const items = byDay(d); return (
              <li key={d} className="flex flex-col gap-1">
                <h2 className={`m-0 flex items-center justify-between gap-3 rounded-lg px-3 py-2 font-sans text-sm font-[650] tracking-normal ${d === today ? "bg-[#fff0e6]" : "bg-paper"}`}>
                  <span>{fmtDay(d, { weekday: "long", day: "numeric", month: "short" })}{d === today ? tr(" · Today") : ""}</span>
                  <span className="font-normal text-ink-2">{items.length ? tr("{a} booked", { a: items.length }) : tr("Nothing booked")}</span>
                </h2>
                {items.map((a) => (
                  <Row key={a.id} to={can("appointments.manage") ? `/app/appointments/${a.id}` : null} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-[#f0ece4] px-3 py-3 text-ink no-underline hover:bg-paper">
                    <span className="w-[76px] flex-none whitespace-nowrap text-sm font-[650] tabular-nums">{fmtTime(a.startsAt)}</span>
                    <span className="flex min-w-[180px] flex-1 flex-col"><span className="text-[15px] font-semibold">{a.customer?.name ?? "—"}</span><span className="text-[13px] text-ink-2">{a.serviceNote}</span></span>
                    <span className="min-w-[150px]">{a.vehicle && <Plate plate={a.vehicle.plate} size="sm" />}</span>
                    <Pill s={KIND[a.kind ?? "drop_in"] ?? KIND.drop_in!} />
                    <Pill s={ST[a.status] ?? ST.booked!} />
                  </Row>
                ))}
              </li>
            ); })}
          </ul>
        </section>
      </div>
      <section aria-labelledby="td-h" className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-[18px]">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="td-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Today,")} {fmtDay(today, { weekday: "long", day: "numeric", month: "long" })}</h2><span className="text-[13px] text-muted">{tr("A no-show is kept on the customer record. No message is sent.")}</span></div>
        <div role="table" aria-label={tr("Today appointments")} className="flex flex-col">
          <div role="row" className={`${TABLE_HEAD} !bg-transparent !px-0 grid-cols-[70px_minmax(0,1.4fr)_150px_minmax(0,1.6fr)_110px_minmax(0,1.3fr)] max-md:hidden`}><span role="columnheader">{tr("Time")}</span><span role="columnheader">{tr("Customer")}</span><span role="columnheader">{tr("Vehicle")}</span><span role="columnheader">{tr("Service")}</span><span role="columnheader">{tr("Status")}</span><span role="columnheader">{tr("Action")}</span></div>
          {((tq.data ?? []) as ApptFull[]).map((a) => <TodayRow key={a.id} a={a} onChange={refresh} />)}
          {tq.data?.length === 0 && <p className="m-0 border-t border-[#f0ece4] py-4 text-sm text-ink-2">{tr("No appointments today.")}</p>}
        </div>
      </section>
      <section aria-labelledby="pd-h" className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-[18px]">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="pd-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Pickup and drop today")}</h2><span className="text-[13px] text-muted">{pickups.length === 1 ? tr("1 pickup today.") : tr("{n} pickups today.", { n: pickups.length })} {tr("Set pickup and drop on each appointment. Open an appointment to change it.")}</span></div>
        <div role="table" aria-label={tr("Pickup and drop today")} className="flex flex-col">
          <div role="row" className={`${TABLE_HEAD} !bg-transparent !px-0 grid-cols-[50px_90px_minmax(0,2fr)_110px_110px] max-md:hidden`}><span role="columnheader">{tr("S. No.")}</span><span role="columnheader">{tr("Type")}</span><span role="columnheader">{tr("Customer and address")}</span><span role="columnheader">{tr("Time")}</span><span role="columnheader">{tr("Status")}</span></div>
          {pickups.map((a, i) => (
            <div role="row" key={a.id} className="grid grid-cols-[50px_90px_minmax(0,2fr)_110px_110px] items-center gap-3 border-t border-[#f0ece4] py-2.5 text-[15px] max-md:grid-cols-2">
              <span role="cell" className="font-[650] tabular-nums">{i + 1}</span><span role="cell">{tr("Pickup")}</span>
              <span role="cell" className="flex min-w-0 flex-col">{can("appointments.manage") ? <Link href={`/app/appointments/${a.id}`} className="font-semibold text-ink no-underline">{a.customer?.name ?? "—"}</Link> : <span className="font-semibold">{a.customer?.name ?? "—"}</span>}<span className="text-[13px] text-muted">{a.pickupAddress ?? ""}</span></span>
              <span role="cell" className="tabular-nums">{fmtTime(a.startsAt)}</span><span role="cell"><Pill s={ST[a.status] ?? ST.booked!} /></span>
            </div>
          ))}
          {pickups.length === 0 && <p className="m-0 border-t border-[#f0ece4] py-4 text-sm text-ink-2">{tr("No pickups today.")}</p>}
        </div>
      </section>
      <p className="m-0 text-[13px] text-muted">{tr("Owner and Manager book and change slots. Mechanics see their own jobs on the jobs board, not this calendar.")}</p>
    </Page>
  );
}
