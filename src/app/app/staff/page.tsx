"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { Button, Card, ErrorNote, Field, Input, Loading, PageHeader, Phone, Select } from "@/components/ui";

export default function StaffPage() {
  const can = useCan(); const qc = useQueryClient();
  const staff = useQuery({ queryKey: ["staff"], queryFn: api.staff });
  const roles = useQuery({ queryKey: ["roles"], queryFn: api.roles, enabled: can("roles.manage") || can("staff.manage") });
  const [f, setF] = useState({ name: "", phone: "", roleId: "" });
  const [wa, setWa] = useState<Record<string, string>>({});
  const add = useMutation({
    mutationFn: async () => {
      const s = await api.addStaff(f);
      return { s, inv: await api.inviteStaff(s.id) }; // add + invite in one click
    },
    onSuccess: ({ s, inv }) => { setWa((w) => ({ ...w, [s.id]: inv.whatsappText })); setF({ name: "", phone: "", roleId: "" }); void qc.invalidateQueries({ queryKey: ["staff"] }); },
  });
  const invite = useMutation({ mutationFn: (id: string) => api.inviteStaff(id).then((r) => ({ id, r })), onSuccess: ({ id, r }) => setWa((w) => ({ ...w, [id]: r.whatsappText })) });
  const link = (phone: string | null | undefined, text: string) => `https://wa.me/${(phone ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
  return (
    <>
      <PageHeader title="Staff" />
      {can("staff.manage") && (
        <Card className="mb-4"><form className="grid gap-2 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Field label="Name"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Phone"><Input required type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="Role"><Select required value={f.roleId} onChange={(e) => setF({ ...f, roleId: e.target.value })}><option value="">Choose…</option>{roles.data?.roles.filter((r) => r.key !== "owner").map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>
          <div className="flex items-end"><Button type="submit" disabled={add.isPending}>Add and invite</Button></div>
          <div className="md:col-span-4"><ErrorNote error={add.error ?? invite.error} /></div>
        </form></Card>
      )}
      {staff.isLoading && <Loading />}<ErrorNote error={staff.error} />
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
        {staff.data?.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
            <span className="font-medium">{s.name}</span><span className="text-muted">{s.role.name}</span><Phone value={s.phone} />
            {can("staff.manage") && s.role.key !== "owner" && (
              <span className="ml-auto flex gap-2">
                {wa[s.id] ? <a target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-lg bg-ok px-4 font-semibold text-white" href={link(s.phone, wa[s.id])}>Send invite on WhatsApp</a>
                  : <Button variant="ghost" onClick={() => invite.mutate(s.id)}>Invite</Button>}
              </span>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
