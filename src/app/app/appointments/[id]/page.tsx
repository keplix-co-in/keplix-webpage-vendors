"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { Btn, FIELD_INPUT, NoAccess, Page, Plate, TitleBlock, btnClass, carName } from "@/components/work";
import { waLink } from "@/components/work/ApptForm";
import { istLocalToIso, todayIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";

const ST: Record<string, [string, string, string]> = { booked: ["Booked", "#fdf0c8", "#7a4b05"], confirmed: ["Confirmed", "#dde8fd", "#1d3f99"], arrived: ["Arrived", "#d8f3e1", "#135c32"], no_show: ["No-show", "#fde0dc", "#9b1c1c"], cancelled: ["Cancelled", "#efece5", "#4a443b"] };
const RANK: Record<string, number> = { booked: 0, confirmed: 1, arrived: 2, no_show: 1, cancelled: 0 };
const REASONS = ["Customer asked to cancel", "Customer not reachable", "Garage cannot take it", "Duplicate booking", "Other"];
const IC = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
const dt = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", ...o });
const Card = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section aria-labelledby={id} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5"><h2 id={id} className="m-0 font-sans text-[17px] font-[650] tracking-normal">{title}</h2>{children}</section>
);

export default function ApptDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const router = useRouter(); const qc = useQueryClient(); const { data: me } = useMe();
  const manage = can("appointments.manage");
  const q = useQuery({ queryKey: ["appointments", "one", id], queryFn: () => apiE.appointment(id), enabled: manage });
  const [panel, setPanel] = useState<"" | "resched" | "cancel">(""); const [rDay, setRDay] = useState(todayIST()); const [rSlot, setRSlot] = useState(""); const [why, setWhy] = useState(REASONS[0]!); const [msg, setMsg] = useState("");
  const slots = useQuery({ queryKey: ["slots", rDay], queryFn: () => apiE.slots(rDay), enabled: panel === "resched" });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["appointments"] }); void qc.invalidateQueries({ queryKey: ["slots"] }); };
  const patch = useMutation({ mutationFn: (b: Parameters<typeof api.updateAppointment>[1]) => api.updateAppointment(id, b), onSuccess: () => { setPanel(""); refresh(); } });
  const arrive = useMutation({ mutationFn: () => api.arriveAppointment(id, {}), onSuccess: (r) => { refresh(); router.push(`/app/jobs/${r.job.id}/check-in`); } });
  if (!manage) return <Page><NoAccess need="Manage appointments" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Loading />;
  const a = q.data;
  if (!a) return <ErrorNote error={q.error ?? new Error("Not found")} />;
  const st = ST[a.status] ?? ST.booked!;
  const closed = a.status === "cancelled" || a.status === "no_show";
  const open = a.status === "booked" || a.status === "confirmed";
  const price = a.history?.udhaarPaise;
  const code = a.number ? `A-${String(a.number).padStart(4, "0")}` : `A-${id.slice(-4).toUpperCase()}`;
  const first = a.customer?.name.split(/\s+/)[0] ?? "";
  const whenTxt = dt(a.startsAt, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).replace(",", ",");
  const confirmText = `Namaste ${first} ji, ${me?.garage.name ?? "garage"} mein aapki ${carName(a.vehicle)} ki booking confirm hai: ${whenTxt}. ${a.pickupNeeded ? "Hamara driver aapki gaadi lene aayega. " : ""}Koi badlav ho to is number par reply karein.`;
  const steps = ["Booked", "Confirmed", "Arrived", "Job started"].map((n, i) => ({ n, when: [dt(a.createdAt ?? a.startsAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }), a.status === "confirmed" || a.status === "arrived" ? "Confirmed" : "", dt(a.startsAt, { weekday: "short", day: "numeric", month: "short" }), a.jobId ? "Job opened" : "After check-in"][i]!, on: i <= RANK[a.status]! && !(closed && i > 0) }));
  if (closed) steps[1] = { n: st[0], when: a.status === "cancelled" ? (a.cancelReason ?? "Reason saved") : "Customer did not come", on: true };
  const sendWa = waLink(a.customer?.phone, msg || confirmText);
  return (
    <Page>
      <Link href="/app/appointments" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 no-underline">{IC("M15 6l-6 6 6 6")}Appointments</Link>
      <TitleBlock title={`Appointment ${code}`} subtitle={`${a.customer?.name}, ${carName(a.vehicle)}, ${dt(a.startsAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} at ${dt(a.startsAt, { hour: "2-digit", minute: "2-digit", hour12: false })}.`}>
        <span className="inline-block rounded-full px-3.5 py-1 text-sm font-[650]" style={{ background: st[1], color: st[2] }}>{st[0]}</span>
      </TitleBlock>
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Card id="d1" title="Booking">
            <div className="flex flex-col">
              {[
                ["Customer", <span key="c" className="font-semibold">{a.customer?.name}</span>, <Phone key="p" value={a.customer?.phone} />, <Link key="l" href={`/app/customers/${a.customerId}`}>Open customer</Link>],
                ["Vehicle", a.vehicle ? <Plate key="v" plate={a.vehicle.plate} size="sm" /> : <span key="v" className="text-muted">Not set</span>, a.vehicle ? carName(a.vehicle) : "Decide on arrival", a.vehicle ? <Link key="ov" href={`/app/customers/${a.customerId}`}>Open vehicle</Link> : null],
                ["Service", <span key="s" className="font-semibold">{a.serviceNote}</span>, null, null],
                ["Pickup", <span key="u" className="font-semibold">{a.pickupNeeded ? (a.pickupRun ? `Yes, ${dt(a.pickupRun.windowStart, { hour: "2-digit", minute: "2-digit", hour12: false })} to ${dt(a.pickupRun.windowEnd, { hour: "2-digit", minute: "2-digit", hour12: false })}` : "Yes") : "No"}</span>, a.pickupAddress ?? null, a.pickupNeeded ? <Link key="pl" href="/app/pickup">See in pickup and drop</Link> : null],
              ].map(([k, v, sub, link], i) => (
                <div key={i} className="grid grid-cols-[90px_minmax(0,1fr)_auto] items-center gap-3 border-t border-[#f0ece4] py-2.5 text-[15px] first:border-t-0">
                  <span className="text-[13px] font-semibold text-ink-2">{k as string}</span><span className="flex min-w-0 flex-wrap items-center gap-2.5">{v as React.ReactNode}{sub && <span className="text-sm text-ink-2">{sub as React.ReactNode}</span>}</span><span className="text-sm font-semibold">{link as React.ReactNode}</span>
                </div>
              ))}
            </div>
            {a.customerNote && <div className="rounded-xl bg-[#f2efe8] p-3 text-[15px]"><span className="font-semibold">Customer note.</span> {a.customerNote}</div>}
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
              {a.remindDayBefore && a.status !== "cancelled" && <><span className="inline-flex items-center gap-1.5">{IC("M12 8v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z")}Reminder goes out the day before, 6 pm</span><span>·</span></>}
              <span>Booked{a.bookedBy ? ` by ${a.bookedBy}` : ""} on {dt(a.createdAt ?? a.startsAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })}</span>
            </div>
          </Card>
          <Card id="d2" title="Progress">
            <ol className="m-0 flex list-none flex-wrap gap-3 p-0">
              {steps.map((p) => <li key={p.n} className="flex min-w-[130px] flex-1 flex-col gap-1.5"><span className="h-1 rounded-full" style={{ background: p.on ? (closed ? (a.status === "no_show" ? "#b42318" : "#b3ab9e") : "#15803d") : "#e6e1d7" }} /><span className={`text-[15px] font-semibold ${p.on ? "" : "text-muted"}`}>{p.n}</span><span className="text-[13px] text-muted">{p.when}</span></li>)}
            </ol>
          </Card>
          <Card id="d3" title="Messages">
            <div className="flex flex-col gap-2.5">
              {a.sendWhatsapp !== false && <div className="max-w-[85%] self-start rounded-xl rounded-tl-sm bg-[#dcf8c6] p-3 text-sm leading-snug">{confirmText}<br /><span className="text-xs text-muted">Confirmation text for {first}</span></div>}
              {a.remindDayBefore && open && <div className="max-w-[85%] self-start rounded-xl rounded-tl-sm bg-[#efece5] p-3 text-sm leading-snug">Reminder: kal aapki {carName(a.vehicle)} ki service hai.<br /><span className="text-xs text-muted">Planned for 6 pm the day before</span></div>}
            </div>
            <div className="flex flex-wrap items-end gap-2.5">
              <div className="flex min-w-[220px] flex-1 flex-col gap-1.5"><label htmlFor="ad-msg" className="text-[13px] font-semibold text-ink-2">Send a message</label><input id="ad-msg" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Type in Hindi or English" className={FIELD_INPUT} /></div>
              {sendWa ? <a href={sendWa} target="_blank" rel="noreferrer" className={btnClass("secondary")}>{IC("M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z")}Send on WhatsApp</a> : <span className="text-[13px] text-muted">The phone number is hidden for your role.</span>}
            </div>
          </Card>
          {panel === "resched" && (
            <Card id="d4" title="Reschedule">
              <div className="grid gap-3.5 md:grid-cols-2">
                <div className="flex flex-col gap-1.5"><label htmlFor="ad-day" className="text-[13px] font-semibold text-ink-2">New day</label><input id="ad-day" type="date" min={todayIST()} value={rDay} onChange={(e) => { setRDay(e.target.value); setRSlot(""); }} className={FIELD_INPUT} /></div>
                <div className="flex flex-col gap-1.5"><label htmlFor="ad-slot" className="text-[13px] font-semibold text-ink-2">New slot</label>
                  <select id="ad-slot" value={rSlot} onChange={(e) => setRSlot(e.target.value)} className={FIELD_INPUT}><option value="">{slots.data && !slots.data.open ? slots.data.reason ?? "Closed" : "Choose…"}</option>{slots.data?.slots.map((s) => <option key={s.time} value={s.time}>{s.time} · {s.free} of {s.capacity} bays free</option>)}</select>
                  <span className="text-[13px] text-muted">The customer is told on WhatsApp.</span></div>
              </div>
              <div className="flex gap-2.5"><Btn disabled={!rSlot || patch.isPending} onClick={() => patch.mutate({ startsAt: istLocalToIso(`${rDay}T${rSlot}`), status: "booked" })}>{IC("M5 12l5 5 9-10")}Move appointment</Btn><Btn kind="secondary" onClick={() => setPanel("")}>Keep as it is</Btn></div>
            </Card>
          )}
          {panel === "cancel" && (
            <Card id="d5" title="Cancel this appointment">
              <div className="flex max-w-md flex-col gap-1.5"><label htmlFor="ad-why" className="text-[13px] font-semibold text-ink-2">Reason</label><select id="ad-why" value={why} onChange={(e) => setWhy(e.target.value)} className={FIELD_INPUT}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select><span className="text-[13px] text-muted">The reason is saved on the customer record and in the audit log.</span></div>
              <div className="flex gap-2.5"><Btn kind="danger" disabled={patch.isPending} onClick={() => patch.mutate({ status: "cancelled", cancelReason: why })}>{IC("M6 6l12 12M18 6L6 18")}Cancel appointment</Btn><Btn kind="secondary" onClick={() => setPanel("")}>Keep it</Btn></div>
            </Card>
          )}
          <ErrorNote error={patch.error ?? arrive.error} />
        </div>
        <aside aria-labelledby="act-h" className="sticky top-4 flex min-w-0 flex-[1_1_300px] flex-col gap-3 rounded-2xl border border-line bg-white p-5">
          <h2 id="act-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">What next</h2>
          {a.status === "arrived" && a.jobId && <><p className="m-0 text-sm leading-snug text-ink-2">Car is here. Starting the job copies the customer, vehicle and service, then opens the check-in.</p><Link href={`/app/jobs/${a.jobId}/check-in`} className={btnClass("primary")}>{IC("M5 12h14M13 6l6 6-6 6")}Customer arrived: start job</Link></>}
          {a.status === "booked" && <button type="button" className={btnClass("secondary")} disabled={patch.isPending} onClick={() => patch.mutate({ status: "confirmed" })}>{IC("M5 12l5 5 9-10")}Mark confirmed</button>}
          {open && can("jobs.create") && <><p className="m-0 text-sm leading-snug text-ink-2">Car is here? Starting the job copies the customer, vehicle and service, then opens the check-in.</p><button type="button" className={btnClass("secondary")} disabled={arrive.isPending || !a.vehicleId} onClick={() => arrive.mutate()}>{IC("M5 12h14M13 6l6 6-6 6")}Mark as arrived</button>{!a.vehicleId && <span className="text-[13px] text-muted">Add the vehicle on the customer page first, or start the job from Appointments today.</span>}</>}
          {open && <><button type="button" className={btnClass("secondary")} onClick={() => setPanel("resched")}>{IC("M3 12a9 9 0 1 0 3-6.7M3 4v5h5")}Reschedule</button><button type="button" className={btnClass("secondary")} disabled={patch.isPending} onClick={() => patch.mutate({ status: "no_show" })}>Mark no-show</button><button type="button" className={btnClass("small", "!text-bad")} onClick={() => setPanel("cancel")}>Cancel appointment</button></>}
          {closed && <><p className="m-0 text-sm leading-snug text-ink-2">{a.status === "cancelled" ? "This appointment is cancelled. The slot is free again." : "Marked as no-show. It is kept on the customer record."}</p><button type="button" className={btnClass("secondary")} disabled={patch.isPending} onClick={() => patch.mutate({ status: "booked" })}>Book it again</button></>}
          <div className="flex flex-col gap-0.5 border-t border-[#f0ece4] pt-3"><span className="text-[13px] font-semibold text-ink-2">Customer history</span><span className="text-[15px]">{a.history?.jobs ?? 0} jobs · {a.history?.noShows ?? 0} no-shows{price !== undefined ? ` · udhaar ${formatPaise(price)}` : ""}</span></div>
        </aside>
      </div>
      <p className="m-0 text-[13px] text-muted">Owner and Manager can change, cancel and start the job. A no-show stays on the customer record and sends no message. Mechanics see the job once it starts.</p>
    </Page>
  );
}
