"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type InviteResult } from "@/lib/api";
import { InviteSend } from "@/components/staff/InviteSend";
import { useCan, useIsOwner, useMe } from "@/hooks/useMe";
import { EXTRA_LOGIN_PAISE, INCLUDED_LOGINS, ago, initials, teamApi, type StaffProfile } from "@/lib/team";
import { formatPaise } from "@/lib/money";
import { Button, EmptyState, ErrorNote, ErrorState, Field, Input, Loading, NoAccess, PageHeader, Select, ViewOnly } from "@/components/ui";

const ico = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
const WA = "M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z";
const TONE = { active: "bg-[#d8f3e1] text-[#135c32]", invited: "bg-[#fdf0c8] text-[#7a4b05]", off: "bg-bad-soft text-bad-ink" };
const COLS = "minmax(0,1.5fr) minmax(0,.9fr) minmax(0,1fr) minmax(0,.7fr) minmax(0,1fr) minmax(0,.8fr)";

/** Staff board: logins-used meter, roles note, table with PIN actions and a row menu, invite dialog. Only the owner can change anything (server enforces it too). */
export default function StaffPage() {
  const can = useCan(); const me = useMe(); const owner = useIsOwner(); const qc = useQueryClient();
  const staff = useQuery({ queryKey: ["staff"], queryFn: teamApi.staffList, enabled: can("staff.view") });
  const roles = useQuery({ queryKey: ["roles"], queryFn: api.roles, enabled: owner && can("roles.manage") });
  const [panel, setPanel] = useState<{ name: string; phone: string | null; invite: InviteResult } | null>(null);
  const [now] = useState(() => Date.now());
  const [menu, setMenu] = useState<string | null>(null);
  const [dx, setDx] = useState<string | null>(null);
  const [showInvite, setShowInvite] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", roleId: "" });
  const refresh = () => qc.invalidateQueries({ queryKey: ["staff"] });
  const pin = useMutation({ mutationFn: (s: StaffProfile) => api.inviteStaff(s.id).then((r) => ({ s, r })), onSuccess: ({ s, r }) => { setPanel({ name: s.name, phone: s.phone, invite: r }); void refresh(); } });
  const cancel = useMutation({ mutationFn: (id: string) => api.revokeInvite(id), onSuccess: () => void refresh() });
  const deact = useMutation({ mutationFn: (id: string) => teamApi.patchStaff(id, { active: false }), onSuccess: () => { setDx(null); void refresh(); } });
  const invite = useMutation({
    mutationFn: async () => { const s = await teamApi.addStaff({ name: f.name, phone: f.phone, roleId: f.roleId }); const r = await api.inviteStaff(s.id); return { s, r }; },
    onSuccess: ({ s, r }) => { setShowInvite(false); setPanel({ name: s.name, phone: s.phone ?? f.phone, invite: r }); setF({ name: "", phone: "", roleId: "" }); void refresh(); },
  });
  if (!can("staff.view")) return <NoAccess need="Manage staff" person={me.data?.user.name} role={me.data?.role.name} />;
  const list = staff.data ?? [];
  const logins = list.filter((s) => s.active && s.role.key !== "owner").length;
  const assignable = (roles.data?.roles ?? []).filter((r) => r.key !== "owner");
  const roleId = f.roleId || assignable[0]?.id || "";
  const plan = me.data?.garage.plan ?? "business";
  const planName = plan.charAt(0).toUpperCase() + plan.slice(1);
  const active = list.filter((s) => s.active && s.role.key !== "owner");
  const status = (s: StaffProfile) => (!s.active ? { l: "Deactivated", c: TONE.off } : s.hasPin || s.role.key === "owner" ? { l: "Active", c: TONE.active } : s.invite?.expired ? { l: "Invite expired", c: TONE.off } : s.invite ? { l: `Invited · ${Math.max(1, Math.ceil((new Date(s.invite.expiresAt).getTime() - now) / 86400000))}d left`, c: TONE.invited } : { l: "Not invited", c: TONE.invited });
  const tpl = owner ? `${COLS} 150px` : `${COLS}`;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Staff" subtitle={`Who can log in to ${me.data?.garage.name ?? "your garage"}, and what they can open.`}>
        {owner && <Button onClick={() => setShowInvite(true)}>{ico(WA)}Invite someone</Button>}
        {!owner && <ViewOnly />}
      </PageHeader>
      {panel && owner && <InviteSend name={panel.name} phone={panel.phone} invite={panel.invite} onClose={() => setPanel(null)} />}
      {showInvite && owner && (
        <section role="dialog" aria-labelledby="inv-h" className="flex w-full max-w-[560px] flex-col gap-4 self-center rounded-[20px] border border-line-strong bg-card p-6 shadow-[0_1px_2px_rgba(23,20,15,.05),0_24px_48px_-16px_rgba(23,20,15,.28)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1"><h2 id="inv-h" className="text-[22px] font-bold">Invite someone</h2><span className="text-sm text-ink-2">You send a link and tell them a 6-digit code. They choose their own PIN.</span></div>
            <button type="button" aria-label="Close" onClick={() => setShowInvite(false)} className="grid h-11 w-11 place-items-center rounded-xl bg-sunken">{ico("M6 6l12 12M18 6L6 18")}</button>
          </div>
          <Field label="Name"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Mobile number" hint="Used to send the link. They must type this same number to join."><Input inputMode="numeric" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="98xxx xxxxx" /></Field>
          <Field label="Role" hint={logins + 1 > INCLUDED_LOGINS ? `This will be login ${logins + 1} of ${INCLUDED_LOGINS}. It adds ${formatPaise(EXTRA_LOGIN_PAISE)} a month to your plan.` : `This will be login ${logins + 1} of ${INCLUDED_LOGINS}. It is included in your plan.`}>
            <Select value={roleId} onChange={(e) => setF({ ...f, roleId: e.target.value })}>{assignable.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
          </Field>
          <ErrorNote error={invite.error} />
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <Link href="/app/staff/new" className="text-sm font-semibold underline">Need pay and joining date? Use the full form</Link>
            <div className="flex gap-2.5"><Button variant="ghost" onClick={() => setShowInvite(false)}>Cancel</Button><Button disabled={invite.isPending || f.name.trim().length < 2 || !roleId} onClick={() => invite.mutate()}>Make invite</Button></div>
          </div>
        </section>
      )}
      <div className="flex flex-wrap items-stretch gap-3.5">
        <section className="flex min-w-[min(320px,100%)] flex-1 flex-col gap-2.5 rounded-2xl border border-line bg-card px-[18px] py-4">
          <div className="flex items-baseline justify-between"><span className="text-[15px] font-semibold">Staff logins used</span><span className="text-xl font-bold tabular-nums">{logins} of {INCLUDED_LOGINS}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-chip"><div className="h-full bg-ink" style={{ width: `${Math.min(100, (logins / INCLUDED_LOGINS) * 100)}%` }} /></div>
          <span className="text-[13px] text-muted">{planName} plan includes {INCLUDED_LOGINS} staff logins. The owner login is free. Each extra login is +{formatPaise(EXTRA_LOGIN_PAISE)} a month.</span>
        </section>
        <section className="flex min-w-[min(320px,100%)] flex-1 flex-col gap-1.5 rounded-2xl bg-sunken px-[18px] py-4">
          <span className="text-[15px] font-semibold">What each role can do</span>
          <span className="text-sm leading-normal text-ink-2">Manager runs the counter. Mechanic sees only own jobs, no prices, no phone numbers. Accountant handles money and reports.</span>
          {can("roles.manage") ? <Link href="/app/settings/roles" className="w-fit text-sm font-semibold underline">See and edit roles</Link> : null}
        </section>
      </div>
      {staff.isLoading && <Loading />}
      {staff.error && <ErrorState what="staff" error={staff.error} onRetry={() => staff.refetch()} />}
      {staff.data && list.length === 0 && <EmptyState title="No staff yet" body="Add the people who work with you. You send them a link and a code, and they set their own PIN." />}
      <ErrorNote error={pin.error ?? deact.error ?? cancel.error} />
      {list.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-line bg-card">
          <div className="overflow-x-auto"><div role="table" aria-label="Staff" style={{ minWidth: owner ? 920 : 700 }}>
            <div role="row" style={{ gridTemplateColumns: tpl }} className="grid gap-3 bg-sunken px-3.5 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2">
              <span role="columnheader">Person</span><span role="columnheader">Role</span><span role="columnheader">Phone</span><span role="columnheader">PIN</span><span role="columnheader">Last active</span><span role="columnheader">Status</span>{owner && <span role="columnheader" />}
            </div>
            {list.map((s) => {
              const st = status(s); const isOwner = s.role.key === "owner";
              return (
                <div key={s.id} role="row" style={{ gridTemplateColumns: tpl }} className={`grid items-center gap-3 border-t border-line-soft px-3.5 py-3 text-[15px] ${s.active ? "" : "opacity-70"}`}>
                  <span role="cell" className="flex min-w-0 items-center gap-2.5">
                    <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-night-line text-[13px] font-[650] text-night-text">{initials(s.name)}</span>
                    <span className="flex min-w-0 flex-col"><Link href={`/app/staff/${s.id}`} className="truncate font-semibold hover:underline">{s.name}</Link><span className="truncate text-[13px] text-muted">{isOwner ? "You · owner login" : s.title ?? ""}</span></span>
                  </span>
                  <span role="cell">{s.role.name}</span>
                  <span role="cell" className="tabular-nums">{owner ? s.phone ?? "" : ""}</span>
                  <span role="cell" className={`font-semibold ${isOwner ? "text-muted" : s.hasPin ? "text-ok" : "text-[#7a4b05]"}`}>{isOwner ? "Email login" : s.hasPin ? "Set" : "Not set"}</span>
                  <span role="cell">{ago(s.lastActiveAt)}</span>
                  <span role="cell"><span className={`inline-block rounded-full px-2.5 py-[3px] text-xs font-[650] ${st.c}`}>{st.l}</span></span>
                  {owner && (
                    <span role="cell" className="relative flex items-center justify-end gap-1.5">
                      {isOwner || !s.active ? null : <Button size="sm" variant="ghost" disabled={pin.isPending} onClick={() => pin.mutate(s)}>{s.hasPin ? "Reset PIN" : s.invite && !s.invite.expired ? "New invite" : "Send invite"}</Button>}
                      {!isOwner && (
                        <>
                          <button type="button" aria-label={`More for ${s.name}`} aria-expanded={menu === s.id} onClick={() => setMenu(menu === s.id ? null : s.id)} className="grid h-9 w-9 place-items-center rounded-xl border border-line-strong bg-card">{ico("M12 5h.01M12 12h.01M12 19h.01")}</button>
                          {menu === s.id && (
                            <div role="menu" className="absolute right-0 top-10 z-10 flex min-w-[190px] flex-col rounded-xl border border-line bg-card p-1 shadow-raised">
                              <Link role="menuitem" href={`/app/staff/${s.id}`} className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-paper">Open details</Link>
                              {!s.hasPin && s.invite && !s.invite.expired && <button role="menuitem" type="button" onClick={() => { setMenu(null); cancel.mutate(s.id); }} className="rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-paper">Cancel invite</button>}
                              {s.active
                                ? <button role="menuitem" type="button" onClick={() => { setMenu(null); setDx(s.id); }} className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-bad-ink hover:bg-bad-soft">Deactivate</button>
                                : <button role="menuitem" type="button" onClick={() => { setMenu(null); void teamApi.patchStaff(s.id, { active: true }).then(refresh); }} className="rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-paper">Turn access back on</button>}
                            </div>
                          )}
                        </>
                      )}
                    </span>
                  )}
                </div>
              );
            })}
          </div></div>
        </section>
      )}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card px-[18px] py-4">
        <div className="flex flex-col gap-1"><span className="text-[15px] font-semibold">Someone left the garage?</span><span className="text-sm text-ink-2">Deactivate them from the row menu. They are logged out at once and their login is free again. Their old jobs and notes stay.</span></div>
        {owner && <Button variant="danger" onClick={() => setDx(dx ?? active[0]?.id ?? null)} disabled={active.length === 0}>{ico("M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 20c0-3.3 3.6-6 8-6M16 16l5 5M21 16l-5 5")}Deactivate a person</Button>}
      </section>
      {dx && owner && (
        <div role="alertdialog" aria-label="Deactivate a person" className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#f0b8b0] bg-bad-soft p-4">
          <Select aria-label="Person to deactivate" value={dx} onChange={(e) => setDx(e.target.value)} className="max-w-[260px]">{active.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
          <span className="flex-1 text-sm text-bad-ink">They are signed out at once. Give their open jobs to someone first.</span>
          <Button variant="danger" disabled={deact.isPending} onClick={() => deact.mutate(dx)}>Yes, deactivate</Button><Button variant="ghost" onClick={() => setDx(null)}>Keep active</Button>
        </div>
      )}
    </div>
  );
}
