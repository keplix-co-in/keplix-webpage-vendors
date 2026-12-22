"use client";
import { useT } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, FIELD_INPUT, HINT, LField } from "@/components/work";
import { Toggle } from "@/components/work/Toggle";
import { Card, Note, Pill } from "@/components/work/crm";
import { serverText } from "@/lib/serverText";

/** Reminder rules, folded into the Service reminders page: which reminders are on, and how the "Service due" rule works. Owner edits, Manager views. */
export function ReminderRules() {
  const tr = useT();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["crm", "rules"], queryFn: apiC.rules });
  const [saved, setSaved] = useState(false);
  const save = useMutation({ mutationFn: (b: object) => apiC.saveRules(b), onSuccess: () => { setSaved(true); void qc.invalidateQueries({ queryKey: ["crm"] }); } });
  if (q.isLoading) return <Loading />;
  const d = q.data; if (!d) return <ErrorNote error={q.error} />;
  const rules = d.rules as { key: string; name: string; on: boolean; tpl: string; chan: string; when: string }[];
  const edit = d.canEdit as boolean;
  return (
    <>
      <div className="flex flex-wrap items-start gap-5">
        <Card title={tr("Reminder rules")} aside={!edit ? <Pill tone="grey">{tr("View only")}</Pill> : undefined} className="flex-[1_1_420px]">
          {rules.map((r) => (
            <div key={r.key} className={`flex items-start gap-3 border-t border-[#f0ece4] pt-3 ${r.key === "service" ? "rounded-xl bg-[#fff8f2] p-3" : ""}`}>
              <div className="flex min-w-0 flex-1 flex-col gap-1"><div className="flex items-center gap-2"><span className="font-semibold">{serverText(tr, r.name)}</span><Pill tone={r.on ? "green" : "grey"}>{r.on ? tr("On") : tr("Off")}</Pill></div><span className="text-sm text-ink-2">{serverText(tr, r.when)}</span></div>
              <Toggle on={r.on} label={tr("{a} on or off", { a: r.name })} disabled={!edit || save.isPending} onChange={(v) => save.mutate({ rules: [{ key: r.key, on: v }] })} />
            </div>
          ))}
        </Card>
        <RuleForm key={`${d.serviceMonths}-${d.serviceKm}-${d.daysBefore}-${d.repeatDays}`} d={d} edit={edit} pending={save.isPending} onSave={(b) => { setSaved(false); save.mutate(b); }} />
      </div>
      <ErrorNote error={save.error} />
      {saved && <Note>{tr("Saved.")}</Note>}
    </>
  );
}

function RuleForm({ d, edit, pending, onSave }: { d: any; edit: boolean; pending: boolean; onSave: (b: object) => void }) {
  const tr = useT();  
  const [m, setM] = useState(String(d.serviceMonths)); const [km, setKm] = useState(String(d.serviceKm)); const [days, setDays] = useState(String(d.daysBefore)); const [rep, setRep] = useState(String(d.repeatDays));
  const dn = Number(days); const dErr = !Number.isInteger(dn) || dn < 1 || dn > 30;
  const num = (v: string) => Number(v.replace(/,/g, ""));
  return (
    <Card title={tr("Edit rule: Service due")} className="flex-[1_1_420px]">
      <div className="grid gap-3.5 sm:grid-cols-2">
        <LField id="rm" label={tr("Months since last service")} hint={tr("Most petrol cars: 6 months.")}><input id="rm" disabled={!edit} inputMode="numeric" value={m} onChange={(e) => setM(e.target.value)} className={FIELD_INPUT} /></LField>
        <LField id="rk" label={tr("Kilometres since last service")} hint={tr("Diesel and EV can differ per model.")}><input id="rk" disabled={!edit} inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value)} className={FIELD_INPUT} /></LField>
        <LField id="rd" label={tr("Send how many days before?")}><input id="rd" disabled={!edit} inputMode="numeric" aria-invalid={dErr} value={days} onChange={(e) => setDays(e.target.value)} className={`${FIELD_INPUT} ${dErr ? "!border-bad" : ""}`} />{dErr ? <span className="text-[13px] text-bad">{tr("Pick 1 to 30 days.")}</span> : <span className={HINT}>{tr("Between 1 and 30.")}</span>}</LField>
        <LField id="rr" label={tr("Remind again after")}><select id="rr" disabled={!edit} value={rep} onChange={(e) => setRep(e.target.value)} className={FIELD_INPUT}><option value="7">{tr("7 days if no booking")}</option><option value="3">{tr("3 days if no booking")}</option><option value="0">{tr("Do not repeat")}</option></select></LField>
      </div>
      <p className="m-0 text-sm text-ink-2">{tr("A car is due when either the months or the kilometres run out, whichever comes first. Message: Service due. Sent through your own WhatsApp, free.")}</p>
      {edit ? <div className="flex gap-2.5"><Btn disabled={pending || dErr} onClick={() => onSave({ serviceMonths: num(m), serviceKm: num(km), daysBefore: dn, repeatDays: Number(rep) })}>{tr("Save rule")}</Btn></div> : <span className="text-sm text-ink-2">{tr("Only the Owner can change reminder rules. You can see them here.")}</span>}
    </Card>
  );
}
