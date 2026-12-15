"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { teamApi, type GarageProfile } from "@/lib/team";
import { useCan, useMe } from "@/hooks/useMe";
import { shrink } from "@/components/steps";
import { fmtDate } from "@/lib/dates";
import { Button, ErrorNote, ErrorState, Field, Input, Loading, NoAccess, PageHeader, Textarea, ViewOnly } from "@/components/ui";

const SEC = "flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]";
const H2 = "font-sans text-[17px] font-[650]";
const SUB = "-mt-2 text-[13px] text-ink-2";
type Form = Partial<GarageProfile> & { nextBill?: string };
const GST: { v: NonNullable<GarageProfile["gstType"]>; name: string; note: string }[] = [
  { v: "regular", name: "Regular", note: "Charge CGST + SGST or IGST. Claim input credit." },
  { v: "composition", name: "Composition", note: "Flat low tax. No tax line on bills." },
  { v: "unregistered", name: "Unregistered", note: "Below the limit. No GSTIN." },
];
const GST_NOTE = { composition: "Composition dealers cannot charge GST on bills. Bills say “Bill of supply, composition taxable person”.", unregistered: "No GST is charged. Bills are plain receipts without a GSTIN." };
const GST_PREVIEW = { regular: "Tax invoice", composition: "Bill of supply (composition)", unregistered: "Receipt" };
const pad = (n: number) => String(n).padStart(4, "0");
const same = (a: unknown, b: unknown) => (a ?? null) === (b ?? null);

