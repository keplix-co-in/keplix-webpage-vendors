"use client";
import { useT } from "@/lib/i18n";
import { showPhone } from "@/lib/phone";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote } from "@/components/ui";
import { ALink, Btn, FIELD_INPUT, FIELD_TEXTAREA, LField, NoAccess, Page, Plate, TitleBlock, btnClass } from "@/components/work";
import { formatPlate } from "@/lib/plate";
import { Toggle } from "@/components/work/Toggle";
import { waLink } from "@/lib/wa";
import { lookupKind, lookupQuery, lookupReady } from "@/lib/jobflow";
import { steps } from "@/lib/steps";
import { istLocalToIso, todayIST } from "@/lib/dates";
import { serverText } from "@/lib/serverText";

const addDays = (d: string, n: number) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const dayOf = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", ...o });
const pick = (on: boolean) => `rounded-xl border-[1.5px] px-3.5 text-sm font-semibold ${on ? "border-accent bg-[#fff0e6] text-[#9a3412]" : "border-line-strong bg-white text-ink"}`;
const places = (n: number, tr: ReturnType<typeof useT>) => tr("{a} place{b} free", { a: n, b: n === 1 ? "" : "s" });
const Card = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section aria-labelledby={id} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4"><h2 id={id} className="m-0 font-sans text-[17px] font-[650] tracking-normal">{title}</h2>{children}</section>
);
const Row = ({ title, note, on, set }: { title: string; note: string; on: boolean; set: (v: boolean) => void }) => (
  <div className="flex items-center justify-between gap-3"><span className="flex flex-col text-[15px] font-semibold">{title}<span className="text-[13px] font-normal text-muted">{note}</span></span><Toggle on={on} onChange={set} label={title} /></div>
);

interface Car { id: string; plate: string; make?: string | null; model?: string | null }
interface Who { id: string; name: string; phone?: string | null; vehicles: Car[] }

