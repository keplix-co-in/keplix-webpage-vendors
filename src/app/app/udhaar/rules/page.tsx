"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type UdhaarRule, type UdhaarSettings } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, FIELD_INPUT, FIELD_LABEL, FOOT_NOTE, FormSection, HINT, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, btnClass } from "@/components/work";
import { Toggle } from "@/components/work/Toggle";
import { formatPaise, rupeesToPaise } from "@/lib/money";

const DEF_RULES: UdhaarRule[] = [
  { day: 7, label: "Soft nudge", auto: true, text: "Namaste {name} ji, {amount} is pending at {garage}. Pay by UPI when you can." },
  { day: 15, label: "Firm reminder", auto: true, text: "{name} ji, your udhaar of {amount} is 15 days old. Please clear it this week." },
  { day: 30, label: "Last reminder + call Owner", auto: true, text: "Udhaar of {amount} is over 30 days. New jobs need advance until it is cleared." },
];
const ROLES: [string, string, string][] = [["Owner", "Can give udhaar", "Any amount, can override the limit"], ["Manager", "Can give udhaar", "Up to the customer limit, over it needs the Owner"], ["Accountant", "Can give udhaar", "Can record payments against udhaar, cannot create it"], ["Mechanic", "Can give udhaar", "Never. Mechanics do not see prices."]];
const GRID = "grid-cols-[minmax(0,1.3fr)_minmax(0,.8fr)_minmax(0,.9fr)_minmax(0,.7fr)_minmax(0,.8fr)]";

