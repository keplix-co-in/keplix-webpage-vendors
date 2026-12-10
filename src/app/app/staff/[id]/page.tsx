"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useIsOwner, useMe } from "@/hooks/useMe";
import { monthIST, daysInMonth } from "@/lib/dates";
import { Avatar, Button, Chip, Crumb, ErrorNote, ErrorState, Field, Loading, NoAccess, Select, ViewOnly } from "@/components/ui";
import { staffStatus } from "@/lib/staff";

const SEC = "flex flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]";
const CH: Record<string, string> = { present: "bg-[#d8f3e1] text-[#135c32]", absent: "bg-bad-soft text-bad-ink", half: "bg-[#fdf0c8] text-[#7a4b05]", leave: "bg-[#dde8fd] text-[#1d3f99]", weekoff: "bg-chip text-[#4a443b]" };
const CODE: Record<string, string> = { present: "P", absent: "A", half: "H", leave: "L", weekoff: "WO" };

export default function StaffDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const me = useMe(); const owner = useIsOwner(); const qc = useQueryClient();
  const list = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: can("staff.view") });
  const roles = useQuery({ queryKey: ["roles"], queryFn: api.roles, enabled: owner });
  const month = monthIST();
  const att = useQuery({ queryKey: ["attendance", month], queryFn: () => api.attendance(month), enabled: can("attendance.view") });
  const [wa, setWa] = useState(""); const [confirm, setConfirm] = useState(false);
  const patch = useMutation({ mutationFn: (b: Partial<{ roleId: string; active: boolean }>) => api.updateStaff(id, b), onSuccess: () => { setConfirm(false); void qc.invalidateQueries({ queryKey: ["staff"] }); } });
  const invite = useMutation({ mutationFn: () => api.inviteStaff(id), onSuccess: (r) => setWa(r.whatsappText) });
  if (!can("staff.view")) return <NoAccess need="View staff" person={me.data?.user.name} role={me.data?.role.name} />;
  if (list.isLoading) return <Loading />;
  const s = list.data?.find((x) => x.id === id);
  if (!s) return <ErrorState what="this person" error={list.error ?? new Error("Person not found")} onRetry={() => list.refetch()} />;
  const st = staffStatus(s);
  const isOwnerRow = s.role.key === "owner";
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  const map = new Map(att.data?.entries.filter((e) => e.membershipId === id).map((e) => [e.date, e.status]));
  const sum = att.data?.summary[id];
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/staff" label="Back to staff" />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4"><Avatar name={s.name} size={56} /><div className="flex flex-col gap-1.5"><h1 className="text-[28px] font-bold tracking-[-0.025em]">{s.name}</h1><div className="flex flex-wrap items-center gap-2"><Chip tone="received">{s.role.name}</Chip><Chip tone={st.t}>{st.l}</Chip></div></div></div>
        <div className="flex flex-wrap items-center gap-2.5">{!owner && <ViewOnly />}{s.phone && <span className="font-mono text-sm">{s.phone}</span>}</div>
      </div>
      {!s.active && <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-bad bg-bad-soft p-4 text-sm text-bad-ink">{s.name} can no longer sign in. Their jobs and history stay. {owner && <Button variant="ghost" onClick={() => patch.mutate({ active: true })}>Turn access back on</Button>}</section>}
      <ErrorNote error={patch.error ?? invite.error} />
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-5">
          {owner && !isOwnerRow && roles.data && (
            <section className={SEC} aria-labelledby="rl-h"><h2 id="rl-h" className="font-sans text-[17px] font-[650]">Role</h2>
              <Field label="Change role" hint="Takes effect at once. See what each role can do on the Roles page."><Select value={s.role.id} onChange={(e) => patch.mutate({ roleId: e.target.value })}>{roles.data.roles.filter((r) => r.key !== "owner").map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>
              {can("roles.manage") && <Link href={`/app/settings/roles/${s.role.id}`} className="text-sm font-semibold underline">Edit the {s.role.name} role</Link>}</section>
          )}
          <p className="text-[13px] text-muted">Money fields (prices, bills, phones) follow the role. The server never sends them to a role that cannot see them.</p>
        </div>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          {can("attendance.view") && att.data && (
            <section className={SEC} aria-labelledby="at-h"><div className="flex items-baseline justify-between"><h2 id="at-h" className="font-sans text-[17px] font-[650]">This month&apos;s attendance</h2><Link href="/app/attendance" className="text-sm font-semibold underline">Full register</Link></div>
              <div className="grid grid-cols-7 gap-1">{days.map((d) => { const v = map.get(d); return <span key={d} title={v} className={`grid h-9 place-items-center rounded-lg border border-line-soft text-xs font-semibold ${v ? CH[v] : "bg-paper text-muted"}`}>{v ? CODE[v] : d.slice(8)}</span>; })}</div>
              {sum && <span className="text-[13px] text-muted">Present {sum.present ?? 0} · half day {sum.half ?? 0} · absent {sum.absent ?? 0} · leave {sum.leave ?? 0}</span>}</section>
          )}
          <section className={SEC} aria-labelledby="lg-h"><h2 id="lg-h" className="font-sans text-[17px] font-[650]">Login</h2>
            <div className="flex justify-between text-sm"><span className="text-ink-2">PIN</span><span className="font-semibold">{s.hasPin ? "Set" : "Not set yet"}</span></div>
            {owner && !isOwnerRow && s.active && <>
              <Button variant="ghost" disabled={invite.isPending} onClick={() => invite.mutate()}>{s.hasPin ? "Reset PIN" : "Send PIN link"}</Button>
              {wa && <><span className="text-[13px] text-muted">A link to set a PIN is ready. The old PIN stops working when it is used. Logged.</span><a target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-ok px-[18px] text-[15px] font-semibold text-white" href={`https://wa.me/${(s.phone ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(wa)}`}>Send on WhatsApp</a></>}</>}
            {!owner && <span className="text-[13px] text-muted">View only. Only the owner can change staff.</span>}
          </section>
          {owner && !isOwnerRow && s.active && (
            <section className={SEC} aria-labelledby="sa-h"><h2 id="sa-h" className="font-sans text-[17px] font-[650]">Stop access</h2>
              <span className="text-sm text-ink-2">Deactivate when someone leaves. They cannot sign in, but old jobs, attendance and pay records stay.</span>
              {confirm ? <div className="flex flex-col gap-2.5 rounded-xl bg-bad-soft p-3"><span className="text-sm text-bad-ink">Deactivate {s.name}? Give any jobs in hand to someone else first.</span><div className="flex gap-2"><Button variant="danger" onClick={() => patch.mutate({ active: false })} disabled={patch.isPending}>Yes, deactivate</Button><Button variant="ghost" onClick={() => setConfirm(false)}>Keep active</Button></div></div>
                : <Button variant="danger" onClick={() => setConfirm(true)}>Deactivate {s.name.split(" ")[0]}</Button>}</section>
          )}
          <span className="text-[13px] text-muted">Every change on this page goes to the {can("audit.view") ? <Link href="/app/audit" className="underline">audit log</Link> : "audit log"}.</span>
        </aside>
      </div>
    </div>
  );
}
