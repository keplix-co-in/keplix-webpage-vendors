"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { apiE } from "@/lib/groupE";
import { istLocalToIso } from "@/lib/dates";
import { ErrorNote } from "@/components/ui";
import { Btn, FIELD_INPUT, LField } from "@/components/work";
import { Toggle } from "@/components/work/Toggle";

export const waLink = (phone: string | null | undefined, text: string) => {
  const d = (phone ?? "").replace(/\D/g, "");
  return d && !/x/i.test(phone ?? "") ? `https://wa.me/${d.length === 10 ? "91" + d : d}?text=${encodeURIComponent(text)}` : null;
};

/** Compact "New appointment" aside on the Appointments board: customer, vehicle, service, day, time slot, WhatsApp, Book slot. */
export function ApptForm({ date, onDone, idp = "ap" }: { date: string; onDone: () => void; idp?: string }) {
  const [cq, setCq] = useState("");
  const [f, setF] = useState({ customerId: "", vehicleId: "", note: "", day: date, slot: "", wa: true });
  const [plate, setPlate] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const customers = useQuery({ queryKey: ["customers", cq], queryFn: () => api.customers(cq || undefined), enabled: cq.trim().length >= 2 });
  const slots = useQuery({ queryKey: ["slots", f.day], queryFn: () => apiE.slots(f.day) });
  const cust = customers.data?.find((c) => c.id === f.customerId);
  const norm = (x: string) => x.replace(/\s+/g, "").toUpperCase();
  const veh = cust?.vehicles?.find((v) => plate.trim() && norm(v.plate) === norm(plate));
  const slot = slots.data?.slots.find((s) => s.time === f.slot);
  const add = useMutation({
    mutationFn: () => apiE.bookAppointment({ customerId: f.customerId, ...(veh ? { vehicleId: veh.id } : {}), serviceNote: plate.trim() && !veh ? `${f.note} (vehicle ${plate.trim().toUpperCase()})` : f.note, startsAt: istLocalToIso(`${f.day}T${f.slot}`), sendWhatsapp: f.wa }),
    onSuccess: () => { setDone(`${new Date(`${f.day}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}, ${f.slot}`); setF({ ...f, customerId: "", vehicleId: "", note: "" }); setPlate(""); setCq(""); onDone(); },
  });
  return (
    <form className="flex flex-col gap-3.5" aria-label="New appointment form" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
      <LField id={`${idp}-q`} label="Customer"><input id={`${idp}-q`} type="search" value={cq} onChange={(e) => setCq(e.target.value)} placeholder="Name or phone number" className={FIELD_INPUT} /></LField>
      {(customers.data?.length ?? 0) > 0 && (
        <select aria-label="Choose the customer" required value={f.customerId} onChange={(e) => setF({ ...f, customerId: e.target.value, vehicleId: "" })} className={FIELD_INPUT}>
          <option value="">Choose…</option>{customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      )}
      <LField id={`${idp}-v`} label="Vehicle" hint={cust ? undefined : "Pick a customer first, or leave it and decide on arrival."}>
        <input id={`${idp}-v`} type="text" list={`${idp}-plates`} value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="Plate, for example HR 26 EB 1092" autoComplete="off" className={FIELD_INPUT} />
        <datalist id={`${idp}-plates`}>{cust?.vehicles?.map((v) => <option key={v.id} value={v.plate} />)}</datalist>
        {cust && <Link href={`/app/customers/${cust.id}`} className="text-[13px] font-semibold">Add a vehicle to this customer</Link>}
      </LField>
      <LField id={`${idp}-s`} label="Service" hint="Pick up and drop is booked as a slot with a driver."><input id={`${idp}-s`} required value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Periodic service, brakes, AC check" className={FIELD_INPUT} /></LField>
      <div className="grid grid-cols-2 gap-2.5">
        <LField id={`${idp}-d`} label="Day"><input id={`${idp}-d`} required type="date" value={f.day} onChange={(e) => setF({ ...f, day: e.target.value, slot: "" })} className={FIELD_INPUT} /></LField>
        <LField id={`${idp}-t`} label="Time slot">
          <select id={`${idp}-t`} required value={f.slot} onChange={(e) => setF({ ...f, slot: e.target.value })} className={FIELD_INPUT}>
            <option value="">{slots.data && !slots.data.open ? slots.data.reason ?? "Closed" : "Choose…"}</option>
            {slots.data?.slots.map((s) => <option key={s.time} value={s.time}>{s.time} · {s.free} of {s.capacity} free</option>)}
          </select>
        </LField>
      </div>
      {slot && slot.free === 0 && <span className="text-[13px] font-semibold text-bad">This slot is full. You can still book it as an extra.</span>}
      <div className="flex items-center justify-between gap-3">
        <span className="flex flex-col text-sm font-semibold">WhatsApp confirmation<span className="text-[13px] font-normal text-muted">{f.wa ? "Customer gets the slot and address on WhatsApp." : "Off. Tell the customer yourself."}</span></span>
        <Toggle on={f.wa} onChange={(v) => setF({ ...f, wa: v })} label="WhatsApp confirmation" />
      </div>
      <ErrorNote error={add.error} />
      <Btn type="submit" disabled={add.isPending}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12l5 5 9-10" /></svg>{add.isPending ? "Booking…" : "Book slot"}</Btn>
      {done && <span role="status" className="text-sm font-semibold text-ok">Booked: {done}.</span>}
    </form>
  );
}
