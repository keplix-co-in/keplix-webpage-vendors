"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { teamApi } from "@/lib/team";
import { useCan, useMe } from "@/hooks/useMe";
import { OWNER_ONLY, PERM_GROUPS, unlisted } from "@/lib/permissionLabels";
import { Switch } from "@/components/Switch";
import { Button, Crumb, ErrorNote, ErrorState, Field, Input, LinkButton, Loading, NoAccess, PageHeader, Select } from "@/components/ui";

/** Everything that shows or moves money. The master switch below turns all of it off at once. */
const MONEY = ["jobs.prices", "bills.view", "bills.create", "bills.cancel", "payments.view", "payments.record", "payments.confirm", "udhaar.view", "udhaar.manage", "money.view", "expenses.view", "expenses.create", "cash.close", "stock.costs", "suppliers.pay"];

/** Edit one role: grouped switches, who is on the role, a summary. staff.manage is shown locked off. */
export default function RoleEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const me = useMe(); const qc = useQueryClient(); const router = useRouter();
  const q = useQuery({ queryKey: ["roles"], queryFn: api.roles, enabled: can("roles.manage") });
  const staff = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: can("roles.manage") && can("staff.view") });
  const [edit, setEdit] = useState<string[] | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [mv, setMv] = useState<boolean | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const role = q.data?.roles.find((r) => r.id === id);
  const mvOn = mv ?? (role ? role.permissions.some((p) => MONEY.includes(p)) : false);
  const del = useMutation({ mutationFn: () => teamApi.deleteRole(id), onSuccess: () => { void qc.invalidateQueries({ queryKey: ["roles"] }); router.push("/app/settings/roles"); } });
  const save = useMutation({
    mutationFn: () => teamApi.renameRole(id, { ...(name !== null ? { name: name.trim() } : {}), permissions: (edit ?? role!.permissions).filter((p) => !OWNER_ONLY.includes(p) && (mvOn || !MONEY.includes(p))) }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["roles"] }); void qc.invalidateQueries({ queryKey: ["me"] }); router.push("/app/settings/roles"); },
  });
  if (!can("roles.manage")) return <NoAccess need="Edit roles" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (!q.data || !role) return <ErrorState what="this role" error={q.error ?? new Error("Role not found")} onRetry={() => q.refetch()} />;
  const locked = role.key === "owner";
  const perms = (edit ?? role.permissions).filter((p) => mvOn || !MONEY.includes(p));
  const groups = [...PERM_GROUPS, ...(unlisted(q.data.allPermissions).length ? [{ name: "Other", items: unlisted(q.data.allPermissions).map((key) => ({ key, label: key, note: undefined as string | undefined })) }] : [])];
  const changed = (name !== null && name.trim() !== role.name) || (mv !== null && mv !== role.permissions.some((p) => MONEY.includes(p))) || (edit != null && (edit.length !== role.permissions.length || edit.some((p) => !role.permissions.includes(p))));
  const members = staff.data?.filter((s) => s.role.id === id && s.active) ?? [];
  const on = perms.filter((p) => !OWNER_ONLY.includes(p)).length;
  const custom = !role.isSystem;
  const nChanges = (edit ? Math.abs(edit.length - role.permissions.length) || (changed ? 1 : 0) : 0) + (name !== null && name.trim() !== role.name ? 1 : 0) + (mv !== null && mv !== role.permissions.some((p) => MONEY.includes(p)) ? 1 : 0);
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/settings/roles" label="Back to roles and permissions" />
      <PageHeader title={`Edit role: ${role.name}`} subtitle={locked ? "The Owner role has everything and cannot be reduced." : "Switch on only what the job needs."}>
        <LinkButton href="/app/settings/roles" variant="ghost">Cancel</LinkButton>
        {!locked && <Button onClick={() => save.mutate()} disabled={!changed || save.isPending}>{save.isPending ? "Saving…" : "Save role"}</Button>}
      </PageHeader>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-card px-4 py-3 text-sm"><span><b>Every change here is logged.</b> The audit log records who changed which permission, and when.</span><span aria-live="polite" className="ml-auto font-semibold text-ink-2">{changed ? `${Math.max(1, nChanges)} unsaved change${nChanges > 1 ? "s" : ""}` : "No changes yet"}</span></div>
      <ErrorNote error={save.error} />
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <section aria-labelledby="rn-h" className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
            <h2 id="rn-h" className="font-sans text-[17px] font-[650]">Role details</h2>
            <Field label="Role name" hint="Shown on the staff list and in the audit log."><Input value={name ?? role.name} disabled={locked || !custom} onChange={(e) => setName(e.target.value)} /></Field>
            {custom && <Field label="Started from" hint="Changing this resets the switches below."><Select value="" onChange={(e) => { const v = e.target.value; if (v === "blank") setEdit([]); else { const base = q.data?.roles.find((r) => r.key === v); if (base) setEdit([...base.permissions]); } }}><option value="">{role.name}</option><option value="mechanic">Mechanic (preset)</option><option value="manager">Manager (preset)</option><option value="blank">Blank</option></Select></Field>}
            <span className="text-[13px] text-muted">Custom roles are part of the Business plan</span>
          </section>
          {!locked && (
            <section aria-labelledby="mv-h" className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1"><h2 id="mv-h" className="font-sans text-[17px] font-[650]">Money visibility</h2><span className="text-sm text-ink-2">Master switch. When off, prices, bill amounts, dues and profit are never sent to this role&apos;s phone.</span></div>
                <Switch on={mvOn} label="Money visibility" onChange={() => { setMv(!mvOn); if (mvOn) setEdit((edit ?? role.permissions).filter((p) => !MONEY.includes(p))); }} />
              </div>
              {mvOn ? <div role="alert" className="rounded-xl bg-[#fdf0c8] p-3 text-sm text-[#7a4b05]"><b>Anyone with this role will see what you charge customers.</b> They can read prices and amounts on jobs and in estimates. Do this only for someone you trust with margins.</div>
                : <span className="text-sm text-ink-2">Off. Prices, discounts, payments, udhaar and expenses below are locked until you turn this on.</span>}
            </section>
          )}
          {groups.map((g) => {
            const n = g.items.filter((i) => perms.includes(i.key) && !OWNER_ONLY.includes(i.key)).length;
            return (
              <section key={g.name} aria-label={g.name} className="flex flex-col gap-1 rounded-2xl border border-line bg-card p-[22px]">
                <div className="mb-1 flex items-baseline justify-between"><h2 className="font-sans text-[17px] font-[650]">{g.name}</h2><span className="text-[13px] text-ink-2">{n} of {g.items.length} on</span></div>
                {g.items.map((it) => {
                  const moneyLocked = MONEY.includes(it.key) && !mvOn;
                  const lock = locked || OWNER_ONLY.includes(it.key) || moneyLocked;
                  return (
                    <div key={it.key} className="flex items-center justify-between gap-3 border-t border-line-soft py-2.5 first-of-type:border-0">
                      <span className="flex min-w-0 flex-col"><span className="text-[15px] font-medium">{it.label}</span>{(moneyLocked || it.note) && <span className="text-[13px] text-muted">{moneyLocked ? "Locked: money visibility is off." : it.note}</span>}</span>
                      <Switch on={locked || (perms.includes(it.key) && !OWNER_ONLY.includes(it.key))} disabled={lock} label={it.label} onChange={() => setEdit(perms.includes(it.key) ? perms.filter((p) => p !== it.key) : [...perms, it.key])} />
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <section className="flex flex-col gap-2.5 rounded-2xl border border-line bg-card p-[22px]">
            <h2 className="font-sans text-[17px] font-[650]">People in this role</h2>
            {members.length === 0 ? <span className="text-sm text-ink-2">Nobody is on this role yet.</span> : members.map((s) => <Link key={s.id} href={`/app/staff/${s.id}`} className="text-sm font-semibold underline">{s.name}</Link>)}
            <span className="text-[13px] text-muted">Change someone&apos;s role on their staff page.</span>
          </section>
          <section className="flex flex-col gap-1.5 rounded-2xl border border-line bg-card p-[22px]">
            <h2 className="font-sans text-[17px] font-[650]">What this role will see</h2>
            <span className="text-sm text-ink-2">{mvOn ? "Jobs and prices, with the permissions you switched on." : "Jobs without any price or amount. No bills, no udhaar, no profit."} Customer phones follow the Customers group.</span>
            <span className="text-sm font-semibold">{on} of {q.data.allPermissions.length} permissions on</span>
          </section>
          {custom && (
            <section className="flex flex-col gap-2.5 rounded-2xl border border-line bg-card p-[22px]">
              <h2 className="font-sans text-[17px] font-[650]">Delete this role</h2>
              <span className="text-sm text-ink-2">Move everyone to another role first. Past activity keeps this role&apos;s name.</span>
              {confirmDel ? <div className="flex gap-2"><Button variant="danger" disabled={del.isPending || members.length > 0} onClick={() => del.mutate()}>Yes, delete</Button><Button variant="ghost" onClick={() => setConfirmDel(false)}>Keep it</Button></div>
                : <Button variant="danger" className="w-fit" onClick={() => setConfirmDel(true)}>Delete role</Button>}
              {members.length > 0 && <span className="text-[13px] text-bad-ink">{members.length} {members.length === 1 ? "person is" : "people are"} on this role. Move them first.</span>}
              <ErrorNote error={del.error} />
            </section>
          )}
          <section className="rounded-2xl border border-line bg-card p-[18px]"><b className="block text-[15px]">Enforced on our server</b><span className="text-sm text-ink-2">Switches are checked on the server for every request, including money fields. Adding staff stays Owner only and cannot be given away.</span>{can("audit.view") && <Link href="/app/audit" className="mt-1 block text-sm font-semibold underline">Open audit log</Link>}</section>
        </aside>
      </div>
    </div>
  );
}
