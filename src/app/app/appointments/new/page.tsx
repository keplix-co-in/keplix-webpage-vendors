"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote } from "@/components/ui";
import { Btn, FIELD_INPUT, FIELD_TEXTAREA, LField, NoAccess, Page, Plate, TitleBlock, ALink } from "@/components/work";
import { Toggle } from "@/components/work/Toggle";
import { waLink } from "@/components/work/ApptForm";
import { istLocalToIso, todayIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";

const addDays = (d: string, n: number) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const dayOf = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", ...o });
const pick = (on: boolean) => `rounded-xl border-[1.5px] px-3.5 text-sm font-semibold ${on ? "border-accent bg-[#fff0e6] text-[#9a3412]" : "border-line-strong bg-white text-ink"}`;
const Card = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section aria-labelledby={id} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5"><h2 id={id} className="m-0 font-sans text-[17px] font-[650] tracking-normal">{title}</h2>{children}</section>
);
const Row = ({ title, note, on, set }: { title: string; note: string; on: boolean; set: (v: boolean) => void }) => (
  <div className="flex items-center justify-between gap-3"><span className="flex flex-col text-[15px] font-semibold">{title}<span className="text-[13px] font-normal text-muted">{note}</span></span><Toggle on={on} onChange={set} label={title} /></div>
);

