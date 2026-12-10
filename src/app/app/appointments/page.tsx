"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Appointment } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtTime, todayIST } from "@/lib/dates";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { ALink, Chip, FIELD_INPUT, NoAccess, Page, Plate, Section, Segmented, TABLE_HEAD, TitleBlock, btnClass } from "@/components/work";
import { ApptForm } from "@/components/work/ApptForm";

const addDays = (d: string, n: number) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const weekStart = (d: string) => { const dow = new Date(`${d}T00:00:00Z`).getUTCDay(); return addDays(d, -((dow + 6) % 7)); };
const fmtDay = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", ...o });
const istDay = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);

function TodayRow({ a, onChange }: { a: Appointment; onChange: () => void }) {
  const can = useCan(); const router = useRouter();
  const [plate, setPlate] = useState("");
  const arrive = useMutation({ mutationFn: () => api.arriveAppointment(a.id, a.vehicleId ? {} : { newVehicle: { plate } }), onSuccess: (r) => { onChange(); router.push(`/app/jobs/${r.job.id}`); } });
  const patch = useMutation({ mutationFn: (b: Parameters<typeof api.updateAppointment>[1]) => api.updateAppointment(a.id, b), onSuccess: onChange });
  const open = a.status === "booked" || a.status === "confirmed";
  const manage = can("appointments.manage");
  return (
    <div role="row" className="flex flex-col gap-2 border-t border-[#f0ece4] px-1 py-2.5 text-[15px]">
      <div className="grid grid-cols-[70px_minmax(0,1.4fr)_150px_minmax(0,1.6fr)_110px] items-center gap-3 max-md:grid-cols-2">
        <span role="cell" className="font-[650] tabular-nums">{fmtTime(a.startsAt)}</span>
        <span role="cell" className="flex min-w-0 flex-col"><span className="font-semibold">{a.customer?.name ?? "—"}</span><span className="text-[13px] text-muted"><Phone value={a.customer?.phone} /></span></span>
        <span role="cell">{a.vehicle ? <Plate plate={a.vehicle.plate} size="sm" /> : <span className="text-sm text-muted">Not set</span>}</span>
        <span role="cell" className="text-ink-2">{a.serviceNote}</span>
        <span role="cell" className="flex items-center gap-2"><Chip status={a.status} />{a.jobId && <Link href={`/app/jobs/${a.jobId}`} className="text-sm underline">Open job</Link>}</span>
      </div>
      {a.cancelReason && <p className="m-0 text-xs text-bad">Cancelled: {a.cancelReason}</p>}
      {open && manage && (
        <div className="flex flex-wrap items-center gap-2">
          {!a.vehicleId && <input aria-label="Plate number" placeholder="Plate (vehicle not set)" value={plate} onChange={(e) => setPlate(e.target.value)} className={`${FIELD_INPUT} max-w-52`} />}
          {can("jobs.create") && <button type="button" className={btnClass("primary", "!min-h-10")} disabled={arrive.isPending || (!a.vehicleId && !plate)} onClick={() => arrive.mutate()}>Arrived: start job</button>}
          {a.status === "booked" && <button type="button" className={btnClass("small")} onClick={() => patch.mutate({ status: "confirmed" })}>Confirm</button>}
          <button type="button" className={btnClass("small")} onClick={() => patch.mutate({ status: "no_show" })}>Mark no-show</button>
          <button type="button" className={btnClass("small", "!text-bad")} onClick={() => { const r = window.prompt("Reason for cancelling?"); if (r) patch.mutate({ status: "cancelled", cancelReason: r }); }}>Cancel</button>
        </div>
      )}
      <ErrorNote error={arrive.error ?? patch.error} />
    </div>
  );
}

