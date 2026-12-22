"use client";
import { useT, tk } from "@/lib/i18n";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { apiE } from "@/lib/groupE";
import { startJob } from "@/lib/jobflow";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { Btn, FIELD_INPUT, NoAccess, Page, Plate, TitleBlock, btnClass, carName } from "@/components/work";
import { waLink } from "@/lib/wa";
import { istLocalToIso, todayIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";

const ST: Record<string, [string, string, string]> = { booked: [tk("Booked"), "#fdf0c8", "#7a4b05"], confirmed: [tk("Confirmed"), "#dde8fd", "#1d3f99"], arrived: [tk("Arrived"), "#d8f3e1", "#135c32"], no_show: [tk("No-show"), "#fde0dc", "#9b1c1c"], cancelled: [tk("Cancelled"), "#efece5", "#4a443b"] };
const RANK: Record<string, number> = { booked: 0, confirmed: 1, arrived: 2, no_show: 1, cancelled: 0 };
const REASONS: string[] = [tk("Customer asked to cancel"), tk("Customer not reachable"), tk("Garage cannot take it"), tk("Duplicate booking"), tk("Other")];
const IC = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
const dt = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", ...o });
const Card = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section aria-labelledby={id} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5"><h2 id={id} className="m-0 font-sans text-[17px] font-[650] tracking-normal">{title}</h2>{children}</section>
);

