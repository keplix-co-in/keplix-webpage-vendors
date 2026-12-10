"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { Button, Card, Empty, ErrorNote, Field, Input, Loading, PageHeader, Phone, PlateChip } from "@/components/ui";

export default function Customers() {
  const can = useCan(); const qc = useQueryClient();
  const [q, setQ] = useState(""); const [adding, setAdding] = useState(false);
  const [nc, setNc] = useState({ name: "", phone: "" });
  const list = useQuery({ queryKey: ["customers", q], queryFn: () => api.customers(q || undefined) });
  const add = useMutation({ mutationFn: () => api.addCustomer(nc), onSuccess: () => { setAdding(false); setNc({ name: "", phone: "" }); void qc.invalidateQueries({ queryKey: ["customers"] }); } });
  return (
    <>
      <PageHeader title="Customers">{can("customers.edit") && <Button onClick={() => setAdding(!adding)}>+ Add customer</Button>}</PageHeader>
      {adding && (
        <Card className="mb-4"><form className="grid gap-2 md:grid-cols-3" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Field label="Name"><Input required value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} /></Field>
          <Field label="Phone"><Input required type="tel" value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value })} /></Field>
          <div className="flex items-end"><Button type="submit" disabled={add.isPending}>Save</Button></div>
          <div className="md:col-span-3"><ErrorNote error={add.error} /></div>
        </form></Card>
      )}
      <Input aria-label="Search customers" type="search" placeholder="Search name, phone or plate" value={q} onChange={(e) => setQ(e.target.value)} className="mb-4 max-w-md" />
      {list.isLoading && <Loading />}
      <ErrorNote error={list.error} />
      {list.data?.length === 0 && <Empty>No customers found.</Empty>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
        {list.data?.map((c) => (
          <li key={c.id}><Link href={`/app/customers/${c.id}`} className="flex flex-wrap items-center gap-3 p-3">
            <span className="font-medium">{c.name}</span><Phone value={c.phone} />
            <span className="flex gap-1">{c.vehicles?.map((v) => <PlateChip key={v.id} plate={v.plate} />)}</span>
          </Link></li>
        ))}
      </ul>
    </>
  );
}
