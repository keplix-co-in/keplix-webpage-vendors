"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { normalizePlate } from "@/lib/plate";
import { Button, Card, ErrorNote, Field, Input, Loading, PageHeader, PlateChip, Textarea } from "@/components/ui";

function NewJob() {
  const router = useRouter();
  const sp = useSearchParams();
  const customerId = sp.get("customerId") ?? undefined;
  const vehicleId = sp.get("vehicleId") ?? undefined;
  const known = useQuery({ queryKey: ["customer", customerId], queryFn: () => api.customer(customerId!), enabled: !!customerId });
  const [plate, setPlate] = useState(""); const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [complaint, setComplaint] = useState(""); const [km, setKm] = useState("");
  const [err, setErr] = useState<unknown>(null); const [busy, setBusy] = useState(false);
  const match = useQuery({ queryKey: ["plate", normalizePlate(plate)], queryFn: () => api.vehicles(normalizePlate(plate)), enabled: !customerId && normalizePlate(plate).length >= 6 });
  const existing = match.data?.[0];

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setBusy(true);
    try {
      const odometerKm = km ? Number(km) : undefined;
      const body = customerId && vehicleId ? { customerId, vehicleId, complaint, odometerKm }
        : existing?.customerId ? { customerId: existing.customerId, vehicleId: existing.id, complaint, odometerKm }
        : { newCustomer: { name, phone }, newVehicle: { plate: normalizePlate(plate) }, complaint, odometerKm };
      const job = await api.createJob(body);
      router.push(`/app/jobs/${job.id}`);
    } catch (x) { setErr(x); } finally { setBusy(false); }
  }
  const vehicle = known.data?.vehicles?.find((v) => v.id === vehicleId);
  return (
    <>
      <PageHeader title="New job" />
      <form onSubmit={submit} className="max-w-xl space-y-4">
        {customerId && vehicleId ? (
          <Card><div className="text-sm text-muted">{known.data?.name ?? "Customer"}</div>{vehicle ? <PlateChip plate={vehicle.plate} /> : <span className="text-sm">—</span>}</Card>
        ) : (
          <>
            <Field label="Number plate"><Input required value={plate} onChange={(e) => setPlate(e.target.value)} className="font-mono uppercase" placeholder="MH12AB1234" /></Field>
            {existing ? <Card><div className="text-sm">Existing vehicle <PlateChip plate={existing.plate} /> found. Job will be added to it.</div></Card> : (
              <>
                <Field label="Customer name"><Input required value={name} onChange={(e) => setName(e.target.value)} /></Field>
                <Field label="Customer phone"><Input required type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
              </>
            )}
          </>
        )}
        <Field label="Complaint"><Textarea required rows={3} value={complaint} onChange={(e) => setComplaint(e.target.value)} /></Field>
        <Field label="Odometer (km)"><Input type="number" min={0} value={km} onChange={(e) => setKm(e.target.value)} className="font-mono" /></Field>
        <ErrorNote error={err} />
        <Button type="submit" disabled={busy}>Create job</Button>
      </form>
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading />}><NewJob /></Suspense>; }
