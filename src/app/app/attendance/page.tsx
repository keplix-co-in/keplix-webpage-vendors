"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type AttStatus } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { daysInMonth, monthIST, shiftMonth, todayIST } from "@/lib/dates";
import { Button, ErrorNote, Loading, PageHeader, Select } from "@/components/ui";

const CODE: Record<AttStatus, string> = { present: "P", absent: "A", half: "H", leave: "L", weekoff: "W" };
const LABEL: Record<AttStatus, string> = { present: "Present", absent: "Absent", half: "Half day", leave: "Leave", weekoff: "Week off" };
const TONE: Record<AttStatus, string> = { present: "text-ok", absent: "text-bad", half: "text-amber-700", leave: "text-accent-dark", weekoff: "text-muted" };
const STATUSES = Object.keys(CODE) as AttStatus[];

export default function Attendance() {
  const can = useCan(); const qc = useQueryClient();
  const [month, setMonth] = useState(monthIST());
  const q = useQuery({ queryKey: ["attendance", month], queryFn: () => api.attendance(month) });
  const set = useMutation({ mutationFn: api.setAttendance, onSuccess: () => qc.invalidateQueries({ queryKey: ["attendance"] }) });
  const manage = can("attendance.manage");
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  const map = new Map(q.data?.entries.map((e) => [`${e.membershipId}|${e.date}`, e.status]));
  const today = todayIST();
  return (
    <>
      <PageHeader title="Attendance">
        <Button variant="ghost" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>‹</Button>
        <span className="inline-flex items-center font-mono text-sm">{month}</span>
        <Button variant="ghost" aria-label="Next month" disabled={month >= monthIST()} onClick={() => setMonth(shiftMonth(month, 1))}>›</Button>
      </PageHeader>
      {q.isLoading && <Loading />}<ErrorNote error={q.error ?? set.error} />
      {q.data && q.data.staff.length === 0 && <p className="text-sm text-muted">No staff to show.</p>}
      {q.data && q.data.staff.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="min-w-full text-xs">
            <caption className="sr-only">Attendance register for {month}</caption>
            <thead><tr><th scope="col" className="sticky left-0 bg-card p-2 text-left">Staff</th>{days.map((d) => <th key={d} scope="col" className="p-1 font-mono">{d.slice(8)}</th>)}<th scope="col" className="p-2">P / H / A / L</th></tr></thead>
            <tbody>
              {q.data.staff.map((s) => {
                const sum = q.data.summary[s.membershipId] ?? {};
                return (
                  <tr key={s.membershipId} className="border-t border-line">
                    <th scope="row" className="sticky left-0 bg-card p-2 text-left font-medium">{s.name}<div className="text-[10px] font-normal text-muted">{s.role}</div></th>
                    {days.map((d) => {
                      const st = map.get(`${s.membershipId}|${d}`);
                      return (
                        <td key={d} className="p-0.5 text-center">
                          {manage && d <= today ? (
                            <Select aria-label={`${s.name} ${d}`} value={st ?? ""} onChange={(e) => e.target.value && set.mutate({ membershipId: s.membershipId, date: d, status: e.target.value as AttStatus })} className={`!min-h-8 !w-12 !px-1 text-xs ${st ? TONE[st] : ""}`}>
                              <option value="">·</option>{STATUSES.map((x) => <option key={x} value={x}>{CODE[x]} {LABEL[x]}</option>)}
                            </Select>
                          ) : <span title={st ? LABEL[st] : undefined} className={`font-bold ${st ? TONE[st] : "text-muted"}`}>{st ? CODE[st] : "·"}</span>}
                        </td>
                      );
                    })}
                    <td className="whitespace-nowrap p-2 text-center font-mono">{sum.present ?? 0} / {sum.half ?? 0} / {sum.absent ?? 0} / {sum.leave ?? 0}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