/** The one booking form: find by phone or plate (or add the customer and car right here), then service, day and time. */
export default function NewAppointmentPage() {
  const tr = useT();
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const today = todayIST();
  const [find, setFind] = useState(""); const [cust, setCust] = useState<Who | null>(null); const [vehId, setVehId] = useState("");
  const [fresh, setFresh] = useState(false); const [addingCar, setAddingCar] = useState(false);
  // null = not typed yet: the phone or plate from the search box is used
  const [name, setName] = useState(""); const [phone, setPhone] = useState<string | null>(null); const [plate, setPlate] = useState<string | null>(null);
  const [make, setMake] = useState(""); const [model, setModel] = useState("");
  const [svc, setSvc] = useState(""); const [other, setOther] = useState(""); const [day, setDay] = useState(today); const [slot, setSlot] = useState("");
  const [pickup, setPickup] = useState(false); const [addr, setAddr] = useState(""); const [note, setNote] = useState("");
  const [wa, setWa] = useState(true); const [remind, setRemind] = useState(true); const [err, setErr] = useState("");
  // booking needs create or manage (POST) and view (the slot list is GET /appointments/slots)
  const manage = (can("appointments.manage") || can("appointments.create")) && can("appointments.view");
  // the customer list is closed to mechanics: without it we look up one number plate, and the server adds a new customer while booking
  const browse = can("customers.view") && me?.role.key !== "mechanic";
  const direct = browse && can("customers.edit"); const canAdd = can("customers.edit") || can("appointments.create");
  // search only after typing pauses, so one phone number is not ten requests
  const [q, setQ] = useState("");
  useEffect(() => { const t = setTimeout(() => setQ(find.trim()), 300); return () => clearTimeout(t); }, [find]);
  const ready = browse ? q.length >= 3 : lookupKind(q) === "plate" && lookupReady(q);
  const found = useQuery({
    queryKey: ["customers", browse, q], enabled: manage && !cust && ready,
    queryFn: async () => {
      if (browse) return api.customers(q);
      const r = await steps.lookup(lookupQuery(q));
      return r.customer ? [{ ...r.customer, vehicles: r.vehicles }] as Awaited<ReturnType<typeof api.customers>> : [];
    },
  });
  const names = useQuery({ queryKey: ["service-names"], queryFn: api.serviceNames, enabled: manage, staleTime: 5 * 60_000 });
  const slots = useQuery({ queryKey: ["slots", day], queryFn: () => apiE.slots(day), enabled: manage });

  const nothing = !cust && ready && q.length >= 4 && found.data?.length === 0;
  const newCustomer = !cust && (nothing || fresh);
  const carForm = newCustomer || (!!cust && (addingCar || cust.vehicles.length === 0));
  const phoneVal = phone ?? (lookupKind(q) === "phone" ? lookupQuery(q) : "");
  const plateVal = plate ?? (lookupKind(q) === "plate" && /\d/.test(q) ? lookupQuery(q) : "");
  const car = cust && !addingCar ? cust.vehicles.find((v) => v.id === vehId) ?? cust.vehicles[0] : undefined;
  const service = other.trim() || svc;

  const choose = (c: Who, carId = "") => { setCust(c); setVehId(carId || (c.vehicles.find((v) => v.plate === lookupQuery(q))?.id ?? "")); setFresh(false); setAddingCar(false); };
  const reset = () => { setCust(null); setVehId(""); setAddingCar(false); setFresh(false); setName(""); setPhone(null); setPlate(null); setMake(""); setModel(""); };

  const save = useMutation({
    // Customer, then car, then booking. Each saved step is kept in state, so pressing Book again never makes a second copy.
    mutationFn: async () => {
      let c = cust; let vehicleId = car?.id;
      if (!c && direct) {
        const made = await api.addCustomer({ name: name.trim(), phone: phoneVal.replace(/\s/g, "") });
        c = { id: made.id, name: made.name, phone: made.phone, vehicles: [] };
        setCust(c);
      }
      if (c && direct && carForm && plateVal.trim()) {
        const v = await api.addVehicle(c.id, { plate: plateVal.trim(), ...(make.trim() ? { make: make.trim() } : {}), ...(model.trim() ? { model: model.trim() } : {}) });
        c = { ...c, vehicles: [...c.vehicles, v] };
        setCust(c); setVehId(v.id); setAddingCar(false); vehicleId = v.id;
      }
      const typed = { name: name.trim(), phone: phoneVal.replace(/\s/g, "") };
      const a = await apiE.bookAppointment({
        ...(c ? { customerId: c.id } : { customer: typed }), ...(vehicleId ? { vehicleId } : !direct && carForm && plateVal.trim() ? { plate: plateVal.trim() } : {}), serviceNote: service,
        startsAt: istLocalToIso(`${day}T${slot}`), kind: pickup ? "pickup_drop" : /periodic|service/i.test(service) ? "periodic" : "drop_in",
        pickupNeeded: pickup, ...(pickup ? { pickupAddress: addr.trim() } : {}), ...(note.trim() ? { customerNote: note.trim() } : {}), sendWhatsapp: wa, remindDayBefore: remind,
      });
      const who: Who = c ?? { id: a.customer?.id ?? "", name: typed.name, phone: typed.phone, vehicles: [] };
      return { a, who, car: who.vehicles.find((v) => v.id === vehicleId) ?? a.vehicle ?? undefined };
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["appointments"] }); void qc.invalidateQueries({ queryKey: ["slots"] }); },
    onSettled: () => { void qc.invalidateQueries({ queryKey: ["customers"] }); },
  });
  if (!manage) return <Page><NoAccess need={tr("Book appointments")} role={me?.role.name} person={me?.user.name} /></Page>;

  const services = names.data?.services ?? [];
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const sl = slots.data?.slots.find((s) => s.time === slot);
  const when = slot ? `${dayOf(day, { weekday: "short", day: "numeric", month: "short" })}, ${slot}` : "";
  const submit = () => {
    const missing = !cust && !newCustomer ? tr("Find the customer or add a new one.")
      : !cust && !canAdd ? tr("Your role cannot add new customers.")
      : !cust && (!name.trim() || phoneVal.replace(/\D/g, "").length < 10) ? tr("Add the customer name and a 10-digit phone number.")
      : canAdd && (newCustomer || addingCar) && plateVal.trim().length < 4 ? tr("Add the number plate.")
      : !service ? tr("Pick or type the service.")
      : !slot ? tr("Pick a day and time.")
      : pickup && !addr.trim() ? tr("Add the pickup address so the driver can find the car.") : "";
    setErr(missing);
    if (!missing) save.mutate();
  };
  const done = save.data;
  const message = done ? `Namaste ${done.who.name.split(/\s+/)[0]} ji, your booking for your ${[done.car?.make, done.car?.model].filter(Boolean).join(" ") || "car"} at ${me?.garage.name ?? "the garage"} is confirmed: ${when}. ${pickup ? "Our driver will come to pick up your car. " : ""}Reply to this number if anything changes.` : "";
  const link = done && wa ? waLink(done.who.phone, message) : null;

  if (done) {
    const rows = [[tr("Customer"), done.who.name], [tr("Car"), done.car ? [formatPlate(done.car.plate), done.car.make, done.car.model].filter(Boolean).join(" ") : tr("Not set")], [tr("Service"), serverText(tr, service)], [tr("When"), when]] as const;
    return (
      <Page>
        <div role="status" className="mx-auto flex w-full max-w-[440px] flex-col items-center gap-4 rounded-2xl border border-line bg-white p-6 text-center">
          <span aria-hidden className="grid size-14 place-items-center rounded-full bg-[#d8f3e1] text-2xl font-bold text-ok">✓</span>
          <div className="flex flex-col gap-1">
            <h1 className="m-0 font-heading text-2xl font-bold">{tr("Appointment booked")}</h1>
            <span className="text-sm text-ink-2">{tr("Booked")} {done.a.number ? `A-${String(done.a.number).padStart(4, "0")}` : tr("the appointment")} {tr("for")} {done.who.name}</span>
          </div>
          <dl className="m-0 flex w-full flex-col text-left text-[15px]">
            {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-t border-[#f0ece4] py-2"><dt className="text-muted">{k}</dt><dd className="m-0 text-right font-semibold">{v}</dd></div>)}
          </dl>
          {link && <a href={link} target="_blank" rel="noreferrer" className={`${btnClass("primary")} w-full justify-center`}>{tr("Send confirmation on WhatsApp")}</a>}
          <div className="grid w-full grid-cols-2 gap-2.5">
            {can("appointments.manage") && <Link href={`/app/appointments/${done.a.id}`} className={`${btnClass("secondary")} justify-center`}>{tr("Open appointment")}</Link>}
            <button type="button" className={`${btnClass("secondary")} justify-center`} onClick={() => { save.reset(); reset(); setFind(""); setSvc(""); setOther(""); setSlot(""); setPickup(false); setAddr(""); setNote(""); }}>{tr("Book another")}</button>
          </div>
          <Link href="/app/appointments" className="text-sm font-semibold">{tr("Back to appointments")}</Link>
        </div>
      </Page>
    );
  }
  return (
    <Page>
      <Link href="/app/appointments" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 no-underline">{tr("‹ Appointments")}</Link>
      <TitleBlock title={tr("New appointment")} subtitle={tr("Customer, service, day and time.")} />
      <form aria-label={tr("New appointment form")} noValidate className="flex w-full max-w-[720px] flex-col gap-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Card id="s1" title={tr("Customer and car")}>
          {!cust && (
            <LField id="an-find" label={browse ? tr("Phone number or number plate") : tr("Number plate")}>
              <input id="an-find" type="text" autoComplete="off" value={find} onChange={(e) => { setFind(e.target.value); setFresh(false); setPhone(null); setPlate(null); }} placeholder={browse ? "98730 55120 or DL 8C AF 4421" : "DL 8C AF 4421"} className={FIELD_INPUT} />
            </LField>
          )}
          {!cust && !browse && !newCustomer && canAdd && <button type="button" onClick={() => setFresh(true)} className="cursor-pointer self-start border-0 bg-transparent p-0 text-sm font-semibold underline">{tr("Add a new customer")}</button>}
          <ErrorNote error={found.error} />
          {!cust && found.isFetching && <p role="status" className="m-0 text-sm text-ink-2">{tr("Looking…")}</p>}
          {!cust && !fresh && !!found.data?.length && (
            <ul aria-label={tr("Customers found")} className="m-0 flex list-none flex-col p-0">
              {found.data.slice(0, 6).map((x) => {
                const who = { id: x.id, name: x.name, phone: x.phone, vehicles: x.vehicles ?? [] };
                return (
                  <li key={x.id} className="flex flex-wrap items-center gap-2 border-t border-[#f0ece4] py-2">
                    <button type="button" onClick={() => choose(who)} className="min-h-10 cursor-pointer border-0 bg-transparent p-0 text-left text-[15px] font-semibold text-ink">{x.name}</button>
                    {who.vehicles.map((v) => <button key={v.id} type="button" aria-label={`${x.name}, ${v.plate}`} onClick={() => choose(who, v.id)} className="cursor-pointer border-0 bg-transparent p-0"><Plate plate={v.plate} size="sm" /></button>)}
                  </li>
                );
              })}
              {canAdd && <li className="border-t border-[#f0ece4] pt-2"><button type="button" onClick={() => setFresh(true)} className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold underline">{tr("Not these. Add a new customer")}</button></li>}
            </ul>
          )}
          {nothing && <p className="m-0 text-sm font-semibold text-[#7a4b05]">{tr("No customer found.")}</p>}
          {newCustomer && !canAdd && <p role="alert" className="m-0 text-sm font-semibold text-bad">{tr("Your role cannot add new customers. Ask the owner or manager.")}</p>}
          {cust && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#d8f3e1] px-3.5 py-3">
              <span className="flex min-w-0 flex-1 flex-col"><span className="text-[15px] font-semibold">{cust.name}</span><span className="text-[13px] text-ink-2">{showPhone(cust.phone)}</span></span>
              <button type="button" className="cursor-pointer border-0 bg-transparent text-sm font-semibold underline" onClick={reset}>{tr("Change")}</button>
            </div>
          )}
          {cust && cust.vehicles.length > 0 && (
            <div role="group" aria-label={tr("Pick a car")} className="flex flex-wrap gap-2.5">
              {cust.vehicles.map((v) => <button key={v.id} type="button" aria-pressed={car?.id === v.id} onClick={() => { setVehId(v.id); setAddingCar(false); }} className={`flex min-h-11 items-center gap-2.5 ${pick(car?.id === v.id)}`}><Plate plate={v.plate} size="sm" /><span>{[v.make, v.model].filter(Boolean).join(" ")}</span></button>)}
              {canAdd && <button type="button" aria-pressed={addingCar} onClick={() => { setAddingCar(true); setPlate(""); setMake(""); setModel(""); }} className={`min-h-11 ${pick(addingCar)}`}>{tr("Add a new car")}</button>}
            </div>
          )}
          {newCustomer && canAdd && (
            <div className="grid gap-3 md:grid-cols-2">
              <LField id="an-name" label={tr("Customer name")}><input id="an-name" value={name} onChange={(e) => setName(e.target.value)} className={FIELD_INPUT} /></LField>
              <LField id="an-phone" label={tr("Phone (WhatsApp)")}><input id="an-phone" type="tel" inputMode="numeric" value={phoneVal} onChange={(e) => setPhone(e.target.value)} className={FIELD_INPUT} /></LField>
            </div>
          )}
          {carForm && canAdd && (
            <div className="grid gap-3 md:grid-cols-3">
              <LField id="an-plate" label={tr("Number plate")}><input id="an-plate" value={plateVal} onChange={(e) => setPlate(e.target.value)} className={`${FIELD_INPUT} uppercase`} /></LField>
              {direct && <LField id="an-make" label={tr("Make (optional)")}><input id="an-make" value={make} onChange={(e) => setMake(e.target.value)} placeholder={tr("Maruti")} className={FIELD_INPUT} /></LField>}
              {direct && <LField id="an-model" label={tr("Model (optional)")}><input id="an-model" value={model} onChange={(e) => setModel(e.target.value)} placeholder={tr("Baleno")} className={FIELD_INPUT} /></LField>}
            </div>
          )}
          {newCustomer && canAdd && <p className="m-0 text-[13px] text-muted">{tr("The name, phone and car are saved to book and service this car.")}</p>}
        </Card>
        <Card id="s2" title={tr("Service")}>
          <div role="group" aria-label={tr("Pick a service")} className="flex flex-wrap gap-2">
            {services.map((s) => <button key={s.name} type="button" aria-pressed={svc === s.name && !other} onClick={() => { setSvc(s.name); setOther(""); }} className={`min-h-11 ${pick(svc === s.name && !other)}`}>{serverText(tr, s.name)}{s.time && <span className="font-normal text-ink-2"> {serverText(tr, s.time)}</span>}</button>)}
          </div>
          <ErrorNote error={names.error} />
          <LField id="an-other" label={tr("Or type another service")}><input id="an-other" value={other} onChange={(e) => setOther(e.target.value)} className={FIELD_INPUT} /></LField>
        </Card>
        <Card id="s3" title={tr("Day and time")}>
          <div role="group" aria-label={tr("Pick a day")} className="flex flex-wrap items-center gap-2">
            {days.map((d) => <button key={d} type="button" aria-pressed={day === d} onClick={() => { setDay(d); setSlot(""); }} className={`flex min-h-14 min-w-14 flex-col items-center justify-center ${pick(day === d)}`}><span className="text-xs font-medium">{dayOf(d, { weekday: "short" })}</span><span className="text-lg font-bold">{dayOf(d, { day: "numeric" })}</span></button>)}
            <input type="date" aria-label={tr("Another day")} min={today} value={day} onChange={(e) => { if (e.target.value) { setDay(e.target.value); setSlot(""); } }} className="h-11 rounded-[10px] border border-line-strong bg-white px-2 text-sm" />
          </div>
          {slots.data && !slots.data.open && <p className="m-0 text-sm font-semibold text-bad">{tr("{a}. Pick another day.", { a: slots.data.reason })}</p>}
          <ErrorNote error={slots.error} />
          {slots.isLoading && <p role="status" className="m-0 text-sm text-ink-2">{tr("Loading times…")}</p>}
          <div role="group" aria-label={tr("Pick a time slot")} className="flex flex-wrap gap-2">
            {slots.data?.slots.map((s) => <button key={s.time} type="button" aria-pressed={slot === s.time} onClick={() => setSlot(s.time)} className={`flex min-h-12 flex-col items-center justify-center ${pick(slot === s.time)}`}><span className="text-[15px] font-bold">{s.time}</span><span className={`text-xs font-medium ${s.free === 0 ? "text-[#9b1c1c]" : "text-ink-2"}`}>{places(s.free, tr)}</span></button>)}
          </div>
          {sl && sl.free === 0 && <span className="text-sm font-semibold text-[#9b1c1c]">{tr("This time is full. Pick another, or book it anyway as an extra.")}</span>}
        </Card>
        <details className="rounded-2xl border border-line bg-white p-4">
          <summary className="cursor-pointer text-[15px] font-[650]">{tr("More options")}</summary>
          <div className="flex flex-col gap-3 pt-3">
            <Row title={tr("Pickup needed")} note={tr("A driver collects the car and returns it.")} on={pickup} set={setPickup} />
            {pickup && <LField id="an-addr" label={tr("Pickup address")} hint={tr("The driver sees this and the customer phone number.")}><input id="an-addr" value={addr} onChange={(e) => setAddr(e.target.value)} className={FIELD_INPUT} /></LField>}
            <LField id="an-note" label={tr("Notes for the garage")}><textarea id="an-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={FIELD_TEXTAREA} /></LField>
            <Row title={tr("Send confirmation on WhatsApp")} note={tr("A ready message you send with one tap.")} on={wa} set={setWa} />
            <Row title={tr("Remind one day before")} note={tr("You send it with one tap from the appointment page.")} on={remind} set={setRemind} />
          </div>
        </details>
        {err && <span role="alert" className="text-sm font-semibold text-bad">{err}</span>}
        <ErrorNote error={save.error} />
        <div className="flex flex-wrap items-center gap-3"><Btn type="submit" disabled={save.isPending}>{save.isPending ? tr("Booking…") : tr("Book appointment")}</Btn><ALink href="/app/appointments">{tr("Cancel")}</ALink></div>
      </form>
    </Page>
  );
}
