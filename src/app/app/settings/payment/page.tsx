"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { teamApi } from "@/lib/team";
import { Field, Textarea } from "@/components/ui";
import { FOOT, H2, Row, SEC, SUB, SettingsPage, useSection } from "@/components/settingsKit";

interface V { modes: Record<string, boolean>; utrConfirm: { manager: boolean; accountant: boolean }; linkMessage: string }
const MODES: [string, string, string?][] = [["upi", "UPI"], ["cash", "Cash"], ["card", "Card (swipe machine)"], ["bank", "Bank transfer"], ["cheque", "Cheque"], ["udhaar", "Udhaar (pay later)", "Needs a credit limit."]];

/** Payment settings: UPI and bank are edited on Garage profile; accepted modes, who confirms a UTR and the link message are saved here. */
export default function PaymentSettings() {
  const s = useSection<V>("payment"); const { v, set, canEdit } = s;
  const g = useQuery({ queryKey: ["garage-profile"], queryFn: teamApi.garage }).data;
  const preview = v.linkMessage.replace("{name}", "Neha").replace("{amount}", "3,800").replace("{bill}", `${g?.invoicePrefix ?? ""}0413`).replace("{garage}", g?.name ?? "your garage").replace("{link}", "keplix.co.in/pay/…");
  return (
    <SettingsPage s={s} title="Payment settings" subtitle="UPI, bank and who can confirm money in." need="View payment settings" foot="KEPLIX takes ₹0 from UPI payments. Money goes straight to your UPI ID. Only the owner can edit this page. Changes are saved in the audit log.">
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <section className={SEC}><h2 className={H2}>UPI IDs</h2><p className={SUB}>Customers pay straight to you. KEPLIX takes ₹0 and never touches the money.</p>
            {g?.upiId ? <div className="flex flex-col rounded-xl border border-line p-3"><b>{g.upiId}</b><span className="text-[13px] text-ink-2">Primary · shown on bills</span><span className="text-[13px]">{g.upiVerifiedAt ? "Verified" : "Not verified. Customers cannot pay by UPI QR until you verify it."}</span></div> : <span className="text-sm text-ink-2">No UPI ID yet.</span>}
            <Link href="/app/settings/garage" className="w-fit text-sm font-semibold underline">Add, change or verify a UPI ID</Link>
            <span className={FOOT}>Example: yourname@bank. We send ₹1 to check it, then you confirm.</span></section>
          <section className={SEC}><h2 className={H2}>Bank account</h2><p className={SUB}>Used for the bill footer and bank transfers. No money is ever pulled from it.</p>
            <span className="text-sm">{g?.bankName ? `${g.bankAccountName ?? ""} · ${g.bankName} · ${g.bankAccountNo ?? ""}` : "No bank account added."}</span>
            <Link href="/app/settings/garage" className="w-fit text-sm font-semibold underline">Edit bank details on Garage profile</Link></section>
          <section className={SEC}><h2 className={H2}>Accepted payment modes</h2><p className={SUB}>Shown as choices when someone records a payment.</p>
            {MODES.map(([k, l, n]) => <Row key={k} title={l} note={n} on={!!v.modes[k]} disabled={!canEdit} onChange={(x) => set("modes", { ...v.modes, [k]: x })} />)}</section>
          <section className={SEC}><h2 className={H2}>Who can confirm a UTR</h2><p className={SUB}>A UTR is the 12-digit reference after a UPI payment. Someone must match it to the bill.</p>
            <Row title="Owner" note="Always allowed." on disabled onChange={() => undefined} />
            <Row title="Manager" on={v.utrConfirm.manager} disabled={!canEdit} onChange={(x) => set("utrConfirm", { ...v.utrConfirm, manager: x })} />
            <Row title="Accountant" note="Can confirm, cannot create bills." on={v.utrConfirm.accountant} disabled={!canEdit} onChange={(x) => set("utrConfirm", { ...v.utrConfirm, accountant: x })} />
            <Row title="Mechanic" note="Mechanics never see amounts." on={false} disabled onChange={() => undefined} /></section>
          <section className={SEC}><h2 className={H2}>Payment link message</h2><p className={SUB}>Sent with the pay link on WhatsApp. {"{name}"}, {"{amount}"}, {"{bill}"}, {"{garage}"} and {"{link}"} are filled in for you.</p>
            <Field label="Message"><Textarea rows={3} maxLength={400} value={v.linkMessage} disabled={!canEdit} onChange={(e) => set("linkMessage", e.target.value)} /></Field></section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5"><section className={SEC}><h2 className={H2}>Message preview</h2><div className="rounded-lg bg-[#e7f6e4] p-3 text-sm">{preview}</div><span className={FOOT}>Drawn sample. The real QR is made for each bill with its amount.</span></section></aside>
      </div>
    </SettingsPage>
  );
}
