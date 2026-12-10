"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api, type Staff } from "@/lib/api";
import { useCan, useIsOwner, useMe } from "@/hooks/useMe";
import { staffStatus } from "@/lib/staff";
import { Avatar, Button, Chip, DataTable, EmptyState, ErrorNote, ErrorState, LinkButton, Loading, NoAccess, PageHeader, Phone, ViewOnly } from "@/components/ui";

const waLink = (phone: string | null | undefined, text: string) => `https://wa.me/${(phone ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

/** Staff board. Only the garage owner sees Add staff / PIN links (the server enforces this too). */
export default function StaffPage() {
  const can = useCan(); const me = useMe(); const owner = useIsOwner();
  const staff = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: can("staff.view") });
  const [wa, setWa] = useState<Record<string, string>>({});
  const invite = useMutation({ mutationFn: (id: string) => api.inviteStaff(id).then((r) => ({ id, r })), onSuccess: ({ id, r }) => setWa((w) => ({ ...w, [id]: r.whatsappText })) });
  if (!can("staff.view")) return <NoAccess need="Manage staff" person={me.data?.user.name} role={me.data?.role.name} />;
  const list = staff.data ?? [];
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Staff" subtitle={`Who can log in to ${me.data?.garage.name ?? "your garage"}, and what they can open.`}>
        {!owner && <ViewOnly />}
        {owner && <LinkButton href="/app/staff/new">Add staff</LinkButton>}
      </PageHeader>
      {can("roles.manage") && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card p-[18px]">
          <div className="flex flex-col"><span className="text-[15px] font-semibold">What each role can do</span><span className="text-sm text-ink-2">Manager runs the counter. Mechanic sees only own jobs, no prices, no phone numbers. Accountant handles money and reports.</span></div>
          <LinkButton href="/app/settings/roles" variant="ghost">See and edit roles</LinkButton>
        </section>
      )}
      {staff.isLoading && <Loading />}
      {staff.error && <ErrorState what="staff" error={staff.error} onRetry={() => staff.refetch()} />}
      {staff.data && list.length === 0 && <EmptyState title="No staff yet" body="Add the people who work with you. They get a WhatsApp invite and set their own PIN." />}
      <ErrorNote error={invite.error} />
      {list.length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-[18px]">
          <DataTable label="Staff" min={owner ? 760 : 560} rows={list} rowKey={(s) => s.id} cols={[
            { header: "Person", w: "minmax(0,2fr)", cell: (s) => <span className="flex items-center gap-2.5"><Avatar name={s.name} /><Link href={`/app/staff/${s.id}`} className="truncate font-semibold hover:underline">{s.name}</Link></span> },
            { header: "Role", w: "110px", cell: (s) => s.role.name },
            { header: "Phone", w: "130px", cell: (s) => <Phone value={s.phone} /> },
            { header: "PIN", w: "80px", cell: (s) => <span className={s.hasPin ? "font-semibold text-ok" : "font-semibold text-[#7a4b05]"}>{s.hasPin ? "Set" : "Not set"}</span> },
            { header: "Status", w: "110px", cell: (s) => { const st = staffStatus(s); return <Chip tone={st.t}>{st.l}</Chip>; } },
            ...(owner ? [{ header: "", w: "190px", cell: (s: Staff) => s.role.key === "owner" || !s.active ? null : wa[s.id]
              ? <a target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-xl bg-ok px-3 text-sm font-semibold text-white" href={waLink(s.phone, wa[s.id])}>Send on WhatsApp</a>
              : <Button size="sm" variant="ghost" disabled={invite.isPending} onClick={() => invite.mutate(s.id)}>{s.hasPin ? "Reset PIN" : "Send PIN link"}</Button> }] : []),
          ]} />
        </section>
      )}
      <section className="rounded-2xl border border-line bg-card p-[18px]"><span className="block text-[15px] font-semibold">Someone left the garage?</span><span className="text-sm text-ink-2">Open their name and deactivate them. They are logged out at once. Their old jobs and notes stay.</span></section>
    </div>
  );
}
