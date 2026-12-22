"use client";
import { useT } from "@/lib/i18n";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { body as json, request } from "@/lib/api";
import { teamApi, type Branch, type GarageProfile } from "@/lib/team";
import { team2 } from "@/lib/team2";
import { useCan, useMe } from "@/hooks/useMe";
import { shrink } from "@/components/steps";
import { fmtDate } from "@/lib/dates";
import { Switch } from "@/components/Switch";
import { Button, ErrorNote, ErrorState, Field, Input, Loading, NoAccess, PageHeader, Select, Textarea, ViewOnly } from "@/components/ui";

const SEC = "flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]";
const H2 = "font-sans text-[17px] font-[650]";
const SUB = "-mt-2 text-[13px] text-ink-2";
const NOTE = "rounded-xl bg-sunken p-3 text-sm text-ink-2";
type Form = Partial<GarageProfile> & { nextBill?: string };
type Modes = Record<string, boolean>;
type Inv = { hsnParts: string; sacLabour: string };
const GST: { v: NonNullable<GarageProfile["gstType"]>; name: string; note: string }[] = [
  { v: "regular", name: "Regular", note: "Charge CGST + SGST or IGST. Claim input credit." },
  { v: "composition", name: "Composition", note: "Flat low tax. No tax line on bills." },
  { v: "unregistered", name: "Unregistered", note: "Below the limit. No GSTIN." },
];
const GST_NOTE = { composition: "Composition dealers cannot charge GST on bills. Bills say “Bill of supply, composition taxable person”.", unregistered: "No GST is charged. Bills are plain receipts without a GSTIN." };
const GST_PREVIEW = { regular: "Tax invoice", composition: "Bill of supply (composition)", unregistered: "Receipt" };
/** The ways of paying the bill screens can take today. Switching one off hides it there and the server refuses it. */
const MODES: [string, string, string][] = [["upi", "UPI", "Customer pays to your UPI ID and you note the 12-digit UTR."], ["cash", "Cash", "Goes into the cash book for the day."], ["card", "Card (swipe machine)", "Slip number goes on the payment."], ["udhaar", "Pay later (udhaar)", "The customer pays later. Needs a due date."]];
const VEHICLES: [string, string][] = [["car", "Cars"], ["bike", "Bikes"], ["both", "Cars and bikes"]];
const pad = (n: number) => String(n).padStart(4, "0");
const same = (a: unknown, b: unknown) => (a ?? null) === (b ?? null);
const GARAGE_KEYS = ["billTerms", "showBank", "name", "phone", "city", "address", "vehicleType", "logoDataUrl", "gstType", "gstin", "placeOfSupply", "invoicePrefix", "upiId", "upiName", "bankAccountName", "bankName", "bankIfsc", "bankAccountNo"] as const;
const KEEP_BLANK = ["name", "phone", "city", "gstType", "vehicleType"];

/**
 * Garage profile: details, tax and bills (numbers, HSN/SAC, terms), get paid (UPI, bank, ways of paying), reviews, staff discount limit, branches.
 * What the owner gave at sign-up is shown filled in and is never asked twice here.
 * Who may change what: garage.edit = details, tax, branches. garage.payments = UPI, bank, ways of paying. The server enforces both.
 */
