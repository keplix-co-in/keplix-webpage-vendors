"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Role } from "@/lib/api";
import { Button, Card, ErrorNote, Loading, PageHeader } from "@/components/ui";

function RoleCard({ role, all }: { role: Role; all: string[] }) {
  const qc = useQueryClient();
  const locked = role.key === "owner";
  const [perms, setPerms] = useState<string[]>(role.permissions);
  const save = useMutation({ mutationFn: () => api.updateRole(role.id, perms), onSuccess: () => void qc.invalidateQueries({ queryKey: ["roles"] }) });
  const toggle = (p: string) => setPerms((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between"><h2 className="font-bold">{role.name}{locked && <span className="ml-2 text-xs text-muted">Locked</span>}</h2>
        {!locked && <Button onClick={() => save.mutate()} disabled={save.isPending}>Save</Button>}</div>
      <ErrorNote error={save.error} />
      <div className="grid gap-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {all.map((p) => (
          <label key={p} className="flex items-center gap-2 font-mono text-xs">
            <input type="checkbox" checked={locked || perms.includes(p)} disabled={locked} onChange={() => toggle(p)} />{p}
          </label>
        ))}
      </div>
    </Card>
  );
}

export default function Roles() {
  const q = useQuery({ queryKey: ["roles"], queryFn: api.roles });
  return (
    <>
      <PageHeader title="Roles and permissions" />
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      <div className="space-y-4">{q.data?.roles.map((r) => <RoleCard key={r.id + r.permissions.join()} role={r} all={q.data.allPermissions} />)}</div>
    </>
  );
}
