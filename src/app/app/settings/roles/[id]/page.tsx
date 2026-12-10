"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { OWNER_ONLY, PERM_GROUPS, unlisted } from "@/lib/permissionLabels";
import { Switch } from "@/components/Switch";
import { Button, Crumb, ErrorNote, ErrorState, LinkButton, Loading, NoAccess, PageHeader } from "@/components/ui";

/** Edit one role: grouped switches, who is on the role, a summary. staff.manage is shown locked off. */
export default function RoleEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const me = useMe(); const qc = useQueryClient(); const router = useRouter();
  const q = useQuery({ queryKey: ["roles"], queryFn: api.roles, enabled: can("roles.manage") });
  const staff = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: can("roles.manage") && can("staff.view") });
  const [edit, setEdit] = useState<string[] | null>(null);
  const save = useMutation({
    mutationFn: () => api.updateRole(id, (edit ?? []).filter((p) => !OWNER_ONLY.includes(p))),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["roles"] }); void qc.invalidateQueries({ queryKey: ["me"] }); router.push("/app/settings/roles"); },
  });
  if (!can("roles.manage")) return <NoAccess need="Edit roles" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  const role = q.data?.roles.find((r) => r.id === id);
  if (!q.data || !role) return <ErrorState what="this role" error={q.error ?? new Error("Role not found")} onRetry={() => q.refetch()} />;
  const locked = role.key === "owner";
  const perms = edit ?? role.permissions;
  const groups = [...PERM_GROUPS, ...(unlisted(q.data.allPermissions).length ? [{ name: "Other", items: unlisted(q.data.allPermissions).map((key) => ({ key, label: key, note: undefined as string | undefined })) }] : [])];
  const changed = edit != null && (edit.length !== role.permissions.length || edit.some((p) => !role.permissions.includes(p)));
  const members = staff.data?.filter((s) => s.role.id === id && s.active) ?? [];
  const on = perms.filter((p) => !OWNER_ONLY.includes(p)).length;
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/settings/roles" label="Back to roles and permissions" />
      <PageHeader title={`Edit role: ${role.name}`} subtitle={locked ? "The Owner role has everything and cannot be reduced." : "Switch on only what the job needs."}>
        <LinkButton href="/app/settings/roles" variant="ghost">Cancel</LinkButton>
        {!locked && <Button onClick={() => save.mutate()} disabled={!changed || save.isPending}>Save changes</Button>}
      </PageHeader>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-card px-4 py-3 text-sm"><span><b>Every change here is logged.</b> The audit log records who changed which permission, and when.</span><span aria-live="polite" className="ml-auto font-semibold text-ink-2">{changed ? "Unsaved changes" : "No changes yet"}</span></div>
      <ErrorNote error={save.error} />
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          {groups.map((g) => {
            const n = g.items.filter((i) => perms.includes(i.key) && !OWNER_ONLY.includes(i.key)).length;
            return (
              <section key={g.name} aria-label={g.name} className="flex flex-col gap-1 rounded-2xl border border-line bg-card p-[22px]">
                <div className="mb-1 flex items-baseline justify-between"><h2 className="font-sans text-[17px] font-[650]">{g.name}</h2><span className="text-[13px] text-ink-2">{n} of {g.items.length} on</span></div>
                {g.items.map((it) => {
                  const lock = locked || OWNER_ONLY.includes(it.key);
                  return (
                    <div key={it.key} className="flex items-center justify-between gap-3 border-t border-line-soft py-2.5 first-of-type:border-0">
                      <span className="flex min-w-0 flex-col"><span className="text-[15px] font-medium">{it.label}</span>{it.note && <span className="text-[13px] text-muted">{it.note}</span>}</span>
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
            <span className="text-sm text-ink-2">{on} of {q.data.allPermissions.length} permissions on.</span>
          </section>
          <section className="rounded-2xl border border-line bg-card p-[18px]"><b className="block text-[15px]">Enforced on our server</b><span className="text-sm text-ink-2">Switches are checked on the server for every request, including money fields. Adding staff stays Owner only and cannot be given away.</span></section>
        </aside>
      </div>
    </div>
  );
}
