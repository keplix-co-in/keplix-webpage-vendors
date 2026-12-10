"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { Button, Card, Empty, ErrorNote, Field, Input, Loading, Money, PageHeader, Phone } from "@/components/ui";

export default function Suppliers() {
  const can = useCan(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers });
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", gstin: "", creditDays: "" });
  const add = useMutation({
    mutationFn: () => api.addSupplier({ name: f.name, ...(f.phone ? { phone: f.phone } : {}), ...(f.gstin ? { gstin: f.gstin.toUpperCase() } : {}), ...(f.creditDays ? { creditDays: Number(f.creditDays) } : {}) }),
    onSuccess: () => { setAdding(false); setF({ name: "", phone: "", gstin: "", creditDays: "" }); void qc.invalidateQueries({ queryKey: ["suppliers"] }); },
  });
  return (
    <>
      <PageHeader title="Suppliers">{can("purchases.manage") && <Button onClick={() => setAdding(!adding)}>+ Add supplier</Button>}</PageHeader>
      {adding && (
        <Card className="mb-4"><form className="grid gap-2 md:grid-cols-5" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Field label="Name"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Phone"><Input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="GSTIN"><Input maxLength={15} value={f.gstin} onChange={(e) => setF({ ...f, gstin: e.target.value })} className="font-mono" /></Field>
          <Field label="Credit days"><Input type="number" min="0" max="365" value={f.creditDays} onChange={(e) => setF({ ...f, creditDays: e.target.value })} /></Field>
          <div className="flex items-end"><Button type="submit" disabled={add.isPending}>Save</Button></div>
          <div className="md:col-span-5"><ErrorNote error={add.error} /></div>
        </form></Card>
      )}
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {q.data?.length === 0 && <Empty>No suppliers yet.</Empty>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
        {q.data?.map((s) => (
          <li key={s.id}><Link href={`/app/suppliers/${s.id}`} className="flex flex-wrap items-center gap-3 p-3 text-sm">
            <span className="flex-1 font-medium">{s.name}{!s.active && <span className="ml-2 text-xs text-muted">(inactive)</span>}</span>
            <Phone value={s.phone} />
            <span className="text-xs text-muted">Owed</span><Money paise={s.payablePaise} className="font-bold text-accent-dark" />
          </Link></li>
        ))}
      </ul>
    </>
  );
}