export default function UdhaarRules() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("udhaar.view"); const owner = can("roles.manage");
  const q = useQuery({ queryKey: ["udhaar", "page"], queryFn: () => api.udhaarPage(), enabled: allowed });
  const [draft, setDraft] = useState<Partial<UdhaarSettings>>({}); const [lim, setLim] = useState<Record<string, string>>({}); const [saved, setSaved] = useState(false); const [find, setFind] = useState("");
  const s = { ...(q.data?.settings ?? { defaultLimitPaise: 500000, fleetLimitPaise: 2500000, schedule: { first: true, repeat: true, stop: true, window: true } }), ...draft } as UdhaarSettings;
  const rules = s.rules ?? DEF_RULES;
  const save = useMutation({
    mutationFn: async () => { await api.udhaarSettings({ defaultLimitPaise: s.defaultLimitPaise, stopNewJobs: s.stopNewJobs ?? true, ownerOverride: s.ownerOverride ?? true, askAdvance: s.askAdvance ?? true, rules }); for (const [id, v] of Object.entries(lim)) { const p = rupeesToPaise(v); if (p !== null && p >= 0) await api.udhaarLimit(id, p); } },
    onSuccess: () => { setSaved(true); setDraft({}); setLim({}); void qc.invalidateQueries({ queryKey: ["udhaar"] }); },
  });
  const cust = useQuery({ queryKey: ["customers", find], queryFn: () => api.customers(find), enabled: allowed && find.length >= 2 });
  if (!allowed) return <Page><NoAccess need="Udhaar rules" role={me?.role.name} person={me?.user.name} /></Page>;
  const rows = q.data?.customers ?? []; const over = rows.filter((r) => r.balancePaise > r.limitPaise);
  const set = (p: Partial<UdhaarSettings>) => { setSaved(false); setDraft({ ...draft, ...p }); };
  const setRule = (i: number, p: Partial<UdhaarRule>) => set({ rules: rules.map((r, k) => (k === i ? { ...r, ...p } : r)) });
  const ro = !owner;
  return (
    <Page>
      <TitleBlock title="Udhaar rules" subtitle="Set how much credit each customer can take, when we remind them, and who can give udhaar.">
        <ALink href="/app/udhaar">Open udhaar list</ALink>
        {owner && <button type="button" className={btnClass("primary")} disabled={save.isPending} onClick={() => save.mutate()}>Save rules</button>}
      </TitleBlock>
      {ro && <p role="status" className="m-0 rounded-xl bg-[#fdf0c8] px-4 py-3 text-[#7a4b05]">Only the Owner can change these rules. You can see them but not edit.</p>}
      {saved && <p role="status" className="m-0 text-sm font-semibold text-ok">Rules saved.</p>}
      {q.isLoading && <Loading />}<ErrorNote error={q.error ?? save.error} />
      <div className={TILE_GRID}>
        <Tile label="Udhaar outstanding" value={formatPaise(q.data?.totalPaise ?? 0)} note={`${rows.length} customers owe money`} color="#b42318" />
        <Tile label="Over their limit" value={String(over.length)} note={over[0] ? `${over[0].customer.name}, ${formatPaise(over[0].balancePaise)} against ${formatPaise(over[0].limitPaise)}` : "Nobody"} color="#7a4b05" />
        <Tile label="Default limit" value={formatPaise(s.defaultLimitPaise)} note="For anyone without their own limit" />
      </div>
      <FormSection title="Default credit limit" hint="Applies to every customer until you give them their own.">
        <div className="flex max-w-sm flex-col gap-1.5"><label htmlFor="ur-def" className={FIELD_LABEL}>Default limit (₹)</label><input id="ur-def" inputMode="numeric" readOnly={ro} value={String(s.defaultLimitPaise / 100)} onChange={(e) => { const p = rupeesToPaise(e.target.value); if (p !== null) set({ defaultLimitPaise: p }); }} className={FIELD_INPUT} /><span className={HINT}>Most walk-in customers should stay low. Fleets and regulars can get more below.</span></div>
        {([["stopNewJobs", "Stop new jobs when a customer is over their limit", "The job card shows a red warning and only the Owner can override, with a reason."], ["ownerOverride", "Owner can override with a written reason", "The reason is saved in the audit log."], ["askAdvance", "Ask for an advance instead of udhaar above the limit", "The new job screen suggests an advance amount."]] as const).map(([k, t, d]) => (
          <div key={k} className="flex items-center justify-between gap-4"><div className="flex flex-col"><b className="text-[15px]">{t}</b><span className={HINT}>{d}</span></div><Toggle on={s[k] ?? true} onChange={(v) => set({ [k]: v })} label={t} disabled={ro} /></div>))}
      </FormSection>
      <FormSection title="Reminder schedule" hint="Counted from the bill date. Messages go on WhatsApp from your own number.">
        {rules.map((r, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-xl border border-line p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-baseline gap-3"><b className="text-[15px]">Day {r.day}</b><span className="text-sm text-ink-2">{r.label}</span></div><label className="flex items-center gap-2 text-sm font-semibold">Send automatically<Toggle on={r.auto} onChange={(v) => setRule(i, { auto: v })} label={`Send day ${r.day} automatically`} disabled={ro} /></label></div>
            <textarea aria-label={`Message for day ${r.day}`} readOnly={ro} value={r.text} onChange={(e) => setRule(i, { text: e.target.value })} rows={2} className="w-full rounded-[10px] border border-line-strong bg-white px-3 py-2.5 text-[15px]" />
          </div>))}
        <span className={HINT}>Automatic reminders need the Starter plan or higher. Edit the words in <Link href="/app/messages" className="font-semibold">Messages</Link>.</span>
      </FormSection>
      <FormSection title="Who can give udhaar" hint="Permissions follow your roles. Change a role fully on the Roles page.">
        {ROLES.map(([role, can2, note]) => <div key={role} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0ece4] pt-3 first:border-t-0 first:pt-0"><div className="flex flex-col"><b>{role}</b></div><span className="text-sm font-semibold">{can2}</span><span className="max-w-[360px] text-sm text-ink-2">{note}</span></div>)}
        {owner && <Link href="/app/settings/roles" className="font-semibold">Change these rules</Link>}
      </FormSection>
      <TableShell label="Limit for each customer" minW={720}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3"><div><h2 className="m-0 font-sans text-[17px] font-[650]">Limit for each customer</h2><span className={HINT}>Only customers with udhaar or a custom limit are listed.</span></div>
          <div className="flex flex-col gap-1"><label htmlFor="ur-find" className="sr-only">Find another customer</label><input id="ur-find" placeholder="Find another customer" value={find} onChange={(e) => setFind(e.target.value)} className="h-10 rounded-[10px] border border-line-strong px-3 text-sm" />
            {(cust.data ?? []).slice(0, 4).map((c) => <button key={c.id} type="button" className="text-left text-sm font-semibold" onClick={() => { setLim({ ...lim, [c.id]: String(s.defaultLimitPaise / 100) }); setFind(""); }}>{c.name}</button>)}</div></div>
        <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Customer</span><span role="columnheader" className="text-right">Owed</span><span role="columnheader">Limit (₹)</span><span role="columnheader">Oldest</span><span role="columnheader">Status</span></div>
        {rows.map((r) => <div role="row" key={r.customer.id} className={`${TABLE_ROW} ${GRID}`}><span role="cell" className="font-semibold">{r.customer.name}{r.billCount >= 3 ? "" : ""}</span><span role="cell" className="text-right tabular-nums">{formatPaise(r.balancePaise)}</span>
          <span role="cell"><input aria-label={`Limit for ${r.customer.name}`} readOnly={ro} inputMode="numeric" value={lim[r.customer.id] ?? String(r.limitPaise / 100)} onChange={(e) => { setSaved(false); setLim({ ...lim, [r.customer.id]: e.target.value }); }} className="h-9 w-28 rounded-[10px] border border-line-strong px-2 text-sm" /></span>
          <span role="cell">{r.ageDays} days</span><span role="cell"><Chip tone={r.balancePaise > r.limitPaise ? "bad" : "done"}>{r.balancePaise > r.limitPaise ? "Over limit" : "Within limit"}</Chip></span></div>)}
        {Object.keys(lim).filter((id) => !rows.some((r) => r.customer.id === id)).map((id) => <div role="row" key={id} className={`${TABLE_ROW} ${GRID}`}><span role="cell" className="font-semibold">{(cust.data ?? []).find((c) => c.id === id)?.name ?? "Customer"}</span><span role="cell" className="text-right tabular-nums">₹0</span><span role="cell"><input aria-label="Limit" inputMode="numeric" value={lim[id]} onChange={(e) => setLim({ ...lim, [id]: e.target.value })} className="h-9 w-28 rounded-[10px] border border-line-strong px-2 text-sm" /></span><span role="cell">No udhaar</span><span role="cell"><Chip tone="estimate">Default limit</Chip></span></div>)}
      </TableShell>
      <p className={FOOT_NOTE}>Limits and rules are saved in the audit log. Only the Owner can change them.</p>
    </Page>
  );
}