/** Garage profile: details, GST, invoice numbers, UPI and bank, hours and languages, bill terms, bill footer preview. */
export default function GarageSettings() {
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["garage-profile"], queryFn: teamApi.garage, enabled: can("garage.view") });
  const [edits, setEdits] = useState<Form>({});
  const [upiOpened, setUpiOpened] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const g = q.data;
  const f: Form = { ...g, ...edits };
  const after = () => { void qc.invalidateQueries({ queryKey: ["garage-profile"] }); void qc.invalidateQueries({ queryKey: ["garage"] }); void qc.invalidateQueries({ queryKey: ["me"] }); };
  const save = useMutation({
    mutationFn: () => {
      const body: Record<string, unknown> = {};
      const keys = ["name", "phone", "address", "gstType", "placeOfSupply", "invoicePrefix", "upiId", "upiName", "bankAccountName", "bankName", "bankIfsc", "showBank", "hoursOpen", "hoursClosed", "billTerms", "gstin", "bankAccountNo", "logoDataUrl"] as const;
      for (const k of keys) if (k in edits) body[k] = typeof edits[k] === "string" && (edits[k] as string).trim() === "" && !["name", "phone", "gstType"].includes(k) ? null : edits[k];
      if (edits.languages) body.languages = edits.languages;
      if (edits.nextBill !== undefined && Number(edits.nextBill) !== g!.nextBillNumber) body.nextBillNumber = Number(edits.nextBill);
      return teamApi.patchGarage(body);
    },
    onSuccess: () => { setEdits({}); setErr(null); after(); },
  });
  const verify = useMutation({ mutationFn: () => teamApi.patchGarage({ upiVerified: true }), onSuccess: () => { setUpiOpened(false); after(); } });
  if (!can("garage.view")) return <NoAccess need="Edit garage profile" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (!g) return <ErrorState what="the garage profile" error={q.error} onRetry={() => q.refetch()} />;
  const ro = !can("garage.edit");
  const dirty = Object.keys(edits).length > 0;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setEdits((e) => ({ ...e, [k]: v }));
  const logo = f.logoDataUrl || null;
  const gst = f.gstType ?? "unregistered";
  const langs = f.languages ?? ["en"];
  const nextNo = Number(f.nextBill ?? g.nextBillNumber);
  const gstinBad = !!f.gstin && !/^[0-9A-Z]{15}$/.test(f.gstin.toUpperCase());
  const upiBad = !!f.upiId && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(f.upiId);
  const unchangedUpi = same(f.upiId, g.upiId);
  const submit = () => { if (gstinBad) return setErr("GSTIN must be 15 characters."); if (upiBad) return setErr("That UPI ID does not look right. It looks like name@bank."); setErr(null); save.mutate(); };
  const upiUri = f.upiId ? `upi://pay?pa=${encodeURIComponent(f.upiId)}&pn=${encodeURIComponent(f.upiName || f.name || "Garage")}&am=1&cu=INR&tn=${encodeURIComponent("KEPLIX check")}` : "#";
  const radio = (v: (typeof GST)[number]) => { const on = gst === v.v; return (
    <label key={v.v} className={`flex cursor-pointer items-start gap-3 rounded-xl p-3.5 ${on ? "border-2 border-ink bg-paper" : "border border-line-strong bg-white"}`}>
      <input type="radio" name="gst" checked={on} disabled={ro} onChange={() => set("gstType", v.v)} className="mt-1" />
      <span className="flex flex-col"><span className="text-[15px] font-semibold">{v.name}</span><span className="text-sm text-ink-2">{v.note}</span></span>
    </label>); };
  const lang = (code: "en" | "hi", label: string) => <label key={code} className="flex min-h-11 items-center gap-2 text-[15px]"><input type="checkbox" disabled={ro} checked={langs.includes(code)} onChange={(e) => { const n = e.target.checked ? [...langs, code] : langs.filter((x) => x !== code); if (n.length) set("languages", n); }} />{label}</label>;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Garage profile" subtitle="Name, GST, bill numbers and where your money goes.">
        {ro && <ViewOnly />}
        {!ro && <><Button variant="ghost" disabled={!dirty} onClick={() => { setEdits({}); setErr(null); }}>Cancel</Button>
          <Button disabled={!dirty || save.isPending} onClick={submit}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12l5 5 9-10" /></svg>{save.isPending ? "Saving…" : "Save changes"}</Button></>}
      </PageHeader>
      <ErrorNote error={save.error ?? verify.error} />
      {err && <p role="alert" className="rounded-xl bg-bad-soft p-3 text-sm text-bad-ink">{err}</p>}
      {save.isSuccess && !dirty && <p role="status" className="rounded-xl bg-[#d8f3e1] p-3 text-sm font-semibold text-[#135c32]">Saved. The change is in the audit log.</p>}
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <section aria-labelledby="gd-h" className={SEC}>
            <h2 id="gd-h" className={H2}>Garage details</h2><p className={SUB}>Printed on every bill and estimate.</p>
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line-strong bg-sunken text-sm font-bold text-muted">{logo ? <img src={logo} alt="Garage logo" className="h-full w-full object-contain" /> : "Logo"}</div>
              <div className="flex flex-col gap-1">
                <span className="text-[13px] font-semibold">Garage logo, square</span>
                <span className="text-[13px] text-muted">PNG or JPG, up to 2 MB</span>
                {!ro && <div className="flex gap-2"><label className="cursor-pointer text-sm font-semibold underline">{logo ? "Change" : "Upload"}<input type="file" accept="image/png,image/jpeg" hidden onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; if (file.size > 2 * 1024 * 1024) { setErr("Logo must be 2 MB or smaller."); return; } set("logoDataUrl", await shrink(file, 240)); }} /></label>{logo && <button type="button" className="text-sm font-semibold underline" onClick={() => set("logoDataUrl", "")}>Remove</button>}</div>}
              </div>
            </div>
            <Field label="Garage name"><Input value={f.name ?? ""} disabled={ro} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Garage phone" hint="Shown on bills. Customers can call this number."><Input inputMode="tel" value={f.phone ?? ""} disabled={ro} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Address"><Input value={f.address ?? ""} disabled={ro} onChange={(e) => set("address", e.target.value)} placeholder="Plot 21, Sector 14, Gurugram, Haryana 122001" /></Field>
          </section>
          <section aria-labelledby="gs-h" className={SEC}>
            <h2 id="gs-h" className={H2}>GST</h2><p className={SUB}>Pick what your garage is registered as. Bills change to match.</p>
            <div role="radiogroup" aria-label="GST type" className="flex flex-col gap-2.5">{GST.map(radio)}</div>
            {gst !== "unregistered" && (
              <div className="grid gap-3.5 md:grid-cols-2">
                <Field label="GSTIN" hint="15 characters. We check the format when you save." error={gstinBad ? "GSTIN must be 15 characters." : null}><Input value={f.gstin ?? ""} disabled={ro} invalid={gstinBad} onChange={(e) => set("gstin", e.target.value.toUpperCase())} maxLength={15} placeholder="06ABCDE1234F1Z5" /></Field>
                <Field label="Place of supply" hint="Decides CGST + SGST or IGST on each bill."><Input value={f.placeOfSupply ?? ""} disabled={ro} onChange={(e) => set("placeOfSupply", e.target.value)} placeholder="Haryana (06)" /></Field>
              </div>
            )}
            {gst !== "regular" && <p className="rounded-xl bg-sunken p-3 text-sm text-ink-2">{GST_NOTE[gst]}</p>}
          </section>
          <section aria-labelledby="in-h" className={SEC}>
            <h2 id="in-h" className={H2}>Invoice numbers</h2><p className={SUB}>Numbers go up by one and never repeat. Changing the prefix starts a new series.</p>
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label="Prefix"><Input value={f.invoicePrefix ?? ""} disabled={ro} onChange={(e) => set("invoicePrefix", e.target.value)} maxLength={12} placeholder="INV/26-27/" /></Field>
              <Field label="Next bill number" hint={g.lastBill ? `The last bill was ${f.invoicePrefix ?? ""}${pad(g.lastBill.number)}${g.lastBill.customerName ? ` (${g.lastBill.customerName})` : ""}.` : "No bill made yet."}><Input inputMode="numeric" value={f.nextBill ?? String(g.nextBillNumber)} disabled={ro} onChange={(e) => set("nextBill", e.target.value.replace(/\D/g, ""))} /></Field>
            </div>
          </section>
          <section aria-labelledby="up-h" className={SEC}>
            <h2 id="up-h" className={H2}>UPI and bank</h2><p className={SUB}>Customers pay straight to you. KEPLIX takes ₹0.</p>
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[220px] flex-1"><Field label="UPI ID" error={upiBad ? "It looks like name@bank." : null}><Input value={f.upiId ?? ""} disabled={ro} invalid={upiBad} onChange={(e) => set("upiId", e.target.value.trim())} placeholder="sharmaauto@okicici" /></Field></div>
              {unchangedUpi && g.upiId && !ro && <a href={upiUri} onClick={() => setUpiOpened(true)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong bg-card px-[18px] text-[15px] font-semibold hover:bg-paper"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg>Verify with ₹1</a>}
              {unchangedUpi && g.upiVerifiedAt && <span className="pb-3 text-sm font-semibold text-ok">Verified {fmtDate(g.upiVerifiedAt)}</span>}
            </div>
            {upiOpened && unchangedUpi && <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl bg-sunken p-3 text-sm"><span>Pay ₹1 to yourself in your UPI app. Did it reach you?</span><Button size="sm" disabled={verify.isPending} onClick={() => verify.mutate()}>Yes, mark verified</Button><Button size="sm" variant="ghost" onClick={() => setUpiOpened(false)}>Not yet</Button></div>}
            <Field label="UPI name (shown to the customer)"><Input value={f.upiName ?? ""} disabled={ro} onChange={(e) => set("upiName", e.target.value)} /></Field>
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label="Account name"><Input value={f.bankAccountName ?? ""} disabled={ro} onChange={(e) => set("bankAccountName", e.target.value)} /></Field>
              <Field label="Bank and branch"><Input value={f.bankName ?? ""} disabled={ro} onChange={(e) => set("bankName", e.target.value)} /></Field>
              <Field label="Account number"><Input inputMode="numeric" value={f.bankAccountNo ?? ""} disabled={ro} onChange={(e) => set("bankAccountNo", e.target.value.replace(/\D/g, ""))} /></Field>
              <Field label="IFSC"><Input value={f.bankIfsc ?? ""} disabled={ro} onChange={(e) => set("bankIfsc", e.target.value.toUpperCase())} maxLength={11} placeholder="HDFC0001234" /></Field>
            </div>
            <label className="flex min-h-11 items-center gap-2 text-[15px]"><input type="checkbox" disabled={ro} checked={!!f.showBank} onChange={(e) => set("showBank", e.target.checked)} />Show bank details on bills</label>
            <span className="text-[13px] text-muted">Tick the box to print bank details in the bill footer.</span>
          </section>
          <section aria-labelledby="wh-h" className={SEC}>
            <h2 id="wh-h" className={H2}>Working hours and languages</h2><p className={SUB}>Used in WhatsApp replies and on your customer pages.</p>
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label="Open"><Input value={f.hoursOpen ?? ""} disabled={ro} onChange={(e) => set("hoursOpen", e.target.value)} placeholder="Mon to Sat, 9:00 am to 7:00 pm" /></Field>
              <Field label="Closed"><Input value={f.hoursClosed ?? ""} disabled={ro} onChange={(e) => set("hoursClosed", e.target.value)} placeholder="Sunday" /></Field>
            </div>
            <div className="flex flex-wrap gap-5">{lang("en", "English")}{lang("hi", "हिंदी")}</div>
            <span className="text-[13px] text-muted">Customers get messages in the language set on their profile.</span>
          </section>
          <section aria-labelledby="bt-h" className={SEC}>
            <h2 id="bt-h" className={H2}>Bill terms</h2><p className={SUB}>Short lines at the bottom of every bill.</p>
            <Field label="Terms"><Textarea rows={4} value={f.billTerms ?? ""} disabled={ro} onChange={(e) => set("billTerms", e.target.value)} /></Field>
          </section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <section className={SEC}>
            <h2 className={H2}>Bill footer preview</h2>
            <div className="flex flex-col gap-1 rounded-xl border border-line-strong bg-paper p-4 text-sm">
              {logo && <img src={logo} alt="" className="mb-1 h-10 w-10 object-contain" />}
              <span className="text-[15px] font-bold">{f.name}</span>
              {f.address && <span className="text-ink-2">{f.address}</span>}
              <span className="text-ink-2">{gst === "unregistered" ? "Unregistered" : f.gstin ? `GSTIN ${f.gstin}` : "GSTIN not added yet"} · {GST_PREVIEW[gst]}</span>
              <span className="font-mono text-[13px]">{f.invoicePrefix ?? ""}{pad(nextNo || 1)}</span>
              {f.upiId && <span>Pay by UPI: {f.upiId}</span>}
              {f.showBank && f.bankName && <span className="text-ink-2">{f.bankAccountName} · {f.bankName}{f.bankIfsc ? ` · ${f.bankIfsc}` : ""}</span>}
              {f.billTerms && <span className="whitespace-pre-line text-[13px] text-muted">{f.billTerms.split("\n")[0]}</span>}
            </div>
          </section>
          <section className="rounded-2xl border border-line bg-card p-[18px] text-sm text-ink-2">Only the owner can edit these. Every change is saved in the {can("audit.view") ? <Link href="/app/audit" className="font-semibold underline">audit log</Link> : "audit log"}.</section>
        </aside>
      </div>
    </div>
  );
}
