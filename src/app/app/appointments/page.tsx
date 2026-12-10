"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Appointment } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { fmtTime, istLocalToIso, todayIST } from "@/lib/dates";
import { Button, Card, Empty, ErrorNote, Field, Input, Loading, PageHeader, Phone, PlateChip, Select, StatusPill } from "@/components/ui";

function NewAppointment({ date, onDone }: { date: string; onDone: () => void }) {
  const [cq, setCq] = useState("");
  const [f, setF] = useState({ customerId: "", vehicleId: "", note: "", at: `${date}T10:00` });
  const customers = useQuery({ queryKey: ["customers", cq], queryFn: () => api.customers(cq || undefined), enabled: cq.length >= 2 });
  const cust = customers.data?.find((c) => c.id === f.customerId);
  const add = useMutation({
    mutationFn: () => api.addAppointment({ customerId: f.customerId, ...(f.vehicleId ? { vehicleId: f.vehicleId } : {}), serviceNote: f.note, startsAt: istLocalToIso(f.at) }),
    onSuccess: onDone,
  });
  return (
    <Card className="mb-4"><form className="grid gap-2 md:grid-cols-3" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
      <Field label="Find customer"><Input type="search" placeholder="Name, phone or plate" value={cq} onChange={(e) => setCq(e.target.value)} /></Field>
      <Field label="Customer"><Select required value={f.customerId} onChange={(e) => setF({ ...f, customerId: e.target.value, vehicleId: "" })}><option value="">Choose…</option>{customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
      <Field label="Vehicle"><Select value={f.vehicleId} onChange={(e) => setF({ ...f, vehicleId: e.target.value })}><option value="">Decide on arrival</option>{cust?.vehicles?.map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}</Select></Field>
      <Field label="When"><Input required type="datetime-local" value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} /></Field>
      <div className="md:col-span-2"><Field label="Service needed"><Input required value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field></div>
      <div className="md:col-span-3"><Button type="submit" disabled={add.isPending}>Book appointment</Button></div>
      <div className="md:col-span-3"><ErrorNote error={add.error} /></div>
    </form></Card>
  );
}

function AppointmentRow({ a, onChange }: { a: Appointment; onChange: () => void }) {
  const can = useCan(); const router = useRouter();
  const [plate, setPlate] = useState("");
  const arrive = useMutation({
    mutationFn: () => api.arriveAppointment(a.id, a.vehicleId ? {} : { newVehicle: { plate } }),
    onSuccess: (r) => { onChange(); router.push(`/app/jobs/${r.job.id}`); },
  });
  const patch = useMutation({ mutationFn: (b: Parameters<typeof api.updateAppointment>[1]) => api.updateAppointment(a.id, b), onSuccess: onChange });
  const open = a.status === "booked" || a.status === "confirmed";
  const manage = can("appointments.manage");
  return (
    <li className="space-y-2 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <span className="w-16 font-mono">{fmtTime(a.startsAt)}</span>
        <span className="font-medium">{a.customer?.name ?? "—"}</span><Phone value={a.customer?.phone} />
        {a.vehicle && <PlateChip plate={a.vehicle.plate} />}
        <span className="flex-1 text-muted">{a.serviceNote}</span><StatusPill status={a.status} />
        {a.jobId && <Link href={`/app/jobs/${a.jobId}`} className="underline">Open job</Link>}
      </div>
      {a.cancelReason && <p className="text-xs text-bad">Cancelled: {a.cancelReason}</p>}
      {open && manage && (
        <div className="flex flex-wrap items-center gap-2">
          {!a.vehicleId && <Input aria-label="Plate number" placeholder="Plate (vehicle not set)" value={plate} onChange={(e) => setPlate(e.target.value)} className="max-w-48" />}
          {can("jobs.create") && <Button disabled={arrive.isPending || (!a.vehicleId && !plate)} onClick={() => arrive.mutate()}>Arrived: start job</Button>}
          {a.status === "booked" && <Button variant="ghost" onClick={() => patch.mutate({ status: "confirmed" })}>Confirm</Button>}
          <Button variant="ghost" onClick={() => patch.mutate({ status: "no_show" })}>No show</Button>
          <Button variant="danger" onClick={() => { const r = window.prompt("Reason for cancelling?"); if (r) patch.mutate({ status: "cancelled", cancelReason: r }); }}>Cancel</Button>
        </div>
      )}
      <ErrorNote error={arrive.error ?? patch.error} />
    </li>
  );
}

export default function Appointments() {
  const can = useCan(); const qc = useQueryClient();
  const [date, setDate] = useState(todayIST()); const [adding, setAdding] = useState(false);
  const q = useQuery({ queryKey: ["appointments", date], queryFn: () => api.appointments({ from: date, to: date }) });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["appointments"] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); };
  return (
    <>
      <PageHeader title="Appointments">{can("appointments.manage") && <Button onClick={() => setAdding(!adding)}>+ Book</Button>}</PageHeader>
      {adding && <NewAppointment date={date} onDone={() => { setAdding(false); refresh(); }} />}
      <div className="mb-4 max-w-xs"><Field label="Day"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field></div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {q.data?.length === 0 && <Empty>No appointments on this day.</Empty>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card">{q.data?.map((a) => <AppointmentRow key={a.id} a={a} onChange={refresh} />)}</ul>
    </>
  );
}
