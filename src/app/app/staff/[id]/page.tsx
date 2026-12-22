"use client";
import { useT, tk } from "@/lib/i18n";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type InviteResult } from "@/lib/api";
import { InviteSend } from "@/components/staff/InviteSend";
import { useCan, useIsOwner, useMe } from "@/hooks/useMe";
import { useLocked } from "@/hooks/useLocked";
import { ago, initials, teamApi } from "@/lib/team";
import { fmtDate, todayIST } from "@/lib/dates";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { Button, Crumb, ErrorNote, ErrorState, Field, Input, Loading, NoAccess, Select, StatusPill } from "@/components/ui";

const SEC = "flex flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]";
const H2 = "font-sans text-[17px] font-[650]";
const CAL: Record<string, string> = { present: "bg-[#d8f3e1] text-[#135c32]", absent: "bg-bad-soft text-bad-ink", half: "bg-[#fdf0c8] text-[#7a4b05]", leave: "bg-[#dde8fd] text-[#1d3f99]", weekoff: "bg-chip text-[#4a443b]" };
const WD = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
/** The comparison rows from the board, mapped to the real permission keys. */
const ROWS: { key: string; label: string; yes: string; no: string }[] = [
  { key: "jobs.view_all", label: tk("See all jobs on the board"), yes: tk("All jobs"), no: tk("Own jobs only") },
  { key: "jobs.edit", label: tk("Update work status and photos"), yes: tk("Yes"), no: tk("No") },
  { key: "stock.view", label: tk("View parts and ask for a part"), yes: tk("Yes"), no: tk("No") },
  { key: "jobs.prices", label: tk("See prices and amounts on jobs"), yes: tk("Yes"), no: tk("No") },
  { key: "customers.phone", label: tk("See customer phone"), yes: tk("Yes"), no: tk("No") },
  { key: "bills.create", label: tk("Create a bill or give a discount"), yes: tk("Yes"), no: tk("No") },
];

