"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Empty, ErrorNote, Loading, PageHeader } from "@/components/ui";

export default function Audit() {
  const q = useQuery({ queryKey: ["audit"], queryFn: api.audit });
  return (
    <>
      <PageHeader title="Audit log" />
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {q.data?.length === 0 && <Empty>Nothing logged yet.</Empty>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card text-sm">
        {q.data?.map((a) => <li key={a.id} className="flex flex-wrap gap-3 p-3"><span className="font-mono text-xs text-muted">{new Date(a.createdAt).toLocaleString("en-IN")}</span><span>{a.actor?.name ?? (a.actorMembershipId ? "Staff" : "System")}</span><span className="font-medium">{a.action}</span><span className="font-mono text-xs">{a.entity}:{a.entityId}</span></li>)}
      </ul>
    </>
  );
}
