"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { teamApi } from "@/lib/team";
import { useCan, useMe } from "@/hooks/useMe";
import { OWNER_ONLY, PERM_GROUPS, unlisted } from "@/lib/permissionLabels";
import { Switch } from "@/components/Switch";
import { Button, ErrorNote, ErrorState, Field, Input, Loading, NoAccess, PageHeader, Select } from "@/components/ui";

const LINES: Record<string, string> = { manager: tk("Runs the counter: jobs, customers, bills and stock."), mechanic: tk("Sees own jobs, updates work, adds photos. No prices, no phones."), accountant: tk("Money, udhaar, closing and reports. Cannot create jobs.") };
/** Roles and permissions: preset cards and one switch per permission per role. Owner column is locked. staff.manage can never be given to another role. */
export default function Roles() {
  const tr = useT();
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["roles"], queryFn: api.roles, enabled: can("roles.manage") });
  const staff = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: can("roles.manage") && can("staff.view") });
  const [edits, setEdits] = useState<Record<string, string[]>>({});
  const [saved, setSaved] = useState(false);
  const router = useRouter();
  const [mk, setMk] = useState<{ name: string; base: string } | null>(null);
  const save = useMutation({
    mutationFn: async () => { for (const [id, perms] of Object.entries(edits)) await api.updateRole(id, perms.filter((p) => !OWNER_ONLY.includes(p))); },
    onSuccess: () => { setEdits({}); setSaved(true); void qc.invalidateQueries({ queryKey: ["roles"] }); void qc.invalidateQueries({ queryKey: ["me"] }); },
  });
  const create = useMutation({
    mutationFn: () => { const base = q.data?.roles.find((r) => r.id === mk?.base); return teamApi.createRole({ name: mk!.name.trim(), permissions: (base?.permissions ?? []).filter((p) => !OWNER_ONLY.includes(p)) }); },
    onSuccess: (r) => { void qc.invalidateQueries({ queryKey: ["roles"] }); router.push(`/app/settings/roles/${r.id}`); },
  });
  if (!can("roles.manage")) return <NoAccess need={tr("Edit roles")} person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorState what="roles" error={q.error} onRetry={() => q.refetch()} />;
  const roles = q.data.roles;
  const owner = roles.find((r) => r.key === "owner");
  const others = roles.filter((r) => r.key !== "owner");
  const has = (id: string, perms: string[], p: string) => (edits[id] ?? perms).includes(p);
  const toggle = (id: string, perms: string[], p: string) => { setSaved(false); const cur = edits[id] ?? perms; setEdits({ ...edits, [id]: cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p] }); };
  const groups = [...PERM_GROUPS, ...(unlisted(q.data.allPermissions).length ? [{ name: tk("Other"), items: unlisted(q.data.allPermissions).map((key) => ({ key, label: key, note: undefined as string | undefined })) }] : [])];
  const total = q.data.allPermissions.length;
  const changes = Object.keys(edits).length;
  const people = (id: string) => staff.data?.filter((s) => s.role.id === id && s.active).length;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={tr("Roles and permissions")} subtitle={tr("Choose what Manager, Mechanic and Accountant can see and do.")}>
        <Button onClick={() => save.mutate()} disabled={!changes || save.isPending}>{save.isPending ? tr("Saving…") : saved ? tr("Saved and logged") : tr("Save changes")}</Button>
      </PageHeader>
      <ErrorNote error={save.error ?? create.error} />
      <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))]">
        {owner && <RoleCard name={tr("Owner")} people={people(owner.id)} line={tr("Everything. This role is locked and cannot be reduced.")} count={tr("{a} of {b} permissions", { a: total, b: total })} />}
        {others.map((r) => (
          <RoleCard key={r.id} name={r.name} id={r.id} people={people(r.id)} line={tr(LINES[r.key] ?? "Custom role. Open it to change what it can do.")} count={tr("{a} of {b} permissions", { a: (edits[r.id] ?? r.permissions).filter((p) => !OWNER_ONLY.includes(p)).length, b: total })} />
        ))}
        <div className="flex flex-col gap-1.5 rounded-2xl border border-dashed border-line-strong bg-paper p-[18px]">
          <div className="flex items-baseline justify-between gap-2"><span className="font-heading text-[17px] font-bold">{tr("Custom role")}</span><span className="rounded-full bg-chip px-2.5 py-[3px] text-xs font-[650] text-[#4a443b]">{tr("Business only")}</span></div>
          <span className="text-sm text-ink-2">{tr("Need a Store keeper or a Service helper? Start from a preset and change it.")}</span>
          {mk ? (
            <div className="mt-1 flex flex-col gap-2.5">
              <Field label={tr("Role name")}><Input value={mk.name} onChange={(e) => setMk({ ...mk, name: e.target.value })} placeholder={tr("Store keeper")} /></Field>
              <Field label={tr("Started from")}><Select value={mk.base} onChange={(e) => setMk({ ...mk, base: e.target.value })}><option value="">{tr("Blank")}</option>{others.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>
              <div className="flex gap-2"><Button disabled={mk.name.trim().length < 2 || create.isPending} onClick={() => create.mutate()}>{tr("Create role")}</Button><Button variant="ghost" onClick={() => setMk(null)}>{tr("Cancel")}</Button></div>
            </div>
          ) : <Button variant="ghost" className="mt-1 w-fit" onClick={() => setMk({ name: "", base: others.find((r) => r.key === "mechanic")?.id ?? "" })}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>{tr("Create custom role")}</Button>}
        </div>
      </div>
      <section aria-labelledby="mx-h" className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
        <div className="flex flex-wrap items-end justify-between gap-2"><div><h2 id="mx-h" className="font-sans text-[17px] font-[650]">{tr("What each role can do")}</h2><p className="mt-1 text-[13px] text-ink-2">{tr("Switch a permission on or off. It applies to everyone with that role as soon as you save.")}</p></div>
          <span aria-live="polite" className="text-sm font-semibold text-ink-2">{changes ? tr("{a} role{b} with unsaved changes", { a: changes, b: changes > 1 ? "s" : "" }) : saved ? tr("Saved and logged") : tr("No changes yet")}</span></div>
        <div className="overflow-x-auto"><div role="table" aria-label={tr("Permissions by role")} style={{ minWidth: 360 + others.length * 110 }}>
          <div role="row" style={{ gridTemplateColumns: `minmax(0,1fr) 80px ${others.map(() => "110px").join(" ")}` }} className="grid items-center gap-2 border-b border-line px-1 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2">
            <span role="columnheader">{tr("Permission")}</span><span role="columnheader" className="text-center">{tr("Owner")}</span>{others.map((r) => <span key={r.id} role="columnheader" className="text-center">{r.name}</span>)}
          </div>
          {groups.map((g) => (
            <div key={g.name} role="rowgroup">
              <div className="bg-paper px-1 py-1.5 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2">{tr(g.name)}</div>
              {g.items.map((it) => {
                const locked = OWNER_ONLY.includes(it.key);
                return (
                  <div key={it.key} role="row" style={{ gridTemplateColumns: `minmax(0,1fr) 80px ${others.map(() => "110px").join(" ")}` }} className="grid items-center gap-2 border-t border-line-soft px-1 py-2.5">
                    <span role="cell" className="flex flex-col"><span className="text-[15px] font-medium">{tr(it.label)}</span>{it.note && <span className="text-[13px] text-muted">{tr(it.note)}</span>}</span>
                    <span role="cell" className="flex justify-center" title={tr("Owner always has this")}><Switch on disabled label={tr("Owner {a}", { a: tr(it.label) })} onChange={() => {}} /></span>
                    {others.map((r) => <span key={r.id} role="cell" className="flex justify-center">{locked ? <Switch on={false} disabled label={`${r.name} ${tr(it.label)}`} onChange={() => {}} /> : <Switch on={has(r.id, r.permissions, it.key)} label={`${r.name} ${tr(it.label)}`} onChange={() => toggle(r.id, r.permissions, it.key)} />}</span>)}
                  </div>
                );
              })}
            </div>
          ))}
        </div></div>
      </section>
      <div className="grid gap-3.5 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-card p-[18px]"><b className="block text-[15px]">{tr("Money fields are hidden on our server, not just on screen")}</b><span className="text-sm text-ink-2">{tr("If a role cannot see prices, the amounts are never sent to their phone.")}</span></div>
        <div className="rounded-2xl border border-line bg-card p-[18px]"><b className="block text-[15px]">{tr("Every change is written to the audit log")}</b><span className="text-sm text-ink-2">{tr("Who changed which permission, and when.")} </span>{can("audit.view") && <Link href="/app/audit" className="block text-sm font-semibold underline">{tr("Open audit log")}</Link>}</div>
      </div>
    </div>
  );
}
function RoleCard({ name, id, people, line, count }: { name: string; id?: string; people?: number; line: string; count: string }) {
  const tr = useT();
  const body = (<><div className="flex items-baseline justify-between gap-2"><span className="font-heading text-[17px] font-bold">{name}</span>{people != null && <span className="text-[13px] text-ink-2">{people === 1 ? tr("1 person") : tr("{a} people", { a: people })}</span>}</div><span className="text-sm text-ink-2">{line}</span><span className="text-[13px] font-semibold">{count}</span></>);
  const cls = "flex flex-col gap-1.5 rounded-2xl border border-line bg-card p-[18px]";
  return id ? <Link href={`/app/settings/roles/${id}`} className={`${cls} hover:border-line-strong`}>{body}</Link> : <div className={cls}>{body}</div>;
}