/** One person: profile, permissions against their role, jobs this month, pay (owner), attendance, sign-in and stop access. */
export default function StaffDetail({ params }: { params: Promise<{ id: string }> }) {
  const tr = useT();
  const { id } = use(params);
  const can = useCan(); const me = useMe(); const owner = useIsOwner(); const qc = useQueryClient();
  const noPay = useLocked("payroll");
  const q = useQuery({ queryKey: ["staff", id], queryFn: () => teamApi.staffDetail(id), enabled: can("staff.view") });
  const roles = useQuery({ queryKey: ["roles"], queryFn: api.roles, enabled: owner });
  const [askDx, setAskDx] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ title: string; type: "monthly" | "daily"; amount: string; join: string } | null>(null);
  const [wa, setWa] = useState<InviteResult | null>(null);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["staff"] }); };
  const patch = useMutation({ mutationFn: (b: Parameters<typeof teamApi.patchStaff>[1]) => teamApi.patchStaff(id, b), onSuccess: () => { setAskDx(false); setRole(null); setEdit(null); refresh(); } });
  const canReset = can("staff.reset_pin");
  const pin = useMutation({ mutationFn: () => (q.data?.staff.hasPin || !owner ? api.resetStaffPin(id) : api.inviteStaff(id)), onSuccess: (r) => { setWa(r); void qc.invalidateQueries({ queryKey: ["staff"] }); } });
  if (!can("staff.view")) return <NoAccess need={tr("View staff")} person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorState what={tr("this person")} error={q.error} onRetry={() => q.refetch()} />;
  const { staff: s, jobs, openJobs, attendance } = q.data;
  const first = s.name.split(" ")[0] ?? s.name;
  const roleRec = roles.data?.roles.find((r) => r.id === s.role.id);
  const isOwnerRow = s.role.key === "owner";
  const done = (jobs ?? []).filter((j) => j.status === "delivered").length;
  const inHand = (jobs ?? []).filter((j) => j.status !== "delivered" && j.status !== "cancelled").length;
  const [yy, mm] = q.data.month.split("-").map(Number) as [number, number];
  const monthName = new Date(Date.UTC(yy, mm - 1, 1)).toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" });
  const dim = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const start = new Date(Date.UTC(yy, mm - 1, 1)).getUTCDay();
  const attMap = new Map((attendance ?? []).map((a) => [Number(a.date.slice(8)), a.status]));
  const todayN = Number(todayIST().slice(8, 10));
  const presentN = [...attMap.values()].filter((v) => v === "present").length + [...attMap.values()].filter((v) => v === "half").length * 0.5;
  const working = [...attMap.values()].filter((v) => v !== "weekoff" && v !== "leave").length;
  const stat = !s.active ? { l: tr("Deactivated"), c: "bg-bad-soft text-bad-ink" } : s.hasPin || isOwnerRow ? { l: tr("Active"), c: "bg-[#d8f3e1] text-[#135c32]" } : { l: tr("Invited"), c: "bg-[#fdf0c8] text-[#7a4b05]" };
  const startEdit = () => setEdit({ title: s.title ?? "", type: s.salaryType ?? "monthly", amount: s.salaryPaise != null ? String(s.salaryPaise / 100) : "", join: s.joinedOn ?? "" });
  const saveEdit = () => { if (!edit) return; const p = edit.amount.trim() ? rupeesToPaise(edit.amount) : null; patch.mutate({ title: edit.title.trim() || null, ...(noPay ? {} : { salaryType: p != null ? edit.type : null, salaryPaise: p }), joinedOn: edit.join || null }); };
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/staff" label={tr("Back to staff")} />
      <header className="flex flex-wrap items-center gap-4">
        <span aria-hidden className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-night-line text-xl font-[650] text-night-text">{initials(s.name)}</span>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5"><h1 className="text-[28px] font-bold leading-tight tracking-[-0.025em]">{s.name}</h1>
            <span className="rounded-full bg-chip px-2.5 py-[3px] text-xs font-[650] text-[#4a443b]">{s.role.name}</span>
            <span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${stat.c}`}>{stat.l}</span></div>
          <span className="text-sm text-ink-2">{s.joinedOn ? tr("Joined {a} · ", { a: fmtDate(s.joinedOn) }) : ""}{me.data?.garage.name}{s.title ? ` · ${s.title}` : ""}</span>
          {owner && s.phone && <span className="font-mono text-sm">{s.phone}</span>}
        </div>
        {owner && !isOwnerRow && (role === null
          ? <Button variant="ghost" onClick={() => setRole(s.role.id)}>{tr("Change role")}</Button>
          : <div className="flex flex-wrap items-center gap-2"><Select aria-label={tr("Role")} value={role} onChange={(e) => setRole(e.target.value)} className="min-w-[160px]">{(roles.data?.roles ?? []).filter((r) => r.key !== "owner").map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
              <Button disabled={patch.isPending || role === s.role.id} onClick={() => patch.mutate({ roleId: role })}>{tr("Save role")}</Button><Button variant="ghost" onClick={() => setRole(null)}>{tr("Cancel")}</Button></div>)}
      </header>
      <ErrorNote error={patch.error ?? pin.error} />
      {!s.active && (
        <section role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-bad-soft p-4 text-sm text-bad-ink">
          <span>{tr("{a} can no longer sign in. Their jobs and history stay. Written to the audit log.", { a: first })}</span>
          {owner && <Button variant="ghost" onClick={() => patch.mutate({ active: true })}>{tr("Turn access back on")}</Button>}
        </section>
      )}
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <section aria-labelledby="perm-h" className={SEC}>
            <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="perm-h" className={H2}>{tr("Permissions compared with the {a} role", { a: s.role.name })}</h2><span className="rounded-full bg-chip px-2.5 py-[3px] text-xs font-[650] text-[#4a443b]">{tr("No personal changes")}</span></div>
            <span className="text-sm text-ink-2">{tr("{a} follows the {b} role exactly. To change what {c} can do, edit the role or move them to another role.", { a: first, b: s.role.name, c: first })}</span>
            {roleRec ? (
              <div role="table" aria-label={tr("Permissions")} className="overflow-hidden rounded-xl border border-line text-sm">
                <div role="row" className="grid grid-cols-[minmax(0,1.6fr)_1fr_1fr] gap-2 bg-sunken px-3 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2"><span role="columnheader">{tr("Permission")}</span><span role="columnheader">{tr("Role gives")}</span><span role="columnheader">{tr("{a} has", { a: first })}</span></div>
                {ROWS.map((r) => { const on = roleRec.permissions.includes(r.key); const v = on ? r.yes : r.no; const c = on ? "bg-[#d8f3e1] text-[#135c32]" : "bg-chip text-[#4a443b]";
                  return <div key={r.key} role="row" className="grid grid-cols-[minmax(0,1.6fr)_1fr_1fr] items-center gap-2 border-t border-line-soft px-3 py-2.5"><span role="cell" className="font-medium">{tr(r.label)}</span><span role="cell"><span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${c}`}>{tr(v)}</span></span><span role="cell"><span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${c}`}>{tr(v)}</span></span></div>; })}
              </div>
            ) : <span className="text-sm text-ink-2">{owner ? tr("Loading the role…") : tr("{a} is on the {b} role.", { a: first, b: s.role.name })}</span>}
            <span className="text-[13px] text-muted">{tr("Money fields (prices, bills, phones) stay off for roles without them. The server never sends them.")}{owner && roleRec && <> <Link href={`/app/settings/roles/${roleRec.id}`} className="font-semibold underline">{tr("Edit the role")}</Link> {tr("to change it for everyone.")}</>}</span>
          </section>
          {jobs && (
            <section aria-labelledby="job-h" className={SEC}>
              <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="job-h" className={H2}>{tr("Jobs this month")}</h2><span className="text-[13px] text-ink-2">{tr("1 to {a} {b} · {c} done, {d} in hand", { a: todayN, b: monthName, c: done, d: inHand })}</span></div>
              {jobs.length === 0 ? <span className="text-sm text-ink-2">{tr("No jobs given to {a} this month.", { a: first })}</span> : jobs.map((j) => (
                <div key={j.id} className="flex flex-wrap items-center gap-3 border-t border-line-soft pt-2.5 first-of-type:border-0 first-of-type:pt-0">
                  <Link href={`/app/jobs/${j.id}`} className="w-20 font-mono text-sm font-semibold underline">J-{j.number}</Link>
                  <span className="min-w-0 flex-1 truncate text-[15px]">{[j.vehicle?.make, j.vehicle?.model].filter(Boolean).join(" ")}{j.vehicle ? " · " : ""}{j.complaint}</span>
                  <StatusPill status={j.status} />
                </div>
              ))}
            </section>
          )}
          {owner && !isOwnerRow && (
            <section aria-labelledby="sal-h" className={SEC}>
              <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="sal-h" className={H2}>{tr("Salary and details")}</h2><span className="text-[13px] text-muted">{tr("Only Owner sees these figures")}</span></div>
              {edit ? (
                <div className="flex flex-col gap-3.5">
                  <Field label={tr("What they do")}><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
                  <div className="grid gap-3.5 md:grid-cols-3">
                    {!noPay && <Field label={tr("Pay type")}><Select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value as "monthly" | "daily" })}><option value="monthly">{tr("Monthly salary")}</option><option value="daily">{tr("Daily wage")}</option></Select></Field>}
                    {!noPay && <Field label={edit.type === "monthly" ? tr("Monthly salary (₹)") : tr("Daily wage (₹)")}><Input inputMode="numeric" value={edit.amount} onChange={(e) => setEdit({ ...edit, amount: e.target.value })} /></Field>}
                    <Field label={tr("Joining date")}><Input type="date" value={edit.join} onChange={(e) => setEdit({ ...edit, join: e.target.value })} /></Field>
                  </div>
                  <div className="flex gap-2.5"><Button disabled={patch.isPending} onClick={saveEdit}>{tr("Save")}</Button><Button variant="ghost" onClick={() => setEdit(null)}>{tr("Cancel")}</Button></div>
                </div>
              ) : (
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex flex-col"><span className="text-[13px] font-semibold text-ink-2">{s.salaryType === "daily" ? tr("Daily wage") : tr("Monthly salary")}</span><span className="font-heading text-[28px] font-bold tabular-nums">{s.salaryPaise != null ? formatPaise(s.salaryPaise) : tr("Not set")}</span>{s.title && <span className="text-[13px] text-muted">{s.title}</span>}</div>
                  <Button variant="ghost" onClick={startEdit}>{tr("Edit")}</Button>
                </div>
              )}
              <span className="text-[13px] text-muted">{tr("Changes to pay are written to the audit log.")}</span>
            </section>
          )}
        </div>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          {attendance && (
            <section aria-labelledby="att-h" className={SEC}>
              <div className="flex items-baseline justify-between"><h2 id="att-h" className={H2}>{tr("{a} attendance", { a: monthName })}</h2>{can("attendance.view") && <Link href="/app/attendance" className="text-sm font-semibold underline">{tr("Full register")}</Link>}</div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted">{Array.from({ length: 7 }, (_, i) => <span key={i}>{WD[(start + i) % 7]}</span>)}</div>
              <div className="grid grid-cols-7 gap-1">{Array.from({ length: dim }, (_, i) => { const d = i + 1; const st = attMap.get(d); return <span key={d} aria-label={`${d} ${monthName}: ${st ?? tr("not marked")}`} className={`grid h-9 place-items-center rounded-lg text-[13px] font-semibold ${st ? CAL[st] : "bg-paper text-muted"} ${d === todayN ? "border-2 border-accent" : "border border-line-soft"}`}>{d}</span>; })}</div>
              <span className="text-[13px] text-muted">{tr("Green present · blue leave · yellow half day · grey weekly off. Present {a} of {b} working days so far.", { a: presentN, b: working })}</span>
            </section>
          )}
          <section aria-labelledby="login-h" className={SEC}>
            <h2 id="login-h" className={H2}>{tr("Login")}</h2>
            <div className="flex flex-col gap-1 text-sm"><div className="flex justify-between gap-3"><span className="text-ink-2">{tr("Sign-in")}</span><span className="font-semibold">{isOwnerRow ? tr("Email or Google") : tr("PIN on phone")}</span></div>
              {!isOwnerRow && <div className="flex justify-between gap-3"><span className="text-ink-2">{tr("PIN")}</span><span className={`font-semibold ${s.hasPin ? "text-ok" : "text-[#7a4b05]"}`}>{s.hasPin ? "Set" : tr("Not set yet")}</span></div>}
              <div className="flex justify-between gap-3"><span className="text-ink-2">{tr("Last seen")}</span><span className="font-semibold">{ago(s.lastActiveAt, undefined, tr)}</span></div></div>
            {(owner || canReset) && !isOwnerRow && s.active && s.userId !== me.data?.user.id && (wa ? <InviteSend name={s.name} phone={s.phone} invite={wa} onClose={() => setWa(null)} /> : <Button variant="ghost" disabled={pin.isPending} onClick={() => pin.mutate()}>{s.hasPin ? tr("Reset PIN") : tr("Send invite")}</Button>)}
            {!owner && <span className="text-[13px] text-muted">{canReset ? tr("You can reset a forgotten PIN. Other changes are for the owner.") : tr("View only. Manager can see staff but not change them.")}</span>}
          </section>
          {owner && !isOwnerRow && s.active && (
            <section aria-labelledby="dx-h" className={SEC}>
              <h2 id="dx-h" className={H2}>{tr("Stop access")}</h2>
              <span className="text-sm text-ink-2">{tr("Deactivate when someone leaves. They cannot sign in, but old jobs, attendance and pay records stay.")}</span>
              {askDx && (
                <div role="alertdialog" className="flex flex-col gap-2.5 rounded-xl bg-bad-soft p-3.5 text-sm text-bad-ink">
                  <span>{tr("Deactivate")} {s.name}?{openJobs && openJobs.length > 0 ? ` ${tr("{a} has {b} job{c} in hand ({d}). Give them to someone first.", { a: first, b: openJobs.length, c: openJobs.length > 1 ? "s" : "", d: openJobs.map((j) => `J-${j.number}`).join(", ") })}` : ""}</span>
                  <div className="flex gap-2.5"><Button variant="danger" disabled={patch.isPending} onClick={() => patch.mutate({ active: false })}>{tr("Yes, deactivate")}</Button><Button variant="ghost" onClick={() => setAskDx(false)}>{tr("Keep active")}</Button></div>
                </div>
              )}
              {!askDx && <Button variant="danger" onClick={() => setAskDx(true)}>{tr("Deactivate {a}", { a: first })}</Button>}
            </section>
          )}
          <span className="text-[13px] text-muted">{tr("Every change on this page goes to the")} {can("audit.view") ? <Link href="/app/audit" className="font-semibold underline">{tr("audit log")}</Link> : tr("audit log")}{tr(". Owner can edit. Manager can view, without salary. Mechanic and Accountant have no access.")}</span>
        </aside>
      </div>
    </div>
  );
}