export default function NewAppointmentPage() {
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const today = todayIST();
  const [find, setFind] = useState(""); const [custId, setCustId] = useState(""); const [vehId, setVehId] = useState("");
  const [svc, setSvc] = useState(""); const [other, setOther] = useState(""); const [day, setDay] = useState(today); const [slot, setSlot] = useState("");
  const [pickup, setPickup] = useState(false); const [addr, setAddr] = useState(""); const [note, setNote] = useState("");
  const [wa, setWa] = useState(true); const [remind, setRemind] = useState(true); const [err, setErr] = useState(false);
  const manage = can("appointments.manage");
  const customers = useQuery({ queryKey: ["customers", find], queryFn: () => api.customers(find), enabled: manage && find.trim().length >= 2 });
  const full = useQuery({ queryKey: ["customers", "one", custId], queryFn: () => apiE.customerFull(custId), enabled: !!custId });
  const booking = useQuery({ queryKey: ["booking"], queryFn: apiE.booking, enabled: manage });
  const pk = useQuery({ queryKey: ["pickup-fee"], queryFn: () => apiE.pickup(today), enabled: manage });
  const slots = useQuery({ queryKey: ["slots", day], queryFn: () => apiE.slots(day), enabled: manage });
  const save = useMutation({
    mutationFn: () => apiE.bookAppointment({
      customerId: custId, ...(vehId ? { vehicleId: vehId } : {}), serviceNote: other.trim() || svc,
      startsAt: istLocalToIso(`${day}T${slot}`), kind: pickup ? "pickup_drop" : /periodic|service/i.test(svc) ? "periodic" : "drop_in",
      pickupNeeded: pickup, ...(pickup ? { pickupAddress: addr } : {}), ...(note.trim() ? { customerNote: note.trim() } : {}), sendWhatsapp: wa, remindDayBefore: remind,
    }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["appointments"] }); void qc.invalidateQueries({ queryKey: ["slots"] }); },
  });
  if (!manage) return <Page><NoAccess need="Book appointments" role={me?.role.name} person={me?.user.name} /></Page>;
  const c = full.data;
  const veh = c?.vehicles?.find((v) => v.id === vehId) ?? c?.vehicles?.[0];
  const services = booking.data?.settings.services ?? [];
  const svcName = other.trim() || svc || "Choose a service";
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const sl = slots.data?.slots.find((s) => s.time === slot);
  const when = slot ? `${dayOf(day, { weekday: "short", day: "numeric", month: "short" })}, ${slot}` : "Pick a day and time";
  const first = c?.name.split(/\s+/)[0] ?? "";
  const car = veh ? [veh.make, veh.model].filter(Boolean).join(" ") || "gaadi" : "gaadi";
  const preview = `Namaste ${first || "ji"} ji, ${me?.garage.name ?? "garage"} mein aapki ${car} ki booking confirm hai: ${when}. ${pickup ? "Hamara driver aapki gaadi lene aayega. " : ""}Koi badlav ho to is number par reply karein.`;
  const submit = () => { if (!custId || !(svc || other.trim()) || !slot || (pickup && !addr.trim())) { setErr(true); return; } setErr(false); save.mutate(); };
  const done = save.data;
  const fee = pk.data?.settings.oneWayPaise;
  return (
    <Page>
      <Link href="/app/appointments" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 no-underline"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg>Appointments</Link>
      <TitleBlock title="New appointment" subtitle="Book a slot for a customer. They get the time and the address on WhatsApp." />
      <div className="flex flex-wrap items-start gap-6">
        <form aria-label="New appointment form" className="flex min-w-0 flex-[999_1_560px] flex-col gap-5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <Card id="s1" title="1. Customer and vehicle">
            <LField id="an-find" label="Find by phone number or plate" hint="Not found? Add the customer below in one step.">
              <input id="an-find" type="text" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Type 98730 55120 or DL 8C AF 4421" className={FIELD_INPUT} />
            </LField>
            {find.trim().length >= 2 && !custId && (
              <ul className="m-0 flex list-none flex-col p-0">
                {customers.data?.slice(0, 6).map((x) => <li key={x.id}><button type="button" onClick={() => { setCustId(x.id); setVehId(""); }} className="flex w-full items-center justify-between border-t border-[#f0ece4] bg-transparent py-2.5 text-left text-[15px] font-semibold">{x.name}<span className="font-normal text-muted">{x.vehicles?.map((v) => v.plate).join(", ")}</span></button></li>)}
                {customers.data?.length === 0 && <li className="text-sm text-ink-2">No customer found.</li>}
              </ul>
            )}
            {c && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#f2efe8] p-3">
                <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white text-sm font-bold text-ink-2">{c.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
                <div className="flex min-w-0 flex-1 flex-col"><span className="text-[15px] font-semibold">{c.name}</span><span className="text-[13px] text-ink-2">{c.phone}{c.jobs?.[0] ? ` · last visit ${new Date(c.jobs[0].createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : ""} · {c.jobs?.length ?? 0} jobs{c.language ? ` · ${c.language}` : ""}</span></div>
                <Link href={`/app/customers/${c.id}`} className="text-sm font-semibold">Open customer</Link>
                <button type="button" className="text-sm font-semibold text-accent" onClick={() => { setCustId(""); setVehId(""); }}>Change</button>
              </div>
            )}
            {c && (
              <fieldset className="m-0 flex flex-col gap-2 border-0 p-0"><legend className="mb-1.5 text-[13px] font-semibold text-ink-2">Vehicle</legend>
                <div className="flex flex-wrap items-center gap-2.5">
                  {c.vehicles?.map((v) => (
                    <button key={v.id} type="button" aria-pressed={(vehId || c.vehicles?.[0]?.id) === v.id} onClick={() => setVehId(v.id)} className={`flex items-center gap-2.5 py-2 ${pick((vehId || c.vehicles?.[0]?.id) === v.id)}`}><Plate plate={v.plate} size="sm" /><span>{[v.make, v.model].filter(Boolean).join(" ")}</span></button>
                  ))}
                  <Link href={`/app/customers/${c.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold">Add another vehicle</Link>
                </div>
              </fieldset>
            )}
            <p className="m-0 border-t border-[#f0ece4] pt-3 text-sm text-ink-2">New customer? <Link href="/app/customers?new=1" className="font-semibold">Add a customer</Link> first, then come back here.</p>
          </Card>
          <Card id="s2" title="2. Service">
            <div role="group" aria-label="Pick a service" className="flex flex-wrap gap-2.5">
              {services.map((s) => <button key={s.name} type="button" aria-pressed={svc === s.name && !other} onClick={() => { setSvc(s.name); setOther(""); }} className={`min-h-11 ${pick(svc === s.name && !other)}`}>{s.name} <span className="font-normal text-ink-2">{s.time}</span></button>)}
            </div>
            <LField id="an-other" label="Or type another service"><input id="an-other" value={other} onChange={(e) => setOther(e.target.value)} placeholder="Periodic service, brakes, AC check" className={FIELD_INPUT} /></LField>
            <p className="m-0 text-[13px] text-muted">From the Catalogue. Prices are for a hatchback; the final amount is set in the estimate.</p>
          </Card>
          <Card id="s3" title="3. Day and time">
            <div role="group" aria-label="Pick a day" className="flex flex-wrap gap-2.5">
              {days.map((d) => <button key={d} type="button" aria-pressed={day === d} onClick={() => { setDay(d); setSlot(""); }} className={`flex min-h-14 min-w-16 flex-col items-center justify-center ${pick(day === d)}`}><span className="text-xs font-medium">{dayOf(d, { weekday: "short" })}</span><span className="text-lg font-bold">{dayOf(d, { day: "numeric" })}</span></button>)}
            </div>
            {slots.data && !slots.data.open && <p className="m-0 text-sm font-semibold text-bad">{slots.data.reason}. Pick another day.</p>}
            <div role="group" aria-label="Pick a time slot" className="flex flex-wrap gap-2.5">
              {slots.data?.slots.map((s) => <button key={s.time} type="button" aria-pressed={slot === s.time} onClick={() => setSlot(s.time)} className={`flex min-h-14 flex-col items-center justify-center ${pick(slot === s.time)}`}><span className="text-[15px] font-bold">{s.time}</span><span className={`text-xs font-medium ${s.free === 0 ? "text-[#9b1c1c]" : "text-ink-2"}`}>{s.free} of {s.capacity} bays free</span></button>)}
            </div>
            {sl && sl.free === 0 && <span className="text-sm font-semibold text-[#9b1c1c]">This slot is full (0 of {sl.capacity} bays free). Pick another time or book it anyway as an extra.</span>}
          </Card>
          <Card id="s4" title="4. Pickup, notes and messages">
            <Row title="Pickup needed" note="A driver collects the car from the customer and returns it after the job." on={pickup} set={setPickup} />
            {pickup && (
              <LField id="an-addr" label="Pickup address" hint="The driver sees this and the customer phone number.">
                <input id="an-addr" value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="House number, sector, landmark" aria-invalid={err && !addr.trim()} className={`${FIELD_INPUT} ${err && !addr.trim() ? "!border-bad" : ""}`} />
                {err && !addr.trim() && <span className="text-[13px] font-semibold text-bad">Add the pickup address so the driver can find the car.</span>}
              </LField>
            )}
            <LField id="an-note" label="Notes for the garage"><textarea id="an-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: AC smell, brake noise on turns" className={FIELD_TEXTAREA} /></LField>
            <Row title="Send confirmation on WhatsApp" note="Hindi message with the time, address and a map link." on={wa} set={setWa} />
            <Row title="Remind one day before" note="An automatic reminder goes out at 6 pm the day before." on={remind} set={setRemind} />
          </Card>
          {err && (!custId || !(svc || other.trim()) || !slot) && <span role="alert" className="text-sm font-semibold text-bad">Choose the customer, the service and a time slot first.</span>}
          <ErrorNote error={save.error} />
          <div className="flex flex-wrap items-center gap-3"><Btn type="submit" disabled={save.isPending}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12l5 5 9-10" /></svg>Book appointment</Btn><ALink href="/app/appointments">Cancel</ALink></div>
          {done && (
            <span role="status" className="text-[15px] font-semibold text-ok">
              Booked {done.number ? `A-${String(done.number).padStart(4, "0")}` : "the appointment"}. {wa && waLink(c?.phone, preview) ? <a href={waLink(c?.phone, preview)!} target="_blank" rel="noreferrer">Send the confirmation on WhatsApp</a> : null} <Link href={`/app/appointments/${done.id}`}>Open the appointment</Link>
            </span>
          )}
        </form>
        <aside aria-labelledby="sum-h" className="sticky top-4 flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(23,20,15,.05),0_12px_32px_-16px_rgba(23,20,15,.18)]">
          <h2 id="sum-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Summary</h2>
          <div className="flex flex-col gap-2 text-[15px]">
            {[["Customer", c?.name ?? "Not chosen"], ["Service", svcName], ["When", when], ["Pickup", pickup ? (fee !== undefined ? `Yes, ${formatPaise(fee)}` : "Yes") : "No"]].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><span className="text-muted">{k}</span><span className="text-right font-semibold">{v}</span></div>)}
          </div>
          <div className="flex flex-col gap-1.5 border-t border-[#f0ece4] pt-3"><span className="text-[13px] font-semibold text-ink-2">WhatsApp preview</span><div className="rounded-xl rounded-tl-sm bg-[#dcf8c6] p-3 text-sm leading-snug">{preview}</div></div>
        </aside>
      </div>
      <p className="m-0 text-[13px] text-muted">Owner and Manager can book. The slot capacity comes from Booking settings. Mechanics and Accountants do not book appointments.</p>
    </Page>
  );
}
