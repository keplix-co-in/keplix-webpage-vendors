"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type AttStatus } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { daysInMonth, monthIST, shiftMonth, todayIST } from "@/lib/dates";
import { Button, EmptyState, ErrorNote, ErrorState, Loading, NoAccess, PageHeader, StatTile, TileGrid, ViewOnly } from "@/components/ui";

const CODE: Record<AttStatus, string> = { present: "P", absent: "A", half: "H", leave: "L", weekoff: "WO" };
const LABEL: Record<AttStatus, string> = { present: "Present", absent: "Absent", half: "Half day", leave: "Leave", weekoff: "Weekly off" };
const CHIP: Record<AttStatus, string> = { present: "bg-[#d8f3e1] text-[#135c32]", absent: "bg-bad-soft text-bad-ink", half: "bg-[#fdf0c8] text-[#7a4b05]", leave: "bg-[#dde8fd] text-[#1d3f99]", weekoff: "bg-chip text-[#4a443b]" };
const STATUSES = Object.keys(CODE) as AttStatus[];
const MONTH = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

export default function Attendance() {
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const [month, setMonth] = useState(monthIST());
  const q = useQuery({ queryKey: ["attendance", month], queryFn: () => api.attendance(month), enabled: can("attendance.view") });
  const set = useMutation({ mutationFn: api.setAttendance, onSuccess: () => qc.invalidateQueries({ queryKey: ["attendance"] }) });
  const markAll = useMutation({
    mutationFn: async () => { for (const m of unmarked) await api.setAttendance({ membershipId: m, date: today, status: "present" }); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["attendance"] }),
  });
  const today = todayIST();
  const staff = q.data?.staff ?? [];
  const map = new Map(q.data?.entries.map((e) => [`${e.membershipId}|${e.date}`, e.status]));
  const unmarked = month === monthIST() ? staff.filter((s) => !map.has(`${s.membershipId}|${today}`)).map((s) => s.membershipId) : [];
  if (!can("attendance.view")) return <NoAccess need="View attendance" person={me.data?.user.name} role={me.data?.role.name} />;
  const manage = can("attendance.manage");
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  const todayCount = (s: AttStatus[]) => staff.filter((m) => s.includes(map.get(`${m.membershipId}|${today}`) as AttStatus)).length;
  const dow = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }).slice(0, 2);
  const isThisMonth = month === monthIST();
  function csv() {
    const rows = [["Staff", "Role", ...days.map((d) => d.slice(8)), "P", "A", "H", "L"], ...staff.map((s) => { const sm = q.data!.summary[s.membershipId] ?? {}; return [s.name, s.role, ...days.map((d) => { const v = map.get(`${s.membershipId}|${d}`); return v ? CODE[v] : ""; }), sm.present ?? 0, sm.absent ?? 0, sm.half ?? 0, sm.leave ?? 0]; })];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n")], { type: "text/csv" })); a.download = `attendance-${month}.csv`; a.click(); URL.revokeObjectURL(a.href);
  }
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Attendance register, ${MONTH(month).split(" ")[0]}`} subtitle="Who came to work, day by day.">
        {!manage && <ViewOnly />}
        <div className="flex items-center gap-1.5" role="group" aria-label="Month">
          <button type="button" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))} className="h-11 w-11 rounded-xl border border-line-strong bg-card text-lg">‹</button>
          <button type="button" aria-label="Next month" disabled={month >= monthIST()} onClick={() => setMonth(shiftMonth(month, 1))} className="h-11 w-11 rounded-xl border border-line-strong bg-card text-lg disabled:opacity-50">›</button>
        </div>
        <Button variant="ghost" onClick={csv} disabled={!q.data || staff.length === 0}>Export register</Button>
        {manage && unmarked.length > 0 && <Button onClick={() => markAll.mutate()} disabled={markAll.isPending}>Mark {unmarked.length === staff.length ? "everyone" : `${unmarked.length} unmarked`} present today</Button>}
      </PageHeader>
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="attendance" error={q.error} onRetry={() => q.refetch()} />}
      <ErrorNote error={set.error ?? markAll.error} />
      {q.data && staff.length === 0 && <EmptyState title="No staff to show" body="Add staff first, then mark who comes to work." />}
      {q.data && staff.length > 0 && (
        <>
          {isThisMonth && (
            <TileGrid>
              <StatTile label="Present today" value={`${todayCount(["present", "half"])} of ${staff.length}`} note={unmarked.length ? `${unmarked.length} not marked yet` : "Everyone is marked"} tone={unmarked.length ? undefined : "in"} />
              <StatTile label="Absent or on leave today" value={todayCount(["absent", "leave"])} note={todayCount(["absent", "leave"]) ? "See the register below" : "Nobody off today"} />
            </TileGrid>
          )}
          <section aria-labelledby="rg-h" className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="rg-h" className="font-sans text-[17px] font-[650]">Monthly register</h2>
              <span className="flex flex-wrap gap-2 text-xs font-semibold">{STATUSES.map((s) => <span key={s} className={`rounded-full px-2.5 py-[3px] ${CHIP[s]}`}>{CODE[s]} {LABEL[s].toLowerCase()}</span>)}</span></div>
            <div className="overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-0.5 text-xs">
                <caption className="sr-only">Attendance register for {MONTH(month)}</caption>
                <thead><tr><th scope="col" className="sticky left-0 z-[1] min-w-32 bg-card p-2 text-left text-sm">Staff</th>
                  {days.map((d) => <th key={d} scope="col" className={`min-w-8 px-0.5 py-1 text-center font-semibold ${d === today ? "text-accent" : "text-ink-2"}`}><span className="block text-[11px] font-medium">{dow(d)}</span>{Number(d.slice(8))}</th>)}
                  {["P", "A", "H", "L"].map((h) => <th key={h} scope="col" className="min-w-7 px-1 text-center">{h}</th>)}</tr></thead>
                <tbody>{staff.map((s) => {
                  const sm = q.data.summary[s.membershipId] ?? {};
                  return (
                    <tr key={s.membershipId}>
                      <th scope="row" className="sticky left-0 z-[1] bg-card p-2 text-left text-sm font-semibold">{s.name}<span className="block text-xs font-normal text-ink-2">{s.role}</span></th>
                      {days.map((d) => {
                        const v = map.get(`${s.membershipId}|${d}`);
                        const cls = `h-8 w-8 rounded-lg text-center text-xs font-semibold ${v ? CHIP[v] : "bg-paper text-muted"} ${d === today ? "outline outline-2 outline-accent" : ""}`;
                        return <td key={d} className="p-0">{manage && d <= today ? (
                          <select aria-label={`${s.name} ${d}`} value={v ?? ""} onChange={(e) => e.target.value && set.mutate({ membershipId: s.membershipId, date: d, status: e.target.value as AttStatus })} className={`${cls} appearance-none`}>
                            <option value="">-</option>{STATUSES.map((x) => <option key={x} value={x}>{CODE[x]} {LABEL[x]}</option>)}</select>
                        ) : <span title={v ? LABEL[v] : undefined} className={`grid place-items-center ${cls}`}>{v ? CODE[v] : ""}</span>}</td>;
                      })}
                      {[sm.present, sm.absent, sm.half, sm.leave].map((n, i) => <td key={i} className="text-center font-semibold tabular-nums">{n ?? 0}</td>)}
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
            <span className="text-[13px] text-muted">Today is outlined. Blank days are not marked yet. Changes to a past day are written to the audit log.</span>
          </section>
        </>
      )}
    </div>
  );
}
