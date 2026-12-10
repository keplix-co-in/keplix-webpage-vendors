"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type InviteResult, type Staff } from "@/lib/api";
import { useIsOwner, useMe } from "@/hooks/useMe";
import { Button, Crumb, ErrorNote, Field, Input, LinkButton, Loading, NoAccess, PageHeader, Select } from "@/components/ui";

const SEC = "flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]";

/** Add a staff member: name, phone, role, then the invite. Owner only. */
export default function StaffNew() {
  const me = useMe(); const owner = useIsOwner(); const qc = useQueryClient();
  const roles = useQuery({ queryKey: ["roles"], queryFn: api.roles, enabled: owner });
  const [f, setF] = useState({ name: "", phone: "", roleId: "" });
  const [sent, setSent] = useState<{ s: Staff; inv: InviteResult } | null>(null);
  const add = useMutation({
    mutationFn: async () => { const s = await api.addStaff({ name: f.name, phone: f.phone, roleId: f.roleId }); return { s, inv: await api.inviteStaff(s.id) }; },
    onSuccess: (r) => { setSent(r); void qc.invalidateQueries({ queryKey: ["staff"] }); },
  });
  if (me.isLoading) return <Loading />;
  if (!owner) return <NoAccess need="Add staff" person={me.data?.user.name} role={me.data?.role.name} />;
  const digits = f.phone.replace(/\D/g, "");
  const bad = f.phone !== "" && digits.length !== 10;
  const roleList = roles.data?.roles.filter((r) => r.key !== "owner") ?? [];
  const role = roleList.find((r) => r.id === f.roleId);
  return (
    <form onSubmit={(e) => { e.preventDefault(); add.mutate(); }} className="flex flex-col gap-6">
      <Crumb href="/app/staff" label="Back to staff" />
      <PageHeader title="Add a staff member" subtitle="They get a WhatsApp invite and sign in on their own phone. You choose what they can do."><LinkButton href="/app/staff" variant="ghost">Cancel</LinkButton></PageHeader>
      <div className="flex flex-wrap items-start gap-5">
        <section aria-labelledby="wj-h" className={`${SEC} min-w-0 flex-[999_1_520px]`}>
          <h2 id="wj-h" className="font-sans text-[17px] font-[650]">Who is joining</h2>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Full name" hint="Shown on job cards and in the audit log."><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Mobile number (WhatsApp)" hint="The invite goes to this WhatsApp number." error={bad ? `That is ${digits.length} digits. Enter all 10 digits of the mobile number.` : null}><Input required inputMode="numeric" type="tel" value={f.phone} invalid={bad} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          </div>
          <Field label="Role" hint="A role is a set of permissions."><Select required value={f.roleId} onChange={(e) => setF({ ...f, roleId: e.target.value })}><option value="">Choose a role</option>{roleList.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>
          {role && <Link href={`/app/settings/roles/${role.id}`} className="text-sm font-semibold underline">See or edit what {role.name} can do</Link>}
        </section>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          {sent && (
            <section className={SEC} role="status"><span className="text-[17px] font-[650]">Invite ready for {sent.s.name}</span>
              <span className="text-sm text-ink-2">He shows as Invited on the staff list until he sets his PIN. The link works for {sent.inv.expiresInHours} hours. This is written to the audit log.</span>
              <div className="rounded-xl bg-[#efe9dc] p-3 text-sm leading-normal whitespace-pre-wrap">{sent.inv.whatsappText}</div>
              <a target="_blank" rel="noreferrer" href={`https://wa.me/${(sent.s.phone ?? f.phone).replace(/\D/g, "")}?text=${encodeURIComponent(sent.inv.whatsappText)}`} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-ok px-[18px] text-[15px] font-semibold text-white">Send on WhatsApp</a>
              <Link href={`/app/staff/${sent.s.id}`} className="text-sm font-semibold underline">Open {sent.s.name}&apos;s staff page</Link></section>
          )}
          {!sent && <><Button type="submit" disabled={add.isPending || bad || !f.roleId}>Send invite</Button><ErrorNote error={add.error} /></>}
          <span className="text-[13px] text-muted">Adding staff is logged in the audit log. Only the Owner can add staff.</span>
        </aside>
      </div>
    </form>
  );
}
