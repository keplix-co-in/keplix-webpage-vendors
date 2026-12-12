"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { teamApi } from "@/lib/team";
import { Field, Input, Select, Textarea } from "@/components/ui";
import { FOOT, H2, Row, SEC, SUB, SettingsPage, useSection } from "@/components/settingsKit";

interface V { resetEveryFy: boolean; hsnParts: string; sacLabour: string; defaultGstRate: number; printSize: string; showUpiQr: boolean; showBank: boolean; showRejected: boolean; terms: string[] }

/** Invoice settings: GST type and numbering live on Garage profile; HSN/SAC defaults, print look and terms are saved here. */
export default function InvoiceSettings() {
  const s = useSection<V>("invoice"); const { v, set, canEdit } = s;
  const g = useQuery({ queryKey: ["garage-profile"], queryFn: teamApi.garage });
  const pad = (n: number) => String(n).padStart(4, "0");
  const gg = g.data; const gst = gg?.gstType ?? "unregistered";
  return (
    <SettingsPage s={s} title="Invoice settings" subtitle="How your bills are named, numbered and printed." need="View invoice settings"
      foot="Change the GST type only at the start of a financial year. Past bills never change. Only the owner can edit this page.">
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <section className={SEC}><h2 className={H2}>GST type</h2><p className={SUB}>Pick what your garage is registered as. The bill name and tax lines change to match.</p>
            <span className="text-[15px]">{gst === "regular" ? "Regular GST" : gst === "composition" ? "Composition" : "Unregistered"} · your bills will be called <b>{gst === "unregistered" ? "Bill of supply" : "Tax invoice"}</b>.</span>
            <Link href="/app/settings/garage" className="w-fit text-sm font-semibold underline">Change it on Garage profile</Link></section>
          <section className={SEC}><h2 className={H2}>Invoice numbers</h2><p className={SUB}>Numbers go up by one and never repeat. Changing the prefix starts a new series.</p>
            <div className="grid gap-3.5 md:grid-cols-2"><Field label="Prefix" hint="Financial year is part of the prefix."><Input value={gg?.invoicePrefix ?? ""} disabled /></Field><Field label="Next number" hint={gg?.lastBill ? `Cannot be lower than the last bill (${pad(gg.lastBill.number)}).` : "No bill made yet."}><Input value={gg?.nextBillNumber ?? ""} disabled /></Field></div>
            {gg?.lastBill && <span className={FOOT}>Last bill: {gg.invoicePrefix ?? ""}{pad(gg.lastBill.number)}{gg.lastBill.customerName ? ` (${gg.lastBill.customerName})` : ""}.</span>}
            <Link href="/app/settings/garage" className="w-fit text-sm font-semibold underline">Edit prefix and next number on Garage profile</Link>
            <Row title="Start again from 0001 every 1 April" note="New financial year, new series. Old bills keep their numbers." on={v.resetEveryFy} disabled={!canEdit} onChange={(x) => set("resetEveryFy", x)} /></section>
          <section className={SEC}><h2 className={H2}>HSN and SAC defaults</h2><p className={SUB}>Used when you add a part or a service without a code. You can change it on each line.</p>
            <div className="grid gap-3.5 md:grid-cols-3"><Field label="Parts, default HSN" hint="Auto parts for motor vehicles."><Input value={v.hsnParts} disabled={!canEdit} onChange={(e) => set("hsnParts", e.target.value.replace(/\D/g, "").slice(0, 8))} /></Field><Field label="Labour, default SAC" hint="Maintenance and repair services."><Input value={v.sacLabour} disabled={!canEdit} onChange={(e) => set("sacLabour", e.target.value.replace(/\D/g, "").slice(0, 8))} /></Field><Field label="Default GST rate" hint="Change per item in the catalogue."><Select value={String(v.defaultGstRate)} disabled={!canEdit} onChange={(e) => set("defaultGstRate", Number(e.target.value))}>{[0, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}%</option>)}</Select></Field></div></section>
          <section className={SEC}><h2 className={H2}>Look of the bill</h2><p className={SUB}>Logo, signature, paper size and what prints.</p>
            <span className="text-sm text-ink-2">Logo: set on <Link href="/app/settings/garage" className="font-semibold underline">Garage profile</Link> (garage logo, square).</span>
            <Field label="Print size" hint="Pick the printer you use at the counter. 80 mm is for the thermal roll."><Select value={v.printSize} disabled={!canEdit} onChange={(e) => set("printSize", e.target.value)}><option value="a4">A4 invoice</option><option value="a5">A5 half page</option><option value="80mm">80 mm receipt</option></Select></Field>
            <Row title="Show UPI QR on the bill" note={`Customer scans and pays to ${gg?.upiId ?? "your UPI ID"}. KEPLIX takes ₹0.`} on={v.showUpiQr} disabled={!canEdit} onChange={(x) => set("showUpiQr", x)} />
            <Row title="Show bank details in the footer" on={v.showBank} disabled={!canEdit} onChange={(x) => set("showBank", x)} />
            <Row title="Show rejected lines as a note" note="Off by default. Only accepted work is printed." on={v.showRejected} disabled={!canEdit} onChange={(x) => set("showRejected", x)} /></section>
          <section className={SEC}><h2 className={H2}>Bill terms</h2><p className={SUB}>Short lines at the bottom of every bill.</p>
            <Field label="Terms" hint={`Up to 5 lines. ${v.terms.length} used.`}><Textarea rows={5} value={v.terms.join("\n")} disabled={!canEdit} onChange={(e) => set("terms", e.target.value.split("\n").slice(0, 5))} /></Field></section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5"><section className={SEC}><h2 className={H2}>Bill preview</h2>
          <div className="flex flex-col gap-1 rounded-xl border border-line-strong bg-paper p-4 text-sm"><b className="text-[15px]">{gg?.name}</b>{gg?.address && <span className="text-ink-2">{gg.address}</span>}<span className="text-ink-2">{gst === "unregistered" ? "Unregistered" : gg?.gstin ? `GSTIN ${gg.gstin}` : "GSTIN not added yet"}</span><b>{gst === "unregistered" ? "Bill of supply" : "Tax invoice"}</b><span className="font-mono text-[13px]">{gg?.invoicePrefix ?? ""}{pad(gg?.nextBillNumber ?? 1)}</span><span className="text-ink-2">Part · HSN {v.hsnParts}</span><span className="text-ink-2">Labour · SAC {v.sacLabour}</span>{v.showUpiQr && gg?.upiId && <span>Scan to pay {gg.upiId}</span>}{v.terms[0] && <span className="text-[13px] text-muted">{v.terms[0]}</span>}</div></section></aside>
      </div>
    </SettingsPage>
  );
}
