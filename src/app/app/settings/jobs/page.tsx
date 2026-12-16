"use client";
import { Button, Field, Input, LinkButton, Select } from "@/components/ui";
import { FOOT, H2, Row, SEC, SUB, SettingsPage, useSection } from "@/components/settingsKit";

interface V {
  prefix: string;
  showJobNo: boolean;
  statuses: string[];
  checklist: string[];
  approveBeforeWork: boolean;
  remind: string;
  lateAfter: string;
  defaultPromise: string;
}

const LOCKED = ["Received", "Delivered"];

/** Job settings: prefix, status names, check-in checklist, approval and reminder rules. Owner edits; Manager views. */
export default function JobSettings() {
  const s = useSection<V>("jobs");
  const { v, set, canEdit } = s;
  const edit = <T,>(arr: T[], i: number, x: T) => arr.map((y, j) => (j === i ? x : y));

  const statuses: string[] = v.statuses ?? [];
  const checklist: string[] = v.checklist ?? [];

  return (
    <SettingsPage
      s={s}
      title="Job settings"
      subtitle="Job numbers, statuses and what happens at check-in."
      need="View job settings"
      foot="Owner edits everything here. Manager can view but not edit. Mechanic and Accountant do not see this page."
    >
      {/* ── Job numbers ─────────────────────────────────────────────── */}
      <section className={SEC}>
        <h2 className={H2}>Job numbers</h2>
        <p className={SUB}>Every job card gets the next number. Mechanics see it on their phone.</p>
        <Field label="Prefix">
          <Input value={v.prefix} maxLength={6} disabled={!canEdit} onChange={(e) => set("prefix", e.target.value)} />
        </Field>
        <Row
          title="Show job number on the customer WhatsApp link"
          on={v.showJobNo}
          disabled={!canEdit}
          onChange={(x) => set("showJobNo", x)}
        />
      </section>

      {/* ── Job statuses ────────────────────────────────────────────── */}
      <section className={SEC}>
        <h2 className={H2}>Job statuses</h2>
        <p className={SUB}>The steps a car goes through on your board.</p>

        {statuses.map((n, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-6 text-sm text-muted">{i + 1}</span>
            <Input
              value={n}
              disabled={!canEdit}
              onChange={(e) => set("statuses", edit(statuses, i, e.target.value))}
            />
            {canEdit && !LOCKED.includes(n) && (
              <Button variant="ghost" size="sm" onClick={() => set("statuses", statuses.filter((_, j) => j !== i))}>
                Remove
              </Button>
            )}
          </div>
        ))}

        {canEdit && statuses.length < 12 && (
          <Button variant="ghost" size="sm" className="w-fit" onClick={() => set("statuses", [...statuses, "New status"])}>
            Add a status
          </Button>
        )}

        <span className={FOOT}>
          Rename a status or change its order. &quot;Received&quot; and &quot;Delivered&quot; cannot be removed because
          bills depend on them. The jobs board keeps its built-in stages until the names are wired in.
        </span>
      </section>

      {/* ── Default check-in checklist ──────────────────────────────── */}
      <section className={SEC}>
        <h2 className={H2}>Default check-in checklist</h2>
        <p className={SUB}>Ticked when a car comes in. Photos are taken along with this.</p>

        {checklist.map((c, i) => (
          <div key={i} className="flex gap-2">
            <Input
              value={c}
              disabled={!canEdit}
              onChange={(e) => set("checklist", edit(checklist, i, e.target.value))}
            />
            {canEdit && (
              <Button variant="ghost" size="sm" onClick={() => set("checklist", checklist.filter((_, j) => j !== i))}>
                Remove
              </Button>
            )}
          </div>
        ))}

        {canEdit && checklist.length < 20 && (
          <Button variant="ghost" size="sm" className="w-fit" onClick={() => set("checklist", [...checklist, "New item"])}>
            Add an item
          </Button>
        )}
      </section>

      {/* ── Estimate and reminders ──────────────────────────────────── */}
      <section className={SEC}>
        <h2 className={H2}>Estimate and reminders</h2>
        <p className={SUB}>What must happen before work starts.</p>

        <Row
          title="Customer must approve the estimate before work starts"
          note={
            'A mechanic cannot move a job to "In work" until the customer approves on the WhatsApp link, or the owner or manager marks it approved after a call.'
          }
          on={v.approveBeforeWork}
          disabled={!canEdit}
          onChange={(x) => set("approveBeforeWork", x)}
        />

        <div className="grid gap-3.5 md:grid-cols-3">
          <Field label="Remind about promised time" hint="Goes to the assigned mechanic and the manager.">
            <Select value={v.remind} disabled={!canEdit} onChange={(e) => set("remind", e.target.value)}>
              <option value="before30">30 minutes before</option>
              <option value="before60">1 hour before</option>
              <option value="at">At promised time</option>
              <option value="off">Off</option>
            </Select>
          </Field>

          <Field label="Mark job late after">
            <Select value={v.lateAfter} disabled={!canEdit} onChange={(e) => set("lateAfter", e.target.value)}>
              <option value="promised">Promised time</option>
              <option value="hour">1 hour late</option>
              <option value="nextday">Next day</option>
            </Select>
          </Field>

          <Field label="Default promise time" hint="Used when no time is entered.">
            <Input type="time" value={v.defaultPromise} disabled={!canEdit} onChange={(e) => set("defaultPromise", e.target.value)} />
          </Field>
        </div>
      </section>
    </SettingsPage>
  );
}   