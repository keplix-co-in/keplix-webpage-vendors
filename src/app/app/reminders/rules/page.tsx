"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useMe } from "@/hooks/useMe";
import { useCan } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, FIELD_INPUT, HINT, LField, NoAccess, Page, TILE_GRID, Tile, TitleBlock } from "@/components/work";
import { Toggle } from "@/components/work/Toggle";
import { Back, Card, Note, Pill } from "@/components/work/crm";

/** Reminder rules: which reminders are on, and how the "Service due" rule works. Owner edits, Manager views. */
export default function RulesPage() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["crm", "rules"], queryFn: apiC.rules, enabled: allowed });
  const [saved, setSaved] = useState(false);
  const save = useMutation({ mutationFn: (b: object) => apiC.saveRules(b), onSuccess: () => { setSaved(true); void qc.invalidateQueries({ queryKey: ["crm"] }); } });
  if (!allowed) return <Page><NoAccess need="See reminder rules" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const rules = d.rules as { key: string; name: string; on: boolean; tpl: string; chan: string; when: string }[];
  const edit = d.canEdit as boolean;
  return (
    <Page>
      <Back href="/app/reminders">Service reminders</Back>
      <TitleBlock title="Reminder rules" subtitle="Decide who gets a reminder, how early, and with which message. Customers who said STOP are always skipped.">
        {!edit && <Pill tone="grey">View only</Pill>}
      </TitleBlock>
      <div className={TILE_GRID}>
        <Tile label="Rules switched on" value={`${rules.filter((r) => r.on).length} of ${rules.length}`} note={`${rules.filter((r) => !r.on).length} are off`} />
        <Tile label="Service due after" value={`${d.serviceMonths} months`} note={`or ${d.serviceKm.toLocaleString("en-IN")} km`} />
        <Tile label="Reminder goes" value={`${d.daysBefore} days before`} note="First message" />
        <Tile label="Sent through" value="Your own WhatsApp" note="Free. You tap send." />
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <Card title="Your rules" className="flex-[1_1_420px]">
          {rules.map((r) => (
            <div key={r.key} className={`flex items-start gap-3 border-t border-[#f0ece4] pt-3 ${r.key === "service" ? "rounded-xl bg-[#fff8f2] p-3" : ""}`}>
              <div className="flex min-w-0 flex-1 flex-col gap-1"><div className="flex items-center gap-2"><span className="font-semibold">{r.name}</span><Pill tone={r.on ? "green" : "grey"}>{r.on ? "On" : "Off"}</Pill></div><span className="text-sm text-ink-2">{r.when}</span><span className="text-[13px] text-muted">Message: {r.tpl} · {r.chan}</span></div>
              <Toggle on={r.on} label={`${r.name} on or off`} disabled={!edit || save.isPending} onChange={(v) => save.mutate({ rules: [{ key: r.key, on: v }] })} />
            </div>
          ))}
        </Card>
        <RuleForm key={`${d.serviceMonths}-${d.serviceKm}-${d.daysBefore}-${d.repeatDays}`} d={d} edit={edit} pending={save.isPending} onSave={(b) => { setSaved(false); save.mutate(b); }} />
      </div>
      <ErrorNote error={save.error} />
      {saved && <Note>Saved.</Note>}
    </Page>
  );
}

function RuleForm({ d, edit, pending, onSave }: { d: any; edit: boolean; pending: boolean; onSave: (b: object) => void }) {  
  const [m, setM] = useState(String(d.serviceMonths)); const [km, setKm] = useState(String(d.serviceKm)); const [days, setDays] = useState(String(d.daysBefore)); const [rep, setRep] = useState(String(d.repeatDays));
  const dn = Number(days); const dErr = !Number.isInteger(dn) || dn < 1 || dn > 30;
  const num = (v: string) => Number(v.replace(/,/g, ""));
  return (
    <Card title="Edit rule: Service due" className="flex-[1_1_420px]">
      <div className="grid gap-3.5 sm:grid-cols-2">
        <LField id="rm" label="Months since last service" hint="Most petrol cars: 6 months."><input id="rm" disabled={!edit} inputMode="numeric" value={m} onChange={(e) => setM(e.target.value)} className={FIELD_INPUT} /></LField>
        <LField id="rk" label="Kilometres since last service" hint="Diesel and EV can differ per model."><input id="rk" disabled={!edit} inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value)} className={FIELD_INPUT} /></LField>
        <LField id="rd" label="Send how many days before?"><input id="rd" disabled={!edit} inputMode="numeric" aria-invalid={dErr} value={days} onChange={(e) => setDays(e.target.value)} className={`${FIELD_INPUT} ${dErr ? "!border-bad" : ""}`} />{dErr ? <span className="text-[13px] text-bad">Pick 1 to 30 days.</span> : <span className={HINT}>Between 1 and 30.</span>}</LField>
        <LField id="rr" label="Remind again after"><select id="rr" disabled={!edit} value={rep} onChange={(e) => setRep(e.target.value)} className={FIELD_INPUT}><option value="7">7 days if no booking</option><option value="3">3 days if no booking</option><option value="0">Do not repeat</option></select></LField>
      </div>
      <p className="m-0 text-sm text-ink-2">A car is due when either the months or the kilometres run out, whichever comes first. Message: Service due. Sent through your own WhatsApp, free.</p>
      {edit ? <div className="flex gap-2.5"><Btn disabled={pending || dErr} onClick={() => onSave({ serviceMonths: num(m), serviceKm: num(km), daysBefore: dn, repeatDays: Number(rep) })}>Save rule</Btn></div> : <span className="text-sm text-ink-2">Only the Owner can change reminder rules. You can see them here.</span>}
    </Card>
  );
}