export default function ApptDetail({ params }: { params: Promise<{ id: string }> }) {
  const tr = useT();
  const { id } = use(params);
  const can = useCan(); const router = useRouter(); const qc = useQueryClient(); const { data: me } = useMe();
  const manage = can("appointments.manage");
  const q = useQuery({ queryKey: ["appointments", "one", id], queryFn: () => apiE.appointment(id), enabled: manage });
  const [panel, setPanel] = useState<"" | "resched" | "cancel">(""); const [rDay, setRDay] = useState(todayIST()); const [rSlot, setRSlot] = useState(""); const [why, setWhy] = useState(REASONS[0]!); const [msg, setMsg] = useState("");
  const slots = useQuery({ queryKey: ["slots", rDay], queryFn: () => apiE.slots(rDay), enabled: panel === "resched" });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["appointments"] }); void qc.invalidateQueries({ queryKey: ["slots"] }); };
  const patch = useMutation({ mutationFn: (b: Parameters<typeof api.updateAppointment>[1]) => api.updateAppointment(id, b), onSuccess: () => { setPanel(""); refresh(); } });
  if (!manage) return <Page><NoAccess need={tr("Manage appointments")} role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Loading />;
  const a = q.data;
  if (!a) return <ErrorNote error={q.error ?? new Error(tr("Not found"))} />;
  const st = ST[a.status] ?? ST.booked!;
  const closed = a.status === "cancelled" || a.status === "no_show";
  const open = a.status === "booked" || a.status === "confirmed";
  const price = a.history?.udhaarPaise;
  const code = a.number ? `A-${String(a.number).padStart(4, "0")}` : `A-${id.slice(-4).toUpperCase()}`;
  const first = a.customer?.name.split(/\s+/)[0] ?? "";
  const whenTxt = dt(a.startsAt, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).replace(",", ",");
  const confirmText = `Namaste ${first} ji, your booking for your ${carName(a.vehicle)} at ${me?.garage.name ?? "the garage"} is confirmed: ${whenTxt}. ${a.pickupNeeded ? "Our driver will come to pick up your car. " : ""}Reply to this number if anything changes.`;
  const steps = [tr("Booked"), tr("Confirmed"), tr("Arrived"), tr("Job started")].map((n, i) => ({ n, when: [dt(a.createdAt ?? a.startsAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }), a.status === "confirmed" || a.status === "arrived" ? tr("Confirmed") : "", dt(a.startsAt, { weekday: "short", day: "numeric", month: "short" }), a.jobId ? tr("Job opened") : tr("After check-in")][i]!, on: i <= RANK[a.status]! && !(closed && i > 0) }));
  if (closed) steps[1] = { n: tr(st[0]), when: a.status === "cancelled" ? (a.cancelReason ?? tr("Reason saved")) : tr("Customer did not come"), on: true };
  const sendWa = waLink(a.customer?.phone, msg || confirmText);
  return (
    <Page>
      <Link href="/app/appointments" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 no-underline">{IC("M15 6l-6 6 6 6")}{tr("Appointments")}</Link>
      <TitleBlock title={tr("Appointment {a}", { a: code })} subtitle={`${a.customer?.name}, ${carName(a.vehicle)}, ${dt(a.startsAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, ${dt(a.startsAt, { hour: "2-digit", minute: "2-digit", hour12: false })}.`}>
        <span className="inline-block rounded-full px-3 py-1 text-xs font-[650]" style={{ background: st[1], color: st[2] }}>{tr(st[0])}</span>
      </TitleBlock>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Card id="d1" title={tr("Booking")}>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4">
              <div className="flex flex-col gap-1"><span className="text-[13px] text-ink-2">{tr("Customer")}</span><span className="text-base font-[650]">{a.customer?.name}</span><span className="text-sm text-ink-2"><Phone value={a.customer?.phone} /></span><Link href={`/app/customers/${a.customerId}`} className="text-sm font-semibold">{tr("Open customer")}</Link></div>
              <div className="flex flex-col items-start gap-1.5"><span className="text-[13px] text-ink-2">{tr("Vehicle")}</span>{a.vehicle ? <Plate plate={a.vehicle.plate} size="lg" /> : <span className="text-muted">{tr("Not set")}</span>}<span className="text-sm text-ink-2">{a.vehicle ? carName(a.vehicle) : tr("Decide on arrival")}</span>{a.vehicle && <Link href={`/app/customers/${a.customerId}`} className="text-sm font-semibold">{tr("Open vehicle")}</Link>}</div>
              <div className="flex flex-col gap-1"><span className="text-[13px] text-ink-2">{tr("Service")}</span><span className="text-base font-[650]">{a.serviceNote}</span></div>
              <div className="flex flex-col gap-1"><span className="text-[13px] text-ink-2">{tr("Pickup and drop")}</span><span className="text-base font-[650]">{a.pickupNeeded ? tr("Yes, the car is collected") : "No"}</span>{a.pickupAddress && <span className="text-sm text-ink-2">{a.pickupAddress}</span>}</div>
            </div>
            {a.customerNote && <div className="rounded-xl border border-[#efece5] bg-paper px-3.5 py-3 text-sm"><span className="font-[650]">{tr("Customer note.")}</span> {a.customerNote}</div>}
            <div className="flex flex-wrap items-center gap-2.5 text-sm text-ink-2">
              {a.remindDayBefore && a.status !== "cancelled" && <><span className="inline-flex items-center gap-1.5">{IC("M12 8v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z")}{tr("Send a reminder the day before")}</span><span>·</span></>}
              <span>{tr("Booked")}{a.bookedBy ? tr(" by {a}", { a: a.bookedBy }) : ""} {tr("on")} {dt(a.createdAt ?? a.startsAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })}</span>
            </div>
          </Card>
          <Card id="d2" title={tr("Progress")}>
            <ol className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-2.5 p-0">
              {steps.map((p) => <li key={p.n} className="flex flex-col gap-1.5"><span className="h-1.5 rounded-full" style={{ background: p.on ? (closed ? (a.status === "no_show" ? "#b42318" : "#b3ab9e") : "#15803d") : "#e6e1d7" }} /><span className={`text-sm font-[650] ${p.on ? "" : "text-muted"}`}>{p.n}</span><span className="text-[13px] text-muted">{p.when}</span></li>)}
            </ol>
          </Card>
          <Card id="d3" title={tr("Messages")}>
            <div className="flex flex-col gap-2.5">
              {a.sendWhatsapp !== false && <div className="max-w-[80%] self-end rounded-xl bg-[#e7f5dc] px-3.5 py-2.5 text-sm leading-normal">{confirmText}<br /><span className="text-xs text-ink-2">{tr("Confirmation text for {a}", { a: first })}</span></div>}
              {a.remindDayBefore && open && <div className="max-w-[80%] self-end rounded-xl bg-[#e7f5dc] px-3.5 py-2.5 text-sm leading-normal">{tr("Reminder: kal aapki")} {carName(a.vehicle)} {tr("ki service hai.")}<br /><span className="text-xs text-ink-2">{tr("Send this yourself the day before")}</span>{a.customer?.phone && sendWa && <a href={waLink(a.customer.phone, `${tr("Reminder: kal aapki")} ${carName(a.vehicle)} ${tr("ki service hai.")}`) ?? undefined} target="_blank" rel="noreferrer" className="ml-2 text-xs font-semibold">{tr("Send reminder")}</a>}</div>}
            </div>
            <div className="flex flex-wrap items-end gap-2.5">
              <div className="flex min-w-[220px] flex-1 flex-col gap-1.5"><label htmlFor="ad-msg" className="text-[13px] font-semibold text-ink-2">{tr("Send a message")}</label><input id="ad-msg" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={tr("Type in Hindi or English")} className={FIELD_INPUT} /></div>
              {sendWa ? <a href={sendWa} target="_blank" rel="noreferrer" className={btnClass("secondary")}>{IC("M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z")}{tr("Send on WhatsApp")}</a> : <span className="text-[13px] text-muted">{tr("The phone number is hidden for your role.")}</span>}
            </div>
          </Card>
          {panel === "resched" && (
            <Card id="d4" title={tr("Reschedule")}>
              <div className="grid gap-3.5 md:grid-cols-2">
                <div className="flex flex-col gap-1.5"><label htmlFor="ad-day" className="text-[13px] font-semibold text-ink-2">{tr("New day")}</label><input id="ad-day" type="date" min={todayIST()} value={rDay} onChange={(e) => { setRDay(e.target.value); setRSlot(""); }} className={FIELD_INPUT} /></div>
                <div className="flex flex-col gap-1.5"><label htmlFor="ad-slot" className="text-[13px] font-semibold text-ink-2">{tr("New slot")}</label>
                  <select id="ad-slot" value={rSlot} onChange={(e) => setRSlot(e.target.value)} className={FIELD_INPUT}><option value="">{slots.data && !slots.data.open ? slots.data.reason ?? tr("Closed") : tr("Choose…")}</option>{slots.data?.slots.map((s) => <option key={s.time} value={s.time}>{s.time} · {s.free} {s.free === 1 ? "place" : "places"} {tr("free")}</option>)}</select>
                  <span className="text-[13px] text-muted">{tr("After moving it, tap Send on WhatsApp to tell the customer.")}</span></div>
              </div>
              <div className="flex gap-2.5"><Btn disabled={!rSlot || patch.isPending} onClick={() => patch.mutate({ startsAt: istLocalToIso(`${rDay}T${rSlot}`), status: "booked" })}>{IC("M5 12l5 5 9-10")}{tr("Move appointment")}</Btn><Btn kind="secondary" onClick={() => setPanel("")}>{tr("Keep as it is")}</Btn></div>
            </Card>
          )}
          {panel === "cancel" && (
            <Card id="d5" title={tr("Cancel this appointment")}>
              <div className="flex max-w-md flex-col gap-1.5"><label htmlFor="ad-why" className="text-[13px] font-semibold text-ink-2">{tr("Reason")}</label><select id="ad-why" value={why} onChange={(e) => setWhy(e.target.value)} className={FIELD_INPUT}>{REASONS.map((r) => <option key={r} value={r}>{tr(r)}</option>)}</select><span className="text-[13px] text-muted">{tr("The reason is saved on the customer record and in the audit log.")}</span></div>
              <div className="flex gap-2.5"><Btn kind="danger" disabled={patch.isPending} onClick={() => patch.mutate({ status: "cancelled", cancelReason: why })}>{IC("M6 6l12 12M18 6L6 18")}{tr("Cancel appointment")}</Btn><Btn kind="secondary" onClick={() => setPanel("")}>{tr("Keep it")}</Btn></div>
            </Card>
          )}
          <ErrorNote error={patch.error} />
        </div>
        <aside aria-labelledby="act-h" className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
          <h2 id="act-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("What next")}</h2>
          {a.status === "arrived" && a.jobId && <><p className="m-0 text-sm text-ink-2">{tr("Car is here and the job is open.")}</p><Link href={`/app/jobs/${a.jobId}`} className={btnClass("primary")}>{IC("M5 12h14M13 6l6 6-6 6")}{tr("Open job")}</Link></>}
          {a.status === "booked" && <button type="button" className={btnClass("secondary")} disabled={patch.isPending} onClick={() => patch.mutate({ status: "confirmed" })}>{IC("M5 12l5 5 9-10")}{tr("Mark confirmed")}</button>}
          {open && manage && can("jobs.create") && <><p className="m-0 text-sm text-ink-2">{tr("Car is here? The job opens with the customer, car and service already filled in.")}</p><Link href={startJob(a)} className={btnClass("secondary")}>{IC("M5 12h14M13 6l6 6-6 6")}{tr("Customer arrived: start job")}</Link></>}
          {open && <><button type="button" className={btnClass("secondary")} onClick={() => setPanel("resched")}>{IC("M3 12a9 9 0 1 0 3-6.7M3 4v5h5")}{tr("Reschedule")}</button><button type="button" className={btnClass("secondary")} disabled={patch.isPending} onClick={() => patch.mutate({ status: "no_show" })}>{tr("Mark no-show")}</button><button type="button" className={btnClass("small", "!text-bad")} onClick={() => setPanel("cancel")}>{tr("Cancel appointment")}</button></>}
          {closed && <><p className="m-0 text-sm text-ink-2">{a.status === "cancelled" ? tr("This appointment is cancelled. The slot is free again.") : tr("Marked as no-show. It is kept on the customer record.")}</p><button type="button" className={btnClass("secondary")} disabled={patch.isPending} onClick={() => patch.mutate({ status: "booked" })}>{tr("Book it again")}</button></>}
          <div className="flex flex-col gap-1.5 border-t border-line pt-3.5"><span className="text-[13px] font-semibold text-ink-2">{tr("Customer history")}</span><span className="text-sm">{a.history?.jobs ?? 0} {tr("jobs ·")} {a.history?.noShows ?? 0} {tr("no-shows")}{price !== undefined ? tr(" · udhaar {a}", { a: formatPaise(price) }) : ""}</span></div>
        </aside>
      </div>
      <p className="m-0 text-[13px] text-muted">{tr("Owner and Manager can change, cancel and start the job. A no-show stays on the customer record and sends no message. Mechanics see the job once it starts.")}</p>
    </Page>
  );
}
