"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { teamApi } from "@/lib/team";
import { useT, tk } from "@/lib/i18n";
import { PHONE_RE } from "../rules";
import { msgOf } from "../kit";
import { Btn, Foot, SelectField, Shell, TextField } from "./kit";
import { STAFF_LOGINS, mobile } from "./util";
import type { Invite } from "./types";

const ROLES = [["mechanic", tk("Mechanic")], ["manager", tk("Manager")], ["receptionist", tk("Receptionist")], ["accountant", tk("Accountant")]] as const;
type Row = { id: number; name: string; phone: string; role: string; staffId?: string };
const blank = (id: number): Row => ({ id, name: "", phone: "", role: "mechanic" });

/** Step 4, second screen: teammates (can be skipped). */
export function TeamStep({ back, done, onInvite }: { back: () => void; done: () => void; onInvite: (i: Invite) => void }) {
  const tr = useT();
  const [rows, setRows] = useState<Row[]>([blank(0)]);
  const [added, setAdded] = useState<string[]>([]);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  useEffect(() => { void Promise.resolve(teamApi.staffList()).then((s) => setAdded((x) => [...(s ?? []).filter((m) => m.role.key !== "owner").map((m) => m.name), ...x])).catch(() => undefined); }, []);
  const room = Math.max(0, STAFF_LOGINS - added.length);
  const set = (id: number, p: Partial<Row>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));

  async function next() {
    setErr("");
    const filled = rows.filter((r) => r.name.trim() || r.phone.trim());
    for (const r of filled) {
      if (r.name.trim().length < 2) return setErr(tr("Enter each person's name."));
      if (!PHONE_RE.test(mobile(r.phone))) return setErr(tr("Enter a 10-digit mobile number for {a}.", { a: r.name.trim() }));
    }
    if (filled.length > room) return setErr(tr("The Free plan allows {n} staff logins.", { n: STAFF_LOGINS }));
    if (!filled.length) return done();
    setBusy(true);
    let who = "";
    try {
      const { roles } = await api.roles();
      for (const r of filled) {
        const name = r.name.trim(); const phone = mobile(r.phone); who = name;
        const role = roles.find((x) => x.key === r.role);
        if (!role) throw new Error(tr("That role is not available."));
        // if the person was saved but the invite failed, only the invite is tried again
        let staffId = r.staffId;
        if (!staffId) { staffId = (await api.addStaff({ name, phone, roleId: role.id })).id; set(r.id, { staffId }); }
        const inv = await api.inviteStaff(staffId);
        onInvite({ name, phone, url: inv.url, text: inv.whatsappText, code: inv.code });
        setRows((x) => x.filter((y) => y.id !== r.id)); setAdded((x) => [...x, name]);
      }
      done();
    } catch (e) { setErr(who ? `${who}: ${msgOf(e)}` : msgOf(e)); } finally { setBusy(false); }
  }

  return (
    <Shell title={tr("Your team")} note={tr("Add the people who work with you. You can skip this and add them later.")} headline={tr("Everyone on the same job card.")}>
      <p className="m-0 text-sm text-[#3b362f]">{tr("The Free plan allows {n} staff logins.", { n: STAFF_LOGINS })}</p>
      {added.length > 0 && <p className="m-0 text-sm text-[#3b362f]">{tr("Already added: {a}", { a: added.join(", ") })}</p>}
      {rows.map((r, i) => (
        <fieldset key={r.id} className="m-0 flex min-w-0 flex-col gap-2.5 rounded-xl border border-[#e6e1d7] bg-white p-3">
          <legend className="px-1 text-[13px] font-semibold">{tr("Person {n}", { n: i + 1 })}</legend>
          <TextField label={tr("Name")} value={r.name} disabled={!!r.staffId} onChange={(e) => set(r.id, { name: e.target.value })} />
          <TextField label={tr("Mobile number")} type="tel" inputMode="tel" value={r.phone} disabled={!!r.staffId} onChange={(e) => set(r.id, { phone: e.target.value })} />
          <SelectField label={tr("Role")} value={r.role} disabled={!!r.staffId} onChange={(e) => set(r.id, { role: e.target.value })}>
            {ROLES.map(([k, label]) => <option key={k} value={k}>{tr(label)}</option>)}
          </SelectField>
        </fieldset>
      ))}
      {rows.length < room && <Btn plain onClick={() => setRows((r) => [...r, blank(Math.max(0, ...r.map((x) => x.id)) + 1)])}>{tr("Add another person")}</Btn>}
      <Foot err={err} busy={busy} onBack={back} backLabel={tr("Back")} onNext={() => void next()} nextLabel={busy ? tr("Saving…") : tr("Add and finish")}
        extra={<Btn plain disabled={busy} onClick={done}>{tr("Skip")}</Btn>} />
    </Shell>
  );
}