export default function Appointments() {
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const today = todayIST();
  const [view, setView] = useState<"day" | "week">("week");
  const [anchor, setAnchor] = useState(today);
  const from = view === "week" ? weekStart(anchor) : anchor;
  const to = view === "week" ? addDays(from, 6) : anchor;
  const allowed = can("appointments.view");
  const q = useQuery({ queryKey: ["appointments", from, to], queryFn: () => api.appointments({ from, to }), enabled: allowed });
  const tq = useQuery({ queryKey: ["appointments", today, today], queryFn: () => api.appointments({ from: today, to: today }), enabled: allowed });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["appointments"] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); };
  if (!allowed) return <Page><NoAccess need="Manage appointments" role={me?.role.name} person={me?.user.name} /></Page>;
  const list = q.data ?? [];
  const days = view === "week" ? Array.from({ length: 7 }, (_, i) => addDays(from, i)) : [anchor];
  const range = view === "week" ? `${fmtDay(from, { weekday: "short", day: "numeric" })} to ${fmtDay(to, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}` : fmtDay(anchor, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <Page>
      <TitleBlock title="Appointments" subtitle={`Bookings for pick-up and drop, periodic services and walk-in slots. ${view === "week" ? "Week of " : ""}${range}.`}>
        {can("appointments.manage") && <ALink kind="primary" href="/app/appointments/new"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>New appointment</ALink>}
      </TitleBlock>
      <div className="flex flex-wrap items-center gap-4">
        <Segmented label="Calendar view" value={view} onChange={setView} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }]} />
        <div className="flex items-center gap-2">
          <button type="button" className={btnClass("small")} aria-label="Previous" onClick={() => setAnchor(addDays(anchor, view === "week" ? -7 : -1))}>‹</button>
          <input type="date" aria-label="Pick a day" value={anchor} onChange={(e) => e.target.value && setAnchor(e.target.value)} className="h-10 rounded-[10px] border border-line-strong bg-white px-2 text-sm" />
          <button type="button" className={btnClass("small")} aria-label="Next" onClick={() => setAnchor(addDays(anchor, view === "week" ? 7 : 1))}>›</button>
          <button type="button" className={btnClass("small")} onClick={() => setAnchor(today)}>Today</button>
        </div>
        <span className="text-sm text-ink-2">{range}</span>
        <span className="ml-auto text-sm text-ink-2" aria-live="polite">{list.length} {list.length === 1 ? "appointment" : "appointments"} {view === "week" ? "this week" : "on this day"}</span>
      </div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      <div className="flex flex-wrap items-start gap-5">
        <section aria-label="Calendar" className="min-w-0 flex-[999_1_640px] overflow-x-auto rounded-2xl border border-line bg-white p-4">
          <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`, minWidth: days.length === 7 ? 980 : 260 }}>
            {days.map((d) => {
              const items = list.filter((a) => istDay(a.startsAt) === d).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
              return (
                <div key={d} className={`flex min-h-[260px] flex-col gap-2 rounded-xl p-2.5 ${d === today ? "bg-[#fff0e6]" : "bg-paper"}`}>
                  <div className="flex flex-col gap-0.5 border-b border-line pb-1.5"><span className="text-sm font-[650]">{fmtDay(d, { weekday: "short", day: "numeric" })}</span><span className="text-xs text-ink-2">{d === today ? "Today" : `${items.length} booked`}</span></div>
                  {items.map((a) => (
                    <div key={a.id} className="flex flex-col gap-1.5 rounded-[10px] border border-line bg-white p-2.5">
                      <div className="flex items-center justify-between gap-1.5"><span className="text-[13px] font-[650] tabular-nums">{fmtTime(a.startsAt)}</span><Chip status={a.status} /></div>
                      <span className="text-sm font-semibold leading-tight">{a.customer?.name ?? "—"}</span>
                      {a.vehicle && <span><Plate plate={a.vehicle.plate} size="sm" /></span>}
                      <span className="text-xs leading-snug text-ink-2">{a.serviceNote}</span>
                    </div>
                  ))}
                  {items.length === 0 && !q.isLoading && <span className="px-0.5 py-2 text-[13px] text-muted">Nothing booked</span>}
                </div>
              );
            })}
          </div>
        </section>
        {can("appointments.manage") && (
          <aside aria-labelledby="new-h" className="flex min-w-0 flex-[1_1_340px] flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
            <h2 id="new-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">New appointment</h2>
            <ApptForm date={anchor} onDone={refresh} />
          </aside>
        )}
      </div>
      <Section id="td-h" title={`Today, ${fmtDay(today, { weekday: "long", day: "numeric", month: "long" })}`} aside={<span className="font-normal text-muted">A no-show is kept on the appointment. No message is sent.</span>} className="!gap-1.5">
        <div role="table" aria-label="Today appointments" className="flex flex-col">
          <div role="row" className={`${TABLE_HEAD} !bg-transparent !px-1 grid-cols-[70px_minmax(0,1.4fr)_150px_minmax(0,1.6fr)_110px] max-md:hidden`}><span role="columnheader">Time</span><span role="columnheader">Customer</span><span role="columnheader">Vehicle</span><span role="columnheader">Service</span><span role="columnheader">Status</span></div>
          {(tq.data ?? []).map((a) => <TodayRow key={a.id} a={a} onChange={refresh} />)}
          {tq.data?.length === 0 && <p className="m-0 border-t border-[#f0ece4] py-4 text-sm text-ink-2">No appointments today.</p>}
        </div>
      </Section>
      <p className="m-0 text-[13px] text-muted">Owner and Manager book and change slots. Mechanics see their own jobs on the jobs board, not this calendar.</p>
    </Page>
  );
}
