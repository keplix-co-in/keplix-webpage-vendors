"use client";
import { Button, Field, Input, LinkButton, Select } from "@/components/ui";
import { FOOT, H2, Row, SEC, SUB, SettingsPage, useSection } from "@/components/settingsKit";

interface V { prefix: string; showJobNo: boolean; statuses: string[]; bays: { name: string; type: string; usual: string }[]; checklist: string[]; approveBeforeWork: boolean; remind: string; lateAfter: string; defaultPromise: string }
const LOCKED = ["Received", "Delivered"];

/** Job settings: prefix, status names, bays, check-in checklist, approval and reminder rules. Owner edits; Manager views. */
export default function JobSettings() {
  const s = useSection<V>("jobs"); const { v, set, canEdit } = s;
  const edit = <T,>(arr: T[], i: number, x: T) => arr.map((y, j) => (j === i ? x : y));
  return (
    <SettingsPage s={s} title="Job settings" subtitle="Job numbers, statuses, bays and what happens at check-in." need="View job settings" foot="Owner edits everything here. Manager can view but not edit. Mechanic and Accountant do not see this page.">
      <section className={SEC}><h2 className={H2}>Job numbers</h2><p className={SUB}>Every job card gets the next number. Mechanics see it on their phone.</p>
        <Field label="Prefix"><Input value={v.prefix} maxLength={6} disabled={!canEdit} onChange={(e) => set("prefix", e.target.value)} /></Field>
        <Row title="Show job number on the customer WhatsApp link" on={v.showJobNo} disabled={!canEdit} onChange={(x) => set("showJobNo", x)} /></section>
      {/* Health-check templates left the side menu (canvas AppSidebar); they open from here. */}
      <section className={SEC}><h2 className={H2}>Health checks</h2><p className={SUB}>The checklist mechanics fill in at check-in.</p>
        <LinkButton href="/app/settings/health-checks" variant="ghost" size="sm" className="w-fit">Health check templates</LinkButton></section>
      <section className={SEC}><h2 className={H2}>Job statuses</h2><p className={SUB}>The steps a car goes through on your board.</p>
        {v.statuses.map((n, i) => <div key={i} className="flex items-center gap-2"><span className="w-6 text-sm text-muted">{i + 1}</span><Input value={n} disabled={!canEdit} onChange={(e) => set("statuses", edit(v.statuses, i, e.target.value))} />{canEdit && !LOCKED.includes(n) && <Button variant="ghost" size="sm" onClick={() => set("statuses", v.statuses.filter((_, j) => j !== i))}>Remove</Button>}</div>)}
        {canEdit && v.statuses.length < 12 && <Button variant="ghost" size="sm" className="w-fit" onClick={() => set("statuses", [...v.statuses, "New status"])}>Add a status</Button>}
        <span className={FOOT}>Rename a status or change its order. &quot;Received&quot; and &quot;Delivered&quot; cannot be removed because bills depend on them. The jobs board keeps its built-in stages until the names are wired in.</span></section>
      <section className={SEC}><h2 className={H2}>Bays</h2><p className={SUB}>Lifts and work areas. Used on the workload view and when assigning.</p>
        {v.bays.map((b, i) => <div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2"><Input aria-label="Bay" value={b.name} disabled={!canEdit} onChange={(e) => set("bays", edit(v.bays, i, { ...b, name: e.target.value }))} /><Input aria-label="Type" value={b.type} disabled={!canEdit} onChange={(e) => set("bays", edit(v.bays, i, { ...b, type: e.target.value }))} /><Input aria-label="Usual mechanic" value={b.usual} disabled={!canEdit} onChange={(e) => set("bays", edit(v.bays, i, { ...b, usual: e.target.value }))} />{canEdit && <Button variant="ghost" size="sm" onClick={() => set("bays", v.bays.filter((_, j) => j !== i))}>Remove</Button>}</div>)}
        {v.bays.length === 0 && <span className="text-sm text-ink-2">No bays yet.</span>}
        {canEdit && v.bays.length < 20 && <Button variant="ghost" size="sm" className="w-fit" onClick={() => set("bays", [...v.bays, { name: `Bay ${v.bays.length + 1}`, type: "Lift", usual: "Anyone" }])}>Add a bay</Button>}</section>
      <section className={SEC}><h2 className={H2}>Default check-in checklist</h2><p className={SUB}>Ticked when a car comes in. Photos are taken along with this.</p>
        {v.checklist.map((c, i) => <div key={i} className="flex gap-2"><Input value={c} disabled={!canEdit} onChange={(e) => set("checklist", edit(v.checklist, i, e.target.value))} />{canEdit && <Button variant="ghost" size="sm" onClick={() => set("checklist", v.checklist.filter((_, j) => j !== i))}>Remove</Button>}</div>)}
        {canEdit && v.checklist.length < 20 && <Button variant="ghost" size="sm" className="w-fit" onClick={() => set("checklist", [...v.checklist, "New item"])}>Add an item</Button>}</section>
      <section className={SEC}><h2 className={H2}>Estimate and reminders</h2><p className={SUB}>What must happen before work starts.</p>
        <Row title="Customer must approve the estimate before work starts" note={'A mechanic cannot move a job to "In work" until the customer approves on the WhatsApp link, or the owner or manager marks it approved after a call.'} on={v.approveBeforeWork} disabled={!canEdit} onChange={(x) => set("approveBeforeWork", x)} />
        <div className="grid gap-3.5 md:grid-cols-3">
          <Field label="Remind about promised time" hint="Goes to the assigned mechanic and the manager."><Select value={v.remind} disabled={!canEdit} onChange={(e) => set("remind", e.target.value)}><option value="before30">30 minutes before</option><option value="before60">1 hour before</option><option value="at">At promised time</option><option value="off">Off</option></Select></Field>
          <Field label="Mark job late after"><Select value={v.lateAfter} disabled={!canEdit} onChange={(e) => set("lateAfter", e.target.value)}><option value="promised">Promised time</option><option value="hour">1 hour late</option><option value="nextday">Next day</option></Select></Field>
          <Field label="Default promise time" hint="Used when no time is entered."><Input type="time" value={v.defaultPromise} disabled={!canEdit} onChange={(e) => set("defaultPromise", e.target.value)} /></Field></div></section>
    </SettingsPage>
  );
}
