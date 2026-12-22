"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { type AttStatus } from "@/lib/api";
import { teamApi } from "@/lib/team";
import { useCan, useMe } from "@/hooks/useMe";
import { useLocked } from "@/hooks/useLocked";
import { daysInMonth, monthIST, shiftMonth, todayIST } from "@/lib/dates";
import { Button, Crumb, EmptyState, ErrorNote, ErrorState, Field, Input, Loading, NoAccess, PageHeader, Select, StatTile, TileGrid, ViewOnly } from "@/components/ui";

const CODE: Record<AttStatus, string> = { present: "P", absent: "A", half: "H", leave: "L", weekoff: "WO" };
const LABEL: Record<AttStatus, string> = { present: tk("Present"), absent: tk("Absent"), half: tk("Half day"), leave: tk("Leave"), weekoff: tk("Weekly off") };
const CHIP: Record<AttStatus, string> = { present: "bg-[#d8f3e1] text-[#135c32]", absent: "bg-bad-soft text-bad-ink", half: "bg-[#fdf0c8] text-[#7a4b05]", leave: "bg-[#dde8fd] text-[#1d3f99]", weekoff: "bg-chip text-[#4a443b]" };
const STATUSES = Object.keys(CODE) as AttStatus[];
const MONTH = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

export default function Attendance() {
  const tr = useT();
  const [ot, setOt] = useState({ who: "", date: "", hours: "" });
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const locked = useLocked("attendance");
  const [month, setMonth] = useState(monthIST());
  const q = useQuery({ queryKey: ["attendance", month], queryFn: () => teamApi.attendance(month), enabled: can("attendance.view") });
  const set = useMutation({ mutationFn: teamApi.setAttendance, onSuccess: () => qc.invalidateQueries({ queryKey: ["attendance"] }) });
  const markAll = useMutation({
    mutationFn: async () => { for (const m of unmarked) await teamApi.setAttendance({ membershipId: m, date: today, status: "present" }); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["attendance"] }),
  });
  const today = todayIST();
  const staff = q.data?.staff ?? [];
  const map = new Map(q.data?.entries.map((e) => [`${e.membershipId}|${e.date}`, e.status]));
  const unmarked = month === monthIST() ? staff.filter((s) => !map.has(`${s.membershipId}|${today}`)).map((s) => s.membershipId) : [];
  if (!can("attendance.view")) return <NoAccess need={tr("View attendance")} phone={tr("Attendance is for the owner, manager and accountant. Ask the owner if you need it. Roles are set in Staff and roles.")} person={me.data?.user.name} role={me.data?.role.name} />;
  const manage = can("attendance.manage") && !locked;
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  const todayCount = (s: AttStatus[]) => staff.filter((m) => s.includes(map.get(`${m.membershipId}|${today}`) as AttStatus)).length;
  const dow = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }).slice(0, 2);
  const isThisMonth = month === monthIST();
  function csv() {
    const rows = [["Staff", "Role", ...days.map((d) => d.slice(8)), "P", "A", "H", "L", "OT h"], ...staff.map((s) => { const sm = q.data!.summary[s.membershipId] ?? {}; return [s.name, s.role, ...days.map((d) => { const v = map.get(`${s.membershipId}|${d}`); return v ? CODE[v] : ""; }), sm.present ?? 0, sm.absent ?? 0, sm.half ?? 0, sm.leave ?? 0, ((q.data!.overtime[s.membershipId] ?? 0) / 60)]; })];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n")], { type: "text/csv" })); a.download = `attendance-${month}.csv`; a.click(); URL.revokeObjectURL(a.href);
  }
  const mon = MONTH(month).split(" ")[0];
  const upto = isThisMonth ? Number(today.slice(8)) : days.length;
  const sundays = days.slice(0, upto).filter((d) => dow(d) === "Su").length;
  const workDays = upto - sundays;
  const sundayDates = days.slice(0, upto).filter((d) => dow(d) === "Su").map((d) => Number(d.slice(8)));
  const sundayList = sundayDates.length > 1 ? `${sundayDates.slice(0, -1).join(", ")} ${tr("and")} ${sundayDates[sundayDates.length - 1]}` : sundayDates.join("");
  const otTotal = Object.values(q.data?.overtime ?? {}).reduce((a, b) => a + b, 0);
  const otNote = staff.filter((m) => (q.data?.overtime[m.membershipId] ?? 0) > 0).map((m) => `${m.name.split(" ")[0]} ${Math.round(((q.data?.overtime[m.membershipId] ?? 0) / 60) * 10) / 10} h`).join(", ") || tr("None this month");
  const fmtH = (mins: number) => `${Math.round((mins / 60) * 10) / 10} h`;
  const firstName = (id: string) => staff.find((m) => m.membershipId === id)?.name.split(" ")[0] ?? "";
  const markLabel = unmarked.length === 1 ? tr("Mark {a} present", { a: firstName(unmarked[0]!) }) : tr("Mark {a} people present", { a: unmarked.length });
  const otWho = ot.who || staff[0]?.membershipId || "";
  const otDate = ot.date || today;
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/staff" label={tr("Back to team and attendance")} />
      <PageHeader title={tr("Attendance register, {a}", { a: mon })} subtitle={tr("Who came to work, day by day. Tap Mark present for today. Sunday is the weekly off.")}>
        {!manage && <ViewOnly />}
        <div className="flex items-center gap-1.5" role="group" aria-label={tr("Month")}>
          <button type="button" aria-label={tr("Previous month")} onClick={() => setMonth(shiftMonth(month, -1))} className="h-11 w-11 rounded-xl border border-line-strong bg-card text-lg">‹</button>
          <button type="button" aria-label={tr("Next month")} disabled={month >= monthIST()} onClick={() => setMonth(shiftMonth(month, 1))} className="h-11 w-11 rounded-xl border border-line-strong bg-card text-lg disabled:opacity-50">›</button>
        </div>
        <Button variant="ghost" onClick={csv} disabled={!q.data || staff.length === 0}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>{tr("Export register")}</Button>
        {manage && isThisMonth && unmarked.length > 0 && <Button onClick={() => markAll.mutate()} disabled={markAll.isPending}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12l5 5 9-10" /></svg>{markLabel}</Button>}
      </PageHeader>
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="attendance" error={q.error} onRetry={() => q.refetch()} />}
      <ErrorNote error={set.error ?? markAll.error} />
      {q.data && staff.length === 0 && <EmptyState title={tr("No staff to show")} body={tr("Add staff first, then mark who comes to work.")} />}
      {q.data && staff.length > 0 && (
        <>
          <TileGrid>
            {isThisMonth && <StatTile label={tr("Present today")} value={tr("{a} of {b}", { a: todayCount(["present", "half"]), b: staff.length })} note={unmarked.length === 0 ? tr("Everyone is marked") : unmarked.length === 1 ? tr("{a} not marked yet", { a: firstName(unmarked[0]!) }) : tr("{a} not marked yet", { a: unmarked.length })} tone={unmarked.length ? undefined : "in"} />}
            {isThisMonth && <StatTile label={tr("Absent or on leave today")} value={todayCount(["absent", "leave"])} note={todayCount(["absent", "leave"]) ? tr("See the register below") : tr("Nobody off today")} />}
            <StatTile label={tr("Overtime this month")} value={fmtH(otTotal)} note={otNote} />
            <StatTile label={tr("Working days so far")} value={workDays} note={tr("1 to {a} {b}, Sunday{c} {d} off", { a: upto, b: mon, c: sundays === 1 ? "" : "s", d: sundayList })} />
          </TileGrid>
          <section aria-labelledby="rg-h" className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="rg-h" className="font-sans text-[17px] font-[650]">{tr("Monthly register")}</h2>
              <span className="flex flex-wrap gap-2 text-xs font-semibold">{STATUSES.map((s) => <span key={s} className={`rounded-full px-2.5 py-[3px] ${CHIP[s]}`}>{CODE[s]} {tr(LABEL[s]).toLowerCase()}</span>)}</span></div>
            <div className="overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-0.5 text-xs">
                <caption className="sr-only">{tr("Attendance register for {a}", { a: MONTH(month) })}</caption>
                <thead><tr><th scope="col" className="sticky left-0 z-[1] min-w-32 bg-card p-2 text-left text-sm">{tr("Staff")}</th>
                  {days.map((d) => <th key={d} scope="col" className={`min-w-8 px-0.5 py-1 text-center font-semibold ${d === today ? "text-accent" : dow(d) === "Su" ? "text-muted" : "text-ink-2"}`}><span className="block text-[11px] font-medium">{dow(d)}</span>{Number(d.slice(8))}</th>)}
                  {["P", "A", "H", "L", "OT h"].map((h) => <th key={h} scope="col" className="min-w-7 px-1 text-center">{h}</th>)}</tr></thead>
                <tbody>{staff.map((s) => {
                  const sm = q.data.summary[s.membershipId] ?? {};
                  const pres = (sm.present ?? 0) + (sm.half ?? 0) * 0.5;
                  return (
                    <tr key={s.membershipId}>
                      <th scope="row" className="sticky left-0 z-[1] bg-card p-2 text-left text-sm font-semibold">{s.name}<span className="block text-xs font-normal text-ink-2">{s.title ?? s.role}</span></th>
                      {days.map((d) => {
                        const v = map.get(`${s.membershipId}|${d}`);
                        const cls = `h-8 w-8 rounded-lg text-center text-xs font-semibold ${v ? CHIP[v] : "bg-paper text-muted"} ${d === today ? tr("outline outline-2 outline-accent") : ""}`;
                        return <td key={d} className="p-0">{manage && d <= today ? (
                          <select aria-label={`${s.name} ${d}`} value={v ?? ""} onChange={(e) => e.target.value && set.mutate({ membershipId: s.membershipId, date: d, status: e.target.value as AttStatus })} className={`${cls} appearance-none`}>
                            <option value="">-</option>{STATUSES.map((x) => <option key={x} value={x}>{CODE[x]} {tr(LABEL[x])}</option>)}</select>
                        ) : <span title={v ? tr(LABEL[v]) : undefined} className={`grid place-items-center ${cls}`}>{v ? CODE[v] : ""}</span>}</td>;
                      })}
                      {[pres, sm.absent, sm.half, sm.leave, Math.round(((q.data.overtime[s.membershipId] ?? 0) / 60) * 10) / 10].map((n, i) => <td key={i} className="text-center font-semibold tabular-nums">{n ?? 0}</td>)}
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
            <span className="text-[13px] text-muted">{tr("Today is outlined. Dashes are days not yet reached, or days someone is not scheduled. Overtime is hours after closing time, counted by the manager.")}</span>
          </section>
          {manage && (
            <section aria-labelledby="ot-h" className="flex flex-wrap items-end gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
              <h2 id="ot-h" className="w-full font-sans text-[17px] font-[650]">{tr("Add overtime")}</h2>
              <Field label={tr("Person")}><Select value={otWho} onChange={(e) => setOt({ ...ot, who: e.target.value })}>{staff.map((m) => <option key={m.membershipId} value={m.membershipId}>{m.name}</option>)}</Select></Field>
              <Field label={tr("Day")}><Input type="date" value={otDate} max={today} onChange={(e) => setOt({ ...ot, date: e.target.value })} /></Field>
              <Field label={tr("Hours after closing")}><Input inputMode="decimal" value={ot.hours} onChange={(e) => setOt({ ...ot, hours: e.target.value })} placeholder="1.5" /></Field>
              <Button disabled={set.isPending || !map.get(`${otWho}|${otDate}`) || !(Number(ot.hours) >= 0) || ot.hours === ""} onClick={() => { const st = map.get(`${otWho}|${otDate}`); if (st) set.mutate({ membershipId: otWho, date: otDate, status: st, overtimeMins: Math.round(Number(ot.hours) * 60) }, { onSuccess: () => setOt({ who: "", date: "", hours: "" }) }); }}>{tr("Save overtime")}</Button>
              <span className="w-full text-[13px] text-muted">{tr("Mark the day first, then add the hours. Overtime is counted after 7 pm.")}</span>
            </section>
          )}
          <p className="text-sm leading-relaxed text-ink-2">{tr("Owner and Manager can mark and change attendance. Accountant can view it for payroll and cannot edit. Changes to a past day are written to the")} {can("audit.view") ? <Link href="/app/audit" className="font-semibold underline">{tr("audit log")}</Link> : tr("audit log")}.</p>
        </>
      )}
    </div>
  );
}
