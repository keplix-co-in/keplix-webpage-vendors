"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type AuditEntry } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { Button, EmptyState, ErrorState, Field, Loading, NoAccess, PageHeader, Select } from "@/components/ui";
import { downloadCsv } from "@/components/reports";

const RANGE = [["all", "All time"], ["today", "Today"], ["7", "Last 7 days"], ["30", "Last 30 days"]] as const;
const when = (iso: string) => new Date(iso);
const short = (v: unknown): string => (v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v));
/** Changed keys only, "key: value" for a before or an after snapshot. */
function diff(a: AuditEntry) {
  const b = (a.before && typeof a.before === "object" ? a.before : null) as Record<string, unknown> | null;
  const n = (a.after && typeof a.after === "object" ? a.after : null) as Record<string, unknown> | null;
  if (!b && !n) return { before: short(a.before), after: short(a.after) };
  const keys = Array.from(new Set([...Object.keys(b ?? {}), ...Object.keys(n ?? {})])).filter((k) => short(b?.[k]) !== short(n?.[k]));
  return { before: keys.map((k) => `${k}: ${short(b?.[k]) || "none"}`).join(", "), after: keys.map((k) => `${k}: ${short(n?.[k]) || "none"}`).join(", ") };
}

export default function Audit() {
  const can = useCan(); const me = useMe();
  const q = useQuery({ queryKey: ["audit"], queryFn: api.audit, enabled: can("audit.view") });
  const [who, setWho] = useState("all"); const [what, setWhat] = useState("all"); const [range, setRange] = useState<(typeof RANGE)[number][0]>("all");
  const [now] = useState(() => Date.now());
  if (!can("audit.view")) return <NoAccess need="View audit log" person={me.data?.user.name} role={me.data?.role.name} />;
  const logs = q.data ?? [];
  const people = Array.from(new Map(logs.filter((l) => l.actor).map((l) => [l.actor!.id, l.actor!.name]))).sort((a, b) => a[1].localeCompare(b[1]));
  const entities = Array.from(new Set(logs.map((l) => l.entity))).sort();
  const cut = range === "all" ? 0 : range === "today" ? new Date(new Date(now + 5.5 * 3600_000).toISOString().slice(0, 10) + "T00:00:00+05:30").getTime() : now - Number(range) * 86_400_000;
  const shown = logs.filter((l) => (who === "all" || l.actor?.id === who) && (what === "all" || l.entity === what) && when(l.createdAt).getTime() >= cut);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Audit log" subtitle="Who changed money, roles or settings, and when.">
        <Button variant="ghost" disabled={shown.length === 0} onClick={() => downloadCsv("audit-log", [["Time", "Who", "Action", "What", "Before", "After"], ...shown.map((l) => { const d = diff(l); return [when(l.createdAt).toLocaleString("en-IN"), l.actor?.name ?? "", l.action, `${l.entity} ${l.entityId}`, d.before, d.after]; })])}>Export CSV</Button>
      </PageHeader>
      <div className="flex flex-wrap items-end gap-3.5">
        <Field label="Person"><Select value={who} onChange={(e) => setWho(e.target.value)}><option value="all">Everyone</option>{people.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</Select></Field>
        <Field label="What happened"><Select value={what} onChange={(e) => setWhat(e.target.value)}><option value="all">All actions</option>{entities.map((e) => <option key={e} value={e}>{e}</option>)}</Select></Field>
        <Field label="Date"><Select value={range} onChange={(e) => setRange(e.target.value as typeof range)}>{RANGE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <span className="pb-3 text-sm text-ink-2">{shown.length} of {logs.length} entries</span>
      </div>
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="the audit log" error={q.error} onRetry={() => q.refetch()} />}
      {q.data && shown.length === 0 && <EmptyState title="Nothing logged yet" body="Changes to money, roles and settings show up here." />}
      {shown.length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-[18px]">
          <div className="overflow-x-auto"><div role="table" aria-label="Audit log" className="min-w-[760px]">
            <div role="row" className="grid grid-cols-[130px_150px_minmax(0,1.4fr)_minmax(0,1.4fr)] gap-3 px-1 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2"><span role="columnheader">Time</span><span role="columnheader">Who</span><span role="columnheader">What they did</span><span role="columnheader">Before → after</span></div>
            {shown.map((l) => { const d = diff(l); return (
              <div key={l.id} role="row" className="grid grid-cols-[130px_150px_minmax(0,1.4fr)_minmax(0,1.4fr)] items-start gap-3 border-t border-line-soft px-1 py-3 text-sm">
                <span role="cell" className="flex flex-col"><span className="font-semibold">{when(l.createdAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}</span><span className="text-xs text-muted">{when(l.createdAt).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</span></span>
                <span role="cell" className="font-semibold">{l.actor?.name ?? (l.actorMembershipId ? "Staff" : "System")}</span>
                <span role="cell" className="flex flex-col"><span className="font-semibold">{l.action}</span><span className="break-all font-mono text-xs text-muted">{l.entity}:{l.entityId}</span></span>
                <span role="cell" className="break-words">{d.before || d.after ? <><span className="text-ink-2">{d.before || "none"}</span> <span aria-hidden>→</span> <span className="font-semibold">{d.after || "none"}</span></> : <span className="text-muted">No value changed</span>}</span>
              </div>); })}
          </div></div>
          <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-line-soft pt-3 text-[13px] text-ink-2"><span>Entries cannot be edited or deleted, by anyone, including you.</span></div>
        </section>
      )}
    </div>
  );
}
