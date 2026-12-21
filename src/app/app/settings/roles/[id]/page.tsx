"use client";
import { useT, tk } from "@/lib/i18n";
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
  const tr = useT();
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
  if (!can("roles.manage")) return <NoAccess need={tr("Edit roles")} person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (!q.data || !role) return <ErrorState what={tr("this role")} error={q.error ?? new Error(tr("Role not found"))} onRetry={() => q.refetch()} />;
  const locked = role.key === "owner";
  const perms = (edit ?? role.permissions).filter((p) => mvOn || !MONEY.includes(p));
  const groups = [...PERM_GROUPS, ...(unlisted(q.data.allPermissions).length ? [{ name: tk("Other"), items: unlisted(q.data.allPermissions).map((key) => ({ key, label: key, note: undefined as string | undefined })) }] : [])];
  const changed = (name !== null && name.trim() !== role.name) || (mv !== null && mv !== role.permissions.some((p) => MONEY.includes(p))) || (edit != null && (edit.length !== role.permissions.length || edit.some((p) => !role.permissions.includes(p))));
  const members = staff.data?.filter((s) => s.role.id === id && s.active) ?? [];
  const on = perms.filter((p) => !OWNER_ONLY.includes(p)).length;
  const custom = !role.isSystem;
  const nChanges = (edit ? Math.abs(edit.length - role.permissions.length) || (changed ? 1 : 0) : 0) + (name !== null && name.trim() !== role.name ? 1 : 0) + (mv !== null && mv !== role.permissions.some((p) => MONEY.includes(p)) ? 1 : 0);
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/settings/roles" label={tr("Back to roles and permissions")} />
      <PageHeader title={tr("Edit role: {a}", { a: role.name })} subtitle={locked ? tr("The Owner role has everything and cannot be reduced.") : tr("Switch on only what the job needs.")}>
        <LinkButton href="/app/settings/roles" variant="ghost">{tr("Cancel")}</LinkButton>
        {!locked && <Button onClick={() => save.mutate()} disabled={!changed || save.isPending}>{save.isPending ? tr("Saving…") : tr("Save role")}</Button>}
      </PageHeader>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-card px-4 py-3 text-sm"><span><b>{tr("Every change here is logged.")}</b> {tr("The audit log records who changed which permission, and when.")}</span><span aria-live="polite" className="ml-auto font-semibold text-ink-2">{changed ? tr("{a} unsaved change{b}", { a: Math.max(1, nChanges), b: nChanges > 1 ? "s" : "" }) : tr("No changes yet")}</span></div>
      <ErrorNote error={save.error} />
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <section aria-labelledby="rn-h" className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
            <h2 id="rn-h" className="font-sans text-[17px] font-[650]">{tr("Role details")}</h2>
            <Field label={tr("Role name")} hint={tr("Shown on the staff list and in the audit log.")}><Input value={name ?? role.name} disabled={locked || !custom} onChange={(e) => setName(e.target.value)} /></Field>
            {custom && <Field label={tr("Started from")} hint={tr("Changing this resets the switches below.")}><Select value="" onChange={(e) => { const v = e.target.value; if (v === "blank") setEdit([]); else { const base = q.data?.roles.find((r) => r.key === v); if (base) setEdit([...base.permissions]); } }}><option value="">{role.name}</option><option value="mechanic">{tr("Mechanic (preset)")}</option><option value="manager">{tr("Manager (preset)")}</option><option value="blank">{tr("Blank")}</option></Select></Field>}
            <span className="text-[13px] text-muted">{tr("Custom roles are part of the Business plan")}</span>
          </section>
          {!locked && (
            <section aria-labelledby="mv-h" className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1"><h2 id="mv-h" className="font-sans text-[17px] font-[650]">{tr("Money visibility")}</h2><span className="text-sm text-ink-2">{tr("Master switch. When off, prices, bill amounts, dues and profit are never sent to this role's phone.")}</span></div>
                <Switch on={mvOn} label={tr("Money visibility")} onChange={() => { setMv(!mvOn); if (mvOn) setEdit((edit ?? role.permissions).filter((p) => !MONEY.includes(p))); }} />
              </div>
              {mvOn ? <div role="alert" className="rounded-xl bg-[#fdf0c8] p-3 text-sm text-[#7a4b05]"><b>{tr("Anyone with this role will see what you charge customers.")}</b> {tr("They can read prices and amounts on jobs and in estimates. Do this only for someone you trust with margins.")}</div>
                : <span className="text-sm text-ink-2">{tr("Off. Prices, discounts, payments, udhaar and expenses below are locked until you turn this on.")}</span>}
            </section>
          )}
          {groups.map((g) => {
            const n = g.items.filter((i) => perms.includes(i.key) && !OWNER_ONLY.includes(i.key)).length;
            return (
              <section key={g.name} aria-label={tr(g.name)} className="flex flex-col gap-1 rounded-2xl border border-line bg-card p-[22px]">
                <div className="mb-1 flex items-baseline justify-between"><h2 className="font-sans text-[17px] font-[650]">{tr(g.name)}</h2><span className="text-[13px] text-ink-2">{tr("{a} of {b} on", { a: n, b: g.items.length })}</span></div>
                {g.items.map((it) => {
                  const moneyLocked = MONEY.includes(it.key) && !mvOn;
                  const lock = locked || OWNER_ONLY.includes(it.key) || moneyLocked;
                  return (
                    <div key={it.key} className="flex items-center justify-between gap-3 border-t border-line-soft py-2.5 first-of-type:border-0">
                      <span className="flex min-w-0 flex-col"><span className="text-[15px] font-medium">{tr(it.label)}</span>{(moneyLocked || it.note) && <span className="text-[13px] text-muted">{moneyLocked ? tr("Locked: money visibility is off.") : tr(it.note!)}</span>}</span>
                      <Switch on={locked || (perms.includes(it.key) && !OWNER_ONLY.includes(it.key))} disabled={lock} label={tr(it.label)} onChange={() => setEdit(perms.includes(it.key) ? perms.filter((p) => p !== it.key) : [...perms, it.key])} />
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <section className="flex flex-col gap-2.5 rounded-2xl border border-line bg-card p-[22px]">
            <h2 className="font-sans text-[17px] font-[650]">{tr("People in this role")}</h2>
            {members.length === 0 ? <span className="text-sm text-ink-2">{tr("Nobody is on this role yet.")}</span> : members.map((s) => <Link key={s.id} href={`/app/staff/${s.id}`} className="text-sm font-semibold underline">{s.name}</Link>)}
            <span className="text-[13px] text-muted">{tr("Change someone's role on their staff page.")}</span>
          </section>
          <section className="flex flex-col gap-1.5 rounded-2xl border border-line bg-card p-[22px]">
            <h2 className="font-sans text-[17px] font-[650]">{tr("What this role will see")}</h2>
            <span className="text-sm text-ink-2">{mvOn ? tr("Jobs and prices, with the permissions you switched on.") : tr("Jobs without any price or amount. No bills, no udhaar, no profit.")} {tr("Customer phones follow the Customers group.")}</span>
            <span className="text-sm font-semibold">{tr("{a} of {b} permissions on", { a: on, b: q.data.allPermissions.length })}</span>
          </section>
          {custom && (
            <section className="flex flex-col gap-2.5 rounded-2xl border border-line bg-card p-[22px]">
              <h2 className="font-sans text-[17px] font-[650]">{tr("Delete this role")}</h2>
              <span className="text-sm text-ink-2">{tr("Move everyone to another role first. Past activity keeps this role's name.")}</span>
              {confirmDel ? <div className="flex gap-2"><Button variant="danger" disabled={del.isPending || members.length > 0} onClick={() => del.mutate()}>{tr("Yes, delete")}</Button><Button variant="ghost" onClick={() => setConfirmDel(false)}>{tr("Keep it")}</Button></div>
                : <Button variant="danger" className="w-fit" onClick={() => setConfirmDel(true)}>{tr("Delete role")}</Button>}
              {members.length > 0 && <span className="text-[13px] text-bad-ink">{members.length} {members.length === 1 ? tr("person is") : tr("people are")} {tr("on this role. Move them first.")}</span>}
              <ErrorNote error={del.error} />
            </section>
          )}
          <section className="rounded-2xl border border-line bg-card p-[18px]"><b className="block text-[15px]">{tr("Enforced on our server")}</b><span className="text-sm text-ink-2">{tr("Switches are checked on the server for every request, including money fields. Adding staff stays Owner only and cannot be given away.")}</span>{can("audit.view") && <Link href="/app/audit" className="mt-1 block text-sm font-semibold underline">{tr("Open audit log")}</Link>}</section>
        </aside>
      </div>
    </div>
  );
}
