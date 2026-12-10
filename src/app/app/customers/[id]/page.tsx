"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { Button, Card, ErrorNote, Field, Input, LinkButton, Loading, Money, PageHeader, Phone, PlateChip, StatusPill } from "@/components/ui";

export default function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["customer", id], queryFn: () => api.customer(id) });
  const [v, setV] = useState({ plate: "", make: "", model: "" }); const [open, setOpen] = useState(false);
  const add = useMutation({ mutationFn: () => api.addVehicle(id, { plate: v.plate, make: v.make || undefined, model: v.model || undefined }),
    onSuccess: () => { setOpen(false); setV({ plate: "", make: "", model: "" }); void qc.invalidateQueries({ queryKey: ["customer", id] }); } });
  if (q.isLoading) return <Loading />;
  const c = q.data;
  if (!c) return <ErrorNote error={q.error ?? new Error("Not found")} />;
  return (
    <>
      <PageHeader title={c.name}>{can("jobs.create") && c.vehicles?.length === 0 && <span className="text-sm text-muted">Add a vehicle to start a job</span>}</PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-4 text-sm"><Phone value={c.phone} />
        {can("money.view") && <Link href="/app/udhaar" className="underline">Udhaar: <Money paise={c.udhaarPaise} /></Link>}</div>
      <Card className="mb-4">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-bold">Vehicles</h2>
          {can("customers.edit") && <Button variant="ghost" onClick={() => setOpen(!open)}>+ Vehicle</Button>}</div>
        {open && (
          <form className="mb-3 grid gap-2 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
            <Input aria-label="Plate" required placeholder="MH12AB1234" value={v.plate} onChange={(e) => setV({ ...v, plate: e.target.value })} className="font-mono uppercase" />
            <Input aria-label="Make" placeholder="Make" value={v.make} onChange={(e) => setV({ ...v, make: e.target.value })} />
            <Input aria-label="Model" placeholder="Model" value={v.model} onChange={(e) => setV({ ...v, model: e.target.value })} />
            <Button type="submit" disabled={add.isPending}>Save</Button>
            <div className="md:col-span-4"><ErrorNote error={add.error} /></div>
          </form>
        )}
        <ul className="divide-y divide-line">
          {c.vehicles?.map((x) => (
            <li key={x.id} className="flex items-center justify-between gap-2 py-2"><span className="flex items-center gap-2"><PlateChip plate={x.plate} /><span className="text-sm text-muted">{[x.make, x.model].filter(Boolean).join(" ")}</span></span>
              {can("jobs.create") && <LinkButton href={`/app/jobs/new?customerId=${c.id}&vehicleId=${x.id}`}>New job</LinkButton>}</li>
          ))}
        </ul>
      </Card>
      <Card><h2 className="mb-2 font-bold">Jobs</h2>
        <ul className="divide-y divide-line text-sm">{c.jobs?.map((j) => <li key={j.id}><Link className="flex items-center justify-between py-2" href={`/app/jobs/${j.id}`}><span>#{j.number} · {j.complaint}</span><StatusPill status={j.status} /></Link></li>)}</ul>
        {(c.jobs?.length ?? 0) === 0 && <p className="text-sm text-muted">No jobs yet.</p>}
      </Card>
    </>
  );
}
