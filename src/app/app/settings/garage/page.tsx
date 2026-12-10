"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Garage } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { Button, Card, ErrorNote, Field, Input, Loading, PageHeader, Select } from "@/components/ui";

export default function GarageSettings() {
  const can = useCan(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["garage"], queryFn: api.garage });
  const [edits, setEdits] = useState<Partial<Garage>>({});
  const f: Partial<Garage> = { ...q.data, ...edits };
  const setF = (n: Partial<Garage>) => setEdits(n);
  const save = useMutation({ mutationFn: () => api.updateGarage({ name: f.name, phone: f.phone, city: f.city, gstType: f.gstType, gstin: f.gstin || null, upiId: f.upiId || null, upiName: f.upiName || null }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["garage"] }); void qc.invalidateQueries({ queryKey: ["me"] }); } });
  if (q.isLoading) return <Loading />;
  const ro = !can("garage.edit");
  const set = (k: keyof Garage) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <>
      <PageHeader title="Garage settings" />
      <Card><form className="grid max-w-2xl gap-3 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <Field label="Garage name"><Input disabled={ro} value={f.name ?? ""} onChange={set("name")} /></Field>
        <Field label="Phone"><Input disabled={ro} value={f.phone ?? ""} onChange={set("phone")} /></Field>
        <Field label="City"><Input disabled={ro} value={f.city ?? ""} onChange={set("city")} /></Field>
        <Field label="GST type"><Select disabled={ro} value={f.gstType ?? "unregistered"} onChange={set("gstType")}><option value="unregistered">Not registered</option><option value="composition">Composition</option><option value="regular">Regular</option></Select></Field>
        <Field label="GSTIN"><Input disabled={ro} value={f.gstin ?? ""} onChange={set("gstin")} className="font-mono" /></Field>
        <Field label="UPI ID"><Input disabled={ro} value={f.upiId ?? ""} onChange={set("upiId")} className="font-mono" /></Field>
        <Field label="UPI payee name"><Input disabled={ro} value={f.upiName ?? ""} onChange={set("upiName")} /></Field>
        <div className="md:col-span-2"><ErrorNote error={save.error ?? q.error} />{!ro && <Button type="submit" disabled={save.isPending}>Save</Button>}</div>
      </form></Card>
    </>
  );
}
