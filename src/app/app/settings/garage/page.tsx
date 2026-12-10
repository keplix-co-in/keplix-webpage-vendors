"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Garage } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { Button, ErrorNote, ErrorState, Field, Input, LinkButton, Loading, NoAccess, PageHeader, ViewOnly } from "@/components/ui";

const SEC = "flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]";
const GST: { v: NonNullable<Garage["gstType"]>; name: string; note: string }[] = [
  { v: "regular", name: "Regular", note: "Charge CGST + SGST or IGST. Claim input credit." },
  { v: "composition", name: "Composition", note: "Flat low tax. No tax line on bills." },
  { v: "unregistered", name: "Unregistered", note: "Below the limit. No GSTIN." },
];
const GST_NOTE = { composition: "Composition dealers cannot charge GST on bills.", unregistered: "No GST is charged. Bills are plain receipts without a GSTIN." };
const GST_PREVIEW = { regular: "Tax invoice", composition: "Bill of supply (composition)", unregistered: "Receipt" };

export default function GarageSettings() {
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["garage"], queryFn: api.garage, enabled: can("garage.view") });
  const [edits, setEdits] = useState<Partial<Garage>>({});
  const f: Partial<Garage> = { ...q.data, ...edits };
  const save = useMutation({
    mutationFn: () => api.updateGarage({ name: f.name, phone: f.phone, city: f.city, gstType: f.gstType, gstin: f.gstin || null, upiId: f.upiId || null, upiName: f.upiName || null }),
    onSuccess: () => { setEdits({}); void qc.invalidateQueries({ queryKey: ["garage"] }); void qc.invalidateQueries({ queryKey: ["me"] }); },
  });
  if (!can("garage.view")) return <NoAccess need="Edit garage profile" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorState what="the garage profile" error={q.error} onRetry={() => q.refetch()} />;
  const ro = !can("garage.edit");
  const set = (k: keyof Garage) => (e: React.ChangeEvent<HTMLInputElement>) => setEdits({ ...edits, [k]: e.target.value });
  const gst = f.gstType ?? "unregistered";
  const dirty = Object.keys(edits).length > 0;
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="flex flex-col gap-6">
      <PageHeader title="Garage profile" subtitle="Name, GST and where your money goes.">
        {ro && <ViewOnly />}
        {!ro && <><Button variant="ghost" onClick={() => setEdits({})} disabled={!dirty}>Cancel</Button><Button type="submit" disabled={!dirty || save.isPending}>Save changes</Button></>}
      </PageHeader>
      <ErrorNote error={save.error} />
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <section aria-labelledby="gd-h" className={SEC}>
            <div><h2 id="gd-h" className="font-sans text-[17px] font-[650]">Garage details</h2><span className="text-[13px] text-ink-2">Printed on every bill and estimate.</span></div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field label="Garage name"><Input disabled={ro} required value={f.name ?? ""} onChange={set("name")} /></Field>
              <Field label="Garage phone" hint="Shown on bills. Customers can call this number."><Input disabled={ro} value={f.phone ?? ""} onChange={set("phone")} /></Field>
            </div>
            <Field label="City"><Input disabled={ro} value={f.city ?? ""} onChange={set("city")} /></Field>
          </section>
          <section aria-labelledby="gs-h" className={SEC}>
            <div><h2 id="gs-h" className="font-sans text-[17px] font-[650]">GST</h2><span className="text-[13px] text-ink-2">Pick what your garage is registered as. Bills change to match.</span></div>
            <div role="radiogroup" aria-label="GST type" className="grid gap-2.5 sm:grid-cols-3">
              {GST.map((g) => (
                <label key={g.v} className={`flex min-h-11 cursor-pointer items-start gap-2.5 rounded-xl border p-3 ${gst === g.v ? "border-ink bg-paper" : "border-line-strong bg-white"}`}>
                  <input type="radio" name="gst" className="mt-1 h-5 w-5 accent-ink" checked={gst === g.v} disabled={ro} onChange={() => setEdits({ ...edits, gstType: g.v })} />
                  <span className="flex flex-col"><span className="text-[15px] font-semibold">{g.name}</span><span className="text-[13px] text-ink-2">{g.note}</span></span>
                </label>
              ))}
            </div>
            {gst !== "unregistered" && <Field label="GSTIN" hint="15 characters. We check the format when you save."><Input disabled={ro} maxLength={15} value={f.gstin ?? ""} onChange={set("gstin")} className="font-mono" /></Field>}
            {gst !== "regular" && <p className="text-sm text-ink-2">{GST_NOTE[gst]}</p>}
          </section>
          <section aria-labelledby="up-h" className={SEC}>
            <div><h2 id="up-h" className="font-sans text-[17px] font-[650]">UPI</h2><span className="text-[13px] text-ink-2">Customers pay straight to you. Garage OS takes ₹0.</span></div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field label="UPI ID"><Input disabled={ro} value={f.upiId ?? ""} onChange={set("upiId")} className="font-mono" placeholder="name@bank" /></Field>
              <Field label="Account name" hint="Shown to the customer when they pay."><Input disabled={ro} value={f.upiName ?? ""} onChange={set("upiName")} /></Field>
            </div>
          </section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <section aria-labelledby="pv-h" className={SEC}>
            <h2 id="pv-h" className="font-sans text-[17px] font-[650]">Bill footer preview</h2>
            <div className="flex flex-col gap-1 rounded-xl border border-line-soft bg-paper p-3.5 text-[13px]">
              <span className="text-[15px] font-bold">{f.name || "Garage name"}</span>
              {f.city && <span className="text-ink-2">{f.city}</span>}
              <span className="text-ink-2">{[gst !== "unregistered" && f.gstin ? `GSTIN ${f.gstin}` : gst === "unregistered" ? "Unregistered" : "", GST_PREVIEW[gst]].filter(Boolean).join(" · ")}</span>
              {f.upiId && <span className="text-ink-2">Pay by UPI: {f.upiId}</span>}
            </div>
          </section>
          <section className="rounded-2xl border border-line bg-card p-[18px] text-sm text-ink-2">Only the owner can edit these. Every change is saved in the {can("audit.view") ? <Link href="/app/audit" className="font-semibold underline">audit log</Link> : "audit log"}.</section>
        </aside>
      </div>
    </form>
  );
}