export default function GarageSettings() {
  const tr = useT();
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["garage-profile"], queryFn: teamApi.garage, enabled: can("garage.view") });
  const pay = useQuery({ queryKey: ["settings", "payment"], queryFn: () => team2.section<{ modes: Modes }>("payment"), enabled: can("garage.view") });
  const br = useQuery({ queryKey: ["settings", "branches"], queryFn: () => team2.section<{ list: Branch[] }>("branches"), enabled: can("garage.view") });
  const [edits, setEdits] = useState<Form>({});
  const inv = useQuery({ queryKey: ["settings", "invoice"], queryFn: () => team2.section<Inv>("invoice"), enabled: can("garage.view") });
  const rev = useQuery({ queryKey: ["settings", "integrations"], queryFn: () => team2.section<{ reviewLink: string }>("integrations"), enabled: can("garage.view") });
  const sec = useQuery({ queryKey: ["settings", "security"], queryFn: () => team2.section<{ discountLimitPct: number }>("security"), enabled: can("garage.view") && can("staff.manage") });
  const [invEdits, setInvEdits] = useState<Partial<Inv>>({});
  const [reviewEdit, setReviewEdit] = useState<string | null>(null);
  const [discEdit, setDiscEdit] = useState<string | null>(null);
  const [modeEdits, setModeEdits] = useState<Modes | null>(null);
  const [branchEdits, setBranchEdits] = useState<Branch[] | null>(null);
  const [ownerEdit, setOwnerEdit] = useState<string | null>(null);
  const [upiOpened, setUpiOpened] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const g = q.data;
  const f: Form = { ...g, ...edits };
  const edit = can("garage.edit"); const money = can("garage.payments");
  const modes: Modes = modeEdits ?? pay.data?.values.modes ?? {};
  const branches: Branch[] = branchEdits ?? br.data?.values.list ?? [];
  const after = () => { for (const k of [["garage-profile"], ["garage"], ["me"], ["settings", "payment"], ["settings", "branches"], ["settings", "invoice"], ["settings", "integrations"], ["settings", "security"]]) void qc.invalidateQueries({ queryKey: k }); };
  const save = useMutation({
    mutationFn: async () => {
      if (ownerEdit !== null) await request("/me", { method: "PATCH", body: json({ name: ownerEdit.trim() }) });
      const body: Record<string, unknown> = {};
      for (const k of GARAGE_KEYS) if (k in edits) body[k] = typeof edits[k] === "string" && (edits[k] as string).trim() === "" && !KEEP_BLANK.includes(k) ? null : edits[k];
      if (edits.nextBill !== undefined && Number(edits.nextBill) !== g!.nextBillNumber) body.nextBillNumber = Number(edits.nextBill);
      if (Object.keys(body).length) await teamApi.patchGarage(body);
      if (modeEdits) await team2.saveSection("payment", { modes: modeEdits });
      if (Object.keys(invEdits).length) await team2.saveSection("invoice", invEdits);
      if (reviewEdit !== null) await team2.saveSection("integrations", { reviewLink: reviewEdit.trim() });
      if (discEdit !== null) await team2.saveSection("security", { discountLimitPct: Number(discEdit) });
      if (branchEdits) await team2.saveSection("branches", { list: branchEdits });
    },
    onSuccess: () => { setOwnerEdit(null); setEdits({}); setModeEdits(null); setBranchEdits(null); setInvEdits({}); setReviewEdit(null); setDiscEdit(null); setErr(null); after(); },
  });
  const verify = useMutation({ mutationFn: () => teamApi.patchGarage({ upiVerified: true }), onSuccess: () => { setUpiOpened(false); after(); } });
  if (!can("garage.view")) return <NoAccess need={tr("See the garage profile")} person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (!g) return <ErrorState what={tr("the garage profile")} error={q.error} onRetry={() => q.refetch()} />;
  const dirty = Object.keys(edits).length > 0 || !!modeEdits || !!branchEdits || Object.keys(invEdits).length > 0 || reviewEdit !== null || discEdit !== null || ownerEdit !== null;
  const reviewLink = reviewEdit ?? rev.data?.values.reviewLink ?? "";
  const reviewBad = reviewLink.trim() !== "" && !/^https:\/\/\S+$/.test(reviewLink.trim());
  const discount = discEdit ?? String(sec.data?.values.discountLimitPct ?? 10);
  const discBad = discount === "" || Number(discount) < 0 || Number(discount) > 100 || !Number.isInteger(Number(discount));
  const invV: Inv = { hsnParts: "8708", sacLabour: "9987", ...inv.data?.values, ...invEdits };
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setEdits((e) => ({ ...e, [k]: v }));
  const logo = f.logoDataUrl || null;
  const gst = f.gstType ?? "unregistered";
  const nextNo = Number(f.nextBill ?? g.nextBillNumber);
  const gstinBad = !!f.gstin && !/^[0-9A-Z]{15}$/.test(f.gstin.toUpperCase());
  const upiBad = !!f.upiId && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(f.upiId);
  const branchGstBad = branches.some((b) => !!b.gstin && !/^[0-9A-Z]{15}$/.test(b.gstin.toUpperCase()));
  const unchangedUpi = same(f.upiId, g.upiId);
  const submit = () => {
    if (gstinBad || branchGstBad) return setErr(tr("GSTIN must be 15 characters."));
    if (gst !== "unregistered" && !f.gstin && ("gstType" in edits || "gstin" in edits)) return setErr(tr("Enter your GSTIN, or choose Unregistered."));
    if (upiBad) return setErr(tr("That UPI ID does not look right. It looks like name@bank."));
    if (reviewBad) return setErr(tr("The review link must start with https://"));
    if (discBad) return setErr(tr("The discount limit is a whole number from 0 to 100."));
    if (Object.keys(modes).length && !MODES.some(([k]) => modes[k] !== false)) return setErr(tr("Keep at least one way of paying switched on."));
    if (ownerEdit !== null && ownerEdit.trim().length < 2) return setErr(tr("Enter the owner's name."));
    setErr(null); save.mutate();
  };
  const upiUri = f.upiId ? `upi://pay?pa=${encodeURIComponent(f.upiId)}&pn=${encodeURIComponent(f.upiName || f.name || "Garage")}&am=1&cu=INR&tn=${encodeURIComponent("KEPLIX check")}` : "#";
  const upBranch = (id: string, p: Partial<Branch>) => setBranchEdits(branches.map((b) => (b.id === id ? { ...b, ...p } : b)));
  const addBranch = () => setBranchEdits([...branches, { id: `b${Date.now().toString(36)}`, name: `Branch ${branches.length + 1}`, phone: "", address: "", manager: "", gstin: "", prefix: "", nextBill: 1, jobPrefix: "J-", stockLocation: "Shelf", lowStockTo: "owner", allowMove: false, active: true, main: false }]);
  const radio = (v: (typeof GST)[number]) => { const on = gst === v.v; return (
    <label key={v.v} className={`flex cursor-pointer items-start gap-3 rounded-xl p-3.5 ${on ? "border-2 border-ink bg-paper" : "border border-line-strong bg-white"}`}>
      <input type="radio" name="gst" checked={on} disabled={!edit} onChange={() => set("gstType", v.v)} className="mt-1" />
      <span className="flex flex-col"><span className="text-[15px] font-semibold">{tr(v.name)}</span><span className="text-sm text-ink-2">{tr(v.note)}</span></span>
    </label>); };
  // what the owner still has to give before the first bill / payment link; asked here only when it is missing
  const missing = [!f.address && tr("your address"), gst !== "unregistered" && !f.gstin && tr("your GSTIN"), !f.upiId && tr("a UPI ID")].filter(Boolean) as string[];
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={tr("Garage profile")} subtitle={tr("Who you are, how you charge tax, and where your money goes.")}>
        {!edit && !money && <ViewOnly />}
        {(edit || money) && <><Button variant="ghost" disabled={!dirty} onClick={() => { setOwnerEdit(null); setEdits({}); setModeEdits(null); setBranchEdits(null); setInvEdits({}); setReviewEdit(null); setDiscEdit(null); setErr(null); }}>{tr("Cancel")}</Button>
          <Button disabled={!dirty || save.isPending} onClick={submit}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12l5 5 9-10" /></svg>{save.isPending ? tr("Saving…") : tr("Save changes")}</Button></>}
      </PageHeader>
      <ErrorNote error={save.error ?? verify.error} />
      {err && <p role="alert" className="rounded-xl bg-bad-soft p-3 text-sm text-bad-ink">{err}</p>}
      {save.isSuccess && !dirty && <p role="status" className="rounded-xl bg-[#d8f3e1] p-3 text-sm font-semibold text-[#135c32]">{tr("Saved. The change is in the audit log.")}</p>}
      {(edit || money) && missing.length > 0 && <p role="status" className="rounded-xl bg-[#fdf0c8] p-3 text-sm text-[#7a4b05]">{tr("Still needed before you bill customers: {a}.", { a: missing.join(", ") })}</p>}
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <section aria-labelledby="gd-h" className={SEC}>
            <h2 id="gd-h" className={H2}>{tr("Garage details")}</h2><p className={SUB}>{tr("Printed on every bill and estimate.")}</p>
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line-strong bg-sunken text-sm font-bold text-muted">{logo ? <img src={logo} alt={tr("Garage logo")} className="h-full w-full object-contain" /> : tr("Logo")}</div>
              <div className="flex flex-col gap-1">
                <span className="text-[13px] font-semibold">{tr("Garage logo, square")}</span>
                <span className="text-[13px] text-muted">{tr("PNG or JPG, up to 2 MB. Printed at the top of bills and estimates.")}</span>
                {edit && <div className="flex gap-2"><label className="cursor-pointer text-sm font-semibold underline">{logo ? tr("Change") : tr("Upload")}<input type="file" accept="image/png,image/jpeg" hidden onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; if (file.size > 2 * 1024 * 1024) { setErr(tr("Logo must be 2 MB or smaller.")); return; } set("logoDataUrl", await shrink(file, 240)); }} /></label>{logo && <button type="button" className="text-sm font-semibold underline" onClick={() => set("logoDataUrl", "")}>{tr("Remove")}</button>}</div>}
              </div>
            </div>
            {me.data?.role.key === "owner" && <Field label={tr("Owner name")} hint={tr("Your own name, shown on jobs and in the audit log.")}><Input value={ownerEdit ?? me.data.user.name} onChange={(e) => setOwnerEdit(e.target.value)} maxLength={100} /></Field>}
            <Field label={tr("Garage name")}><Input value={f.name ?? ""} disabled={!edit} onChange={(e) => set("name", e.target.value)} /></Field>
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label={tr("Garage phone")} hint={tr("Shown on bills. Customers can call this number.")}><Input inputMode="tel" value={f.phone ?? ""} disabled={!edit} onChange={(e) => set("phone", e.target.value)} /></Field>
              <Field label={tr("City")}><Input value={f.city ?? ""} disabled={!edit} onChange={(e) => set("city", e.target.value)} /></Field>
            </div>
            <Field label={tr("Address")}><Input value={f.address ?? ""} disabled={!edit} onChange={(e) => set("address", e.target.value)} placeholder={tr("Plot 21, Sector 14, Gurugram, Haryana 122001")} /></Field>
            <Field label={tr("Vehicles you work on")}><Select value={f.vehicleType ?? "both"} disabled={!edit} onChange={(e) => set("vehicleType", e.target.value as GarageProfile["vehicleType"])}>{VEHICLES.map(([v, l]) => <option key={v} value={v}>{tr(l)}</option>)}</Select></Field>
          </section>
          <section aria-labelledby="gs-h" className={SEC}>
            <h2 id="gs-h" className={H2}>{tr("Tax and bills")}</h2><p className={SUB}>{tr("Pick what your garage is registered as. Bills change to match.")}</p>
            <div role="radiogroup" aria-label={tr("GST type")} className="flex flex-col gap-2.5">{GST.map(radio)}</div>
            {gst !== "unregistered" && (
              <div className="grid gap-3.5 md:grid-cols-2">
                <Field label="GSTIN" hint={tr("15 characters. We check the format when you save.")} error={gstinBad ? tr("GSTIN must be 15 characters.") : null}><Input value={f.gstin ?? ""} disabled={!edit} invalid={gstinBad} onChange={(e) => set("gstin", e.target.value.toUpperCase())} maxLength={15} placeholder="06ABCDE1234F1Z5" /></Field>
              </div>
            )}
            {gst !== "regular" && <p className={NOTE}>{tr(GST_NOTE[gst])}</p>}
            <p className="text-[13px] text-muted">{tr("Change the GST type only at the start of a financial year. Past bills never change.")}</p>
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label={tr("Bill prefix")} hint={tr("Numbers go up by one and never repeat. A new prefix starts a new series.")}><Input value={f.invoicePrefix ?? ""} disabled={!edit} onChange={(e) => set("invoicePrefix", e.target.value)} maxLength={12} placeholder="INV/26-27/" /></Field>
              <Field label={tr("Next bill number")} hint={g.lastBill ? tr("The last bill was {a}.", { a: `${f.invoicePrefix ?? ""}${pad(g.lastBill.number)}${g.lastBill.customerName ? ` (${g.lastBill.customerName})` : ""}` }) : tr("No bill made yet.")}><Input inputMode="numeric" value={f.nextBill ?? String(g.nextBillNumber)} disabled={!edit} onChange={(e) => set("nextBill", e.target.value.replace(/\D/g, ""))} /></Field>
            </div>
            {gst !== "unregistered" && (
              <div className="grid gap-3.5 md:grid-cols-2">
                <Field label={tr("Parts, default HSN")} hint={tr("Used when a part has no code. Auto parts for motor vehicles is 8708.")}><Input value={invV.hsnParts} disabled={!edit} onChange={(e) => setInvEdits((x) => ({ ...x, hsnParts: e.target.value.replace(/\D/g, "").slice(0, 8) }))} /></Field>
                <Field label={tr("Labour, default SAC")} hint={tr("Used for service and labour lines. Repair and maintenance is 9987.")}><Input value={invV.sacLabour} disabled={!edit} onChange={(e) => setInvEdits((x) => ({ ...x, sacLabour: e.target.value.replace(/\D/g, "").slice(0, 8) }))} /></Field>
              </div>
            )}
            <Field label={tr("Bill terms")} hint={tr("Printed at the bottom of every bill, one point per line (up to 5). Leave empty to use the standard terms.")}><Textarea rows={4} value={f.billTerms ?? ""} disabled={!edit} onChange={(e) => set("billTerms", e.target.value.split("\n").slice(0, 5).join("\n"))} /></Field>
          </section>
          <section aria-labelledby="up-h" className={SEC}>
            <h2 id="up-h" className={H2}>{tr("Get paid")}</h2><p className={SUB}>{tr("Customers pay straight to you. KEPLIX takes ₹0 and never touches the money.")}</p>
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[220px] flex-1"><Field label={tr("UPI ID")} error={upiBad ? tr("It looks like name@bank.") : null}><Input value={f.upiId ?? ""} disabled={!money} invalid={upiBad} onChange={(e) => set("upiId", e.target.value.trim())} placeholder="sharmaauto@okicici" /></Field></div>
              {unchangedUpi && g.upiId && money && <a href={upiUri} onClick={() => setUpiOpened(true)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong bg-card px-[18px] text-[15px] font-semibold hover:bg-paper"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg>{tr("Verify with ₹1")}</a>}
              {unchangedUpi && g.upiId && !g.upiVerifiedAt && <span className="pb-3 text-sm text-ink-2">{tr("Not verified yet")}</span>}
              {unchangedUpi && g.upiVerifiedAt && <span className="pb-3 text-sm font-semibold text-ok">{tr("Verified {a}", { a: fmtDate(g.upiVerifiedAt) })}</span>}
            </div>
            {upiOpened && unchangedUpi && <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl bg-sunken p-3 text-sm"><span>{tr("Pay ₹1 to yourself in your UPI app. Did it reach you?")}</span><Button size="sm" disabled={verify.isPending} onClick={() => verify.mutate()}>{tr("Yes, mark verified")}</Button><Button size="sm" variant="ghost" onClick={() => setUpiOpened(false)}>{tr("Not yet")}</Button></div>}
            <Field label={tr("Name shown to the customer")} hint={tr("On the UPI payment screen and the pay link.")}><Input value={f.upiName ?? ""} disabled={!money} onChange={(e) => set("upiName", e.target.value)} /></Field>
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label={tr("Bank account name")}><Input value={f.bankAccountName ?? ""} disabled={!money} onChange={(e) => set("bankAccountName", e.target.value)} /></Field>
              <Field label={tr("Bank and branch")}><Input value={f.bankName ?? ""} disabled={!money} onChange={(e) => set("bankName", e.target.value)} /></Field>
              <Field label={tr("Account number")} hint={money ? undefined : tr("Only the last 4 digits are shown to you.")}><Input inputMode="numeric" value={f.bankAccountNo ?? ""} disabled={!money} onChange={(e) => set("bankAccountNo", e.target.value.replace(/\D/g, ""))} /></Field>
              <Field label="IFSC"><Input value={f.bankIfsc ?? ""} disabled={!money} onChange={(e) => set("bankIfsc", e.target.value.toUpperCase())} maxLength={11} placeholder="HDFC0001234" /></Field>
            </div>
            <div className="flex items-start justify-between gap-4 border-t border-line-soft pt-3"><div className="flex flex-col"><span className="text-[15px] font-semibold">{tr("Show bank details on bills")}</span><span className="text-[13px] text-ink-2">{tr("Prints your account name, number and IFSC at the bottom of the bill, for customers who pay by transfer.")}</span></div><Switch on={!!f.showBank} label={tr("Show bank details on bills")} disabled={!money} onChange={() => set("showBank", !f.showBank)} /></div>
            <h3 className="mt-1 text-[15px] font-semibold">{tr("Ways of paying you accept")}</h3>
            <p className="-mt-2 text-[13px] text-ink-2">{tr("Only these show when someone records a payment. At least one must stay on.")}</p>
            {MODES.map(([k, label, note]) => (
              <div key={k} className="flex items-start justify-between gap-4 border-t border-line-soft pt-3 first:border-0 first:pt-0">
                <div className="flex flex-col"><span className="text-[15px] font-semibold">{tr(label)}</span><span className="text-[13px] text-ink-2">{tr(note)}</span></div>
                <Switch on={modes[k] !== false} label={tr(label)} disabled={!money} onChange={() => setModeEdits({ ...modes, [k]: modes[k] === false })} />
              </div>
            ))}
          </section>
          <section aria-labelledby="rv-h" className={SEC}>
            <h2 id="rv-h" className={H2}>{tr("Reviews")}</h2><p className={SUB}>{tr("After a car is delivered you can send the customer a review page. Happy customers (4 or 5 stars) are sent on to your Google review link. Unhappy ones (3 or fewer) become a complaint for you to handle.")}</p>
            <Field label={tr("Google review link")} hint={tr("Open your Google Business profile, press Ask for reviews, and paste the link here.")} error={reviewBad ? tr("The link must start with https://") : null}><Input value={reviewLink} disabled={!edit} invalid={reviewBad} onChange={(e) => setReviewEdit(e.target.value)} placeholder="https://g.page/r/..." /></Field>
          </section>
          {can("staff.manage") && (
            <section aria-labelledby="st-h" className={SEC}>
              <h2 id="st-h" className={H2}>{tr("Staff rules")}</h2><p className={SUB}>{tr("Only you can see and change these.")}</p>
              <Field label={tr("Highest discount staff can give (%)")} hint={tr("Above this, the owner or manager has to approve.")} error={discBad ? tr("A whole number from 0 to 100.") : null}><Input inputMode="numeric" value={discount} invalid={discBad} onChange={(e) => setDiscEdit(e.target.value.replace(/\D/g, ""))} /></Field>
              <p className={NOTE}>{tr("Staff PINs lock for a while after 5 wrong tries. This is built in and cannot be switched off.")}</p>
            </section>
          )}
          <section aria-labelledby="br-h" className={SEC}>
            <h2 id="br-h" className={H2}>{tr("Branches")}</h2><p className={SUB}>{tr("Other workshops you run. Jobs, stock and bills are still kept per garage for now.")}</p>
            {branches.map((b) => (
              <div key={b.id} className="flex flex-col gap-3 border-t border-line-soft pt-3 first:border-0 first:pt-0">
                <div className="flex items-center justify-between gap-3"><b className="text-[15px]">{b.name || tr("Branch")}{b.main ? tr(" (main)") : ""}</b>
                  {!b.main && <label className="flex items-center gap-2 text-sm">{tr("Open")}<Switch on={b.active} label={tr("{a} open", { a: b.name })} disabled={!edit} onChange={() => upBranch(b.id, { active: !b.active })} /></label>}</div>
                <div className="grid gap-3.5 md:grid-cols-2">
                  <Field label={tr("Branch name")}><Input value={b.name} disabled={!edit} onChange={(e) => upBranch(b.id, { name: e.target.value })} /></Field>
                  <Field label={tr("Phone")}><Input inputMode="tel" value={b.phone} disabled={!edit} onChange={(e) => upBranch(b.id, { phone: e.target.value })} /></Field>
                  <Field label={tr("Address")}><Input value={b.address} disabled={!edit} onChange={(e) => upBranch(b.id, { address: e.target.value })} /></Field>
                  <Field label={tr("Manager")} hint={tr("Name only. Add the person under Team.")}><Input value={b.manager} disabled={!edit} onChange={(e) => upBranch(b.id, { manager: e.target.value })} /></Field>
                  <Field label="GSTIN" hint={tr("Same as above only if your CA registered both as one place of business.")}><Input value={b.gstin} maxLength={15} disabled={!edit} onChange={(e) => upBranch(b.id, { gstin: e.target.value.toUpperCase() })} /></Field>
                </div>
              </div>
            ))}
            {edit && <Button variant="ghost" className="w-fit" onClick={addBranch}>{tr("Add a branch")}</Button>}
          </section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <section className={SEC}>
            <h2 className={H2}>{tr("Bill header and footer")}</h2>
            <div className="flex flex-col gap-1 rounded-xl border border-line-strong bg-paper p-4 text-sm">
              {logo && <img src={logo} alt="" className="mb-1 h-10 w-10 object-contain" />}
              <span className="text-[15px] font-bold">{f.name}</span>
              {f.address && <span className="text-ink-2">{f.address}{f.city ? `, ${f.city}` : ""}</span>}
              <span className="text-ink-2">{gst === "unregistered" ? tr("Unregistered") : f.gstin ? `GSTIN ${f.gstin}` : tr("GSTIN not added yet")} · {tr(GST_PREVIEW[gst])}</span>
              <span className="font-mono text-[13px]">{f.invoicePrefix ?? ""}{pad(nextNo || 1)}</span>
              {f.upiId && <span>{tr("Pay by UPI: {a}", { a: f.upiId })}</span>}
            </div>
          </section>
          <section className="rounded-2xl border border-line bg-card p-[18px] text-sm text-ink-2">
            {edit ? tr("You can change details, tax and branches.") : tr("You can look at this page but not change the details.")}{" "}
            {money ? tr("You can change UPI and bank details.") : tr("UPI and bank details are changed by the owner.")} {tr("Every change is saved in the")} {can("audit.view") ? <Link href="/app/audit" className="font-semibold underline">{tr("audit log")}</Link> : tr("audit log")}.
          </section>
        </aside>
      </div>
    </div>
  );
}
