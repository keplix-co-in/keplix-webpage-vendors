"use client";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { istLocalToIso } from "@/lib/dates";
import { ErrorNote } from "@/components/ui";
import { Btn, FIELD_INPUT, FIELD_TEXTAREA, LField } from "@/components/work";

/** New-appointment form (Appointments aside + ApptNew). Real fields only: customer, vehicle, service note, start time. */
export function ApptForm({ date, onDone, idp = "ap" }: { date: string; onDone: () => void; idp?: string }) {
  const [cq, setCq] = useState("");
  const [f, setF] = useState({ customerId: "", vehicleId: "", note: "", at: `${date}T10:00` });
  const customers = useQuery({ queryKey: ["customers", cq], queryFn: () => api.customers(cq || undefined), enabled: cq.trim().length >= 2 });
  const cust = customers.data?.find((c) => c.id === f.customerId);
  const add = useMutation({
    mutationFn: () => api.addAppointment({ customerId: f.customerId, ...(f.vehicleId ? { vehicleId: f.vehicleId } : {}), serviceNote: f.note, startsAt: istLocalToIso(f.at) }),
    onSuccess: () => { setF({ customerId: "", vehicleId: "", note: "", at: `${date}T10:00` }); setCq(""); onDone(); },
  });
  return (
    <form className="flex flex-col gap-3.5" aria-label="New appointment form" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
      <LField id={`${idp}-q`} label="Find customer" hint="Type at least 2 letters of the name, phone or plate."><input id={`${idp}-q`} type="search" value={cq} onChange={(e) => setCq(e.target.value)} placeholder="Name or phone number" className={FIELD_INPUT} /></LField>
      <LField id={`${idp}-c`} label="Customer">
        <select id={`${idp}-c`} required value={f.customerId} onChange={(e) => setF({ ...f, customerId: e.target.value, vehicleId: "" })} className={FIELD_INPUT}>
          <option value="">Choose…</option>{customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </LField>
      <LField id={`${idp}-v`} label="Vehicle">
        <select id={`${idp}-v`} value={f.vehicleId} onChange={(e) => setF({ ...f, vehicleId: e.target.value })} className={FIELD_INPUT}>
          <option value="">Decide on arrival</option>{cust?.vehicles?.map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}
        </select>
      </LField>
      <LField id={`${idp}-s`} label="Service" hint="Pick up and drop is booked as a slot with a driver."><textarea id={`${idp}-s`} required rows={2} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Periodic service, brakes, AC check" className={FIELD_TEXTAREA} /></LField>
      <LField id={`${idp}-d`} label="Day and time"><input id={`${idp}-d`} required type="datetime-local" value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} className={FIELD_INPUT} /></LField>
      <ErrorNote error={add.error} />
      <Btn type="submit" disabled={add.isPending}>{add.isPending ? "Booking…" : "Book slot"}</Btn>
      {add.isSuccess && <span role="status" className="text-sm font-semibold text-ok">Booked.</span>}
    </form>
  );
}
