"use client";
import { Field, Input, Select } from "@/components/ui";
import { H2, Row, SEC, SUB, SettingsPage, useSection } from "@/components/settingsKit";

interface V { discountLimitPct: number; pinLength: number; lockAfter: number; askPinAfterHours: number; blockEasyPins: boolean; approveNewPhones: boolean; staffHours: boolean; staffFrom: string; staffTo: string; ownerOtp: boolean; otpNewDevice: boolean; otpEveryLogin: boolean; alertNewDevice: boolean; alertWrongPins: boolean; alertExport: boolean }

/** Security: staff PIN rules, owner 2-step, login alerts. Saved per garage; PIN length and wrong-try lock are used by staff sign-in, the rest are stored for the next release. */
export default function SecuritySettings() {
  const s = useSection<V>("security"); const { v, set, canEdit } = s;
  const R = (title: string, note: string | undefined, k: keyof V) => <Row title={title} note={note} on={!!v[k]} disabled={!canEdit} onChange={(x) => set(k, x as never)} />;
  return (
    <SettingsPage s={s} title="Security" subtitle="Control who can get into your garage data, and from which phones." need="View security settings">
      <section className={SEC}><h2 className={H2}>Signed-in devices</h2><p className={SUB}>Everyone who is logged in right now. Sign out any device you do not recognise.</p>
        <span className="text-sm text-ink-2">This device is signed in. A list of other devices is not available yet. To cut a staff member off at once, stop their access on the Staff page; they must log in again with their PIN.</span></section>
      <section className={SEC}><h2 className={H2}>Staff PIN rules</h2><p className={SUB}>Mechanics and the accountant open the app with a {v.pinLength}-digit PIN on their own phone.</p>
        <div className="grid gap-3.5 md:grid-cols-3">
          <Field label="PIN length" hint="Digits. 4 to 6 allowed."><Select value={v.pinLength} disabled={!canEdit} onChange={(e) => set("pinLength", Number(e.target.value))}>{[4, 5, 6].map((n) => <option key={n}>{n}</option>)}</Select></Field>
          <Field label="Lock after wrong tries" hint="The login locks for 15 minutes."><Input type="number" min={3} max={10} value={v.lockAfter} disabled={!canEdit} onChange={(e) => set("lockAfter", Math.min(10, Math.max(3, Number(e.target.value) || 5)))} /></Field>
          <Field label="Ask for PIN again after (hours)" hint="Hours of no use, on that phone."><Input type="number" min={1} max={720} value={v.askPinAfterHours} disabled={!canEdit} onChange={(e) => set("askPinAfterHours", Math.min(720, Math.max(1, Number(e.target.value) || 24)))} /></Field></div>
        <Field label="Manager discount limit (%)" hint="Managers can discount up to this share of a bill or estimate. Only you can go higher."><Input type="number" min={0} max={100} value={v.discountLimitPct ?? 10} disabled={!canEdit} onChange={(e) => set("discountLimitPct", Math.min(100, Math.max(0, Number(e.target.value) || 0)))} /></Field>
        {R("Block easy PINs", "Not 1234, 0000 or repeated digits.", "blockEasyPins")}
        {R("Owner must approve new phones", "A staff login on a new phone waits for you to allow it.", "approveNewPhones")}
        {R("Staff can log in only between set hours", "Outside these hours the PIN does not open the app.", "staffHours")}
        {v.staffHours && <div className="grid gap-3.5 md:grid-cols-2"><Field label="From"><Input type="time" value={v.staffFrom} disabled={!canEdit} onChange={(e) => set("staffFrom", e.target.value)} /></Field><Field label="To"><Input type="time" value={v.staffTo} disabled={!canEdit} onChange={(e) => set("staffTo", e.target.value)} /></Field></div>}</section>
      <section className={SEC}><h2 className={H2}>2-step login for the owner</h2><p className={SUB}>After your password, KEPLIX asks for an OTP sent to your phone. Applies to the owner only.</p>
        {R("2-step login", undefined, "ownerOtp")}{R("Ask for OTP on every new device", "Recommended.", "otpNewDevice")}{R("Ask for OTP on every login", "Even on this phone.", "otpEveryLogin")}</section>
      <section className={SEC}><h2 className={H2}>Login alerts</h2><p className={SUB}>Get a WhatsApp message when something looks wrong.</p>
        {R("New device logs in as owner", undefined, "alertNewDevice")}{R("Wrong PINs on a staff login", "So you can reset it from Staff.", "alertWrongPins")}{R("Someone exports all data", "Also written to the audit log.", "alertExport")}
        <a href="/app/audit" className="w-fit text-sm font-semibold underline">See every login in the audit log</a></section>
    </SettingsPage>
  );
}
