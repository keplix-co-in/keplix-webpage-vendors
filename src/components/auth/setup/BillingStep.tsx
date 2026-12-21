"use client";
import { useState } from "react";
import { useT, tk } from "@/lib/i18n";
import { IFSC_RE, UPI_RE } from "../rules";
import { AreaField, Choice, Foot, SelectField, Shell, TextField } from "./kit";
import { STATE_CODES, stateFromGstin, stateLabel } from "./util";
import type { StepProps } from "./types";

const GST = [
  ["regular", tk("Regular"), tk("You collect GST and file returns. Bills show CGST and SGST.")],
  ["composition", tk("Composition"), tk('Flat tax scheme. Bills say "Bill of supply", no GST shown.')],
  ["unregistered", tk("Unregistered"), tk("No GSTIN yet. Simple bills without tax.")],
] as const;

/** Step 2: GST, state, bill terms, UPI (with the name on that account) and bank. */
export function BillingStep({ g, busy, err, setErr, back, save }: StepProps) {
  const tr = useT();
  // a garage is created as "unregistered", so until this step is saved once Regular is offered first
  const [gst, setGst] = useState(g.gstType && (g.gstType !== "unregistered" || g.billed) ? g.gstType : "regular");
  const [gstin, setGstin] = useState(g.gstin ?? "");
  const [state, setState] = useState(g.placeOfSupply || (g.gstin ? stateFromGstin(g.gstin) : ""));
  const [terms, setTerms] = useState(g.billTerms ?? "");
  const [upi, setUpi] = useState(g.upiId ?? "");
  const [upiName, setUpiName] = useState(g.upiName ?? "");
  const [acc, setAcc] = useState(g.bankAccountNo ?? "");
  const [ifsc, setIfsc] = useState(g.bankIfsc ?? "");

  function typeGstin(v: string) {
    const up = v.toUpperCase();
    setGstin(up);
    const found = stateFromGstin(up);
    if (found) setState(found);
  }

  function next() {
    const no = gstin.trim().toUpperCase(); const id = upi.trim(); const a = acc.trim(); const i = ifsc.trim().toUpperCase();
    if (gst !== "unregistered" && !/^[0-9A-Z]{15}$/.test(no)) return setErr(tr("Enter your 15-character GSTIN, or choose Unregistered."));
    if (id && !UPI_RE.test(id)) return setErr(tr("That UPI ID does not look right. It looks like name@bank."));
    if (id && !upiName.trim()) return setErr(tr("Enter the name on the UPI account."));
    if (a && !/^\d{6,20}$/.test(a)) return setErr(tr("Account number is 6 to 20 digits."));
    if (i && !IFSC_RE.test(i)) return setErr(tr("IFSC looks like HDFC0001234."));
    if (a && !i) return setErr(tr("Add the IFSC for this account, or clear the account number."));
    save({ gstType: gst, gstin: gst !== "unregistered" ? no : null, placeOfSupply: state || null, billTerms: terms.trim() || null, upiId: id || null, upiName: id ? upiName.trim() : null, bankAccountNo: a || null, bankIfsc: i || null });
  }

  // a state saved earlier by hand in another wording stays selectable
  const known = Object.keys(STATE_CODES).map(stateLabel);
  return (
    <Shell title={tr("GST and billing")} note={tr("KEPLIX will put the right taxes on your bills.")} headline={tr("The right taxes, on every bill.")}>
      <div role="group" aria-label={tr("GST type")} className="flex flex-col gap-2">
        {GST.map(([k, title, note]) => <Choice key={k} on={gst === k} onPick={() => setGst(k)} title={tr(title)} note={tr(note)} />)}
      </div>
      {gst !== "unregistered" && <TextField label="GSTIN" hint={tr("15 letters and numbers, from your GST certificate.")} maxLength={15} value={gstin} onChange={(e) => typeGstin(e.target.value)} />}
      <SelectField label={tr("State")} hint={tr("Filled in from your GSTIN or location. Change it if it is wrong.")} value={state} onChange={(e) => setState(e.target.value)}>
        <option value="">{tr("Choose your state")}</option>
        {state && !known.includes(state) && <option value={state}>{state}</option>}
        {known.map((s) => <option key={s} value={s}>{s}</option>)}
      </SelectField>
      <AreaField label={tr("Bill terms (optional)")} hint={tr("Printed at the bottom of every bill, one point per line (up to 5). Leave empty to use the standard terms.")} maxLength={1000} value={terms} onChange={(e) => setTerms(e.target.value.split("\n").slice(0, 5).join("\n"))} />
      <TextField label={tr("UPI ID (optional)")} hint={tr("Customers pay straight to you. KEPLIX never touches the money.")} placeholder="sharmaauto@okicici" value={upi} onChange={(e) => setUpi(e.target.value.trim())} />
      <TextField label={tr("Name on the UPI account")} hint={tr("The customer sees this name while paying. It may not be your garage name.")} maxLength={60} value={upiName} onChange={(e) => setUpiName(e.target.value)} />
      <TextField label={tr("Bank account number (optional)")} inputMode="numeric" value={acc} onChange={(e) => setAcc(e.target.value.replace(/\D/g, ""))} />
      <TextField label={tr("IFSC (optional)")} maxLength={11} placeholder="HDFC0001234" value={ifsc} onChange={(e) => setIfsc(e.target.value.toUpperCase())} />
      <Foot err={err} busy={busy} onBack={back} backLabel={tr("Back")} onNext={next} nextLabel={busy ? tr("Saving…") : tr("Save and continue")} />
    </Shell>
  );
}
