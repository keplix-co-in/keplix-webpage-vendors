"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote } from "@/components/ui";
import { ALink, Btn, FIELD_GRID, FIELD_INPUT, FormSection, LField, NoAccess, Page, TitleBlock } from "@/components/work";
import { Back } from "@/components/work/crm";
import { normalizePlate } from "@/lib/plate";

/** Add customer: phone first (we look for a copy), then who, area, extras, consent, first vehicle. */
export default function NewCustomer() {
  const can = useCan(); const { data: me } = useMe(); const r = useRouter();
  const [f, setF] = useState({ type: "person" as "person" | "company", companyName: "", gstin: "", contactName: "", contactPhone: "", phone: "", name: "", language: "Hindi", area: "", street: "", city: "", state: "", pincode: "", src: "", tags: "", consent: false, plate: "", make: "", model: "" });
  const digits = f.phone.replace(/\D/g, "").slice(-10);
  const dup = useQuery({ queryKey: ["customers", "dup", digits], queryFn: () => apiE.customerList({ q: digits }), enabled: digits.length === 10 && can("customers.phone") });
  const same = dup.data?.customers.find((c) => (c.phone ?? "").replace(/\D/g, "").slice(-10) === digits);
  const [next, setNext] = useState<"customer" | "job">("customer");
  const save = useMutation({
    mutationFn: async () => {
      const notes = [f.src && `Found us: ${f.src}`, f.tags && `Tags: ${f.tags}`].filter(Boolean).join(". ") || undefined;
      const co = f.type === "company";
      const c = await api.addCustomer({ name: f.name.trim(), phone: digits, notes, ...(f.street.trim() ? { street: f.street.trim() } : {}), ...(f.city.trim() ? { city: f.city.trim() } : {}), ...(f.state.trim() ? { state: f.state.trim() } : {}), ...(f.pincode ? { pincode: f.pincode } : {}), ...(co ? { type: "company" as const, companyName: f.companyName.trim(), ...(f.gstin.trim() ? { gstin: f.gstin.trim().toUpperCase() } : {}), ...(f.contactName.trim() ? { contactName: f.contactName.trim() } : {}), ...(f.contactPhone.replace(/\D/g, "").length === 10 ? { contactPhone: f.contactPhone.replace(/\D/g, "") } : {}) } : {}) });
      await apiE.patchCustomer(c.id, { language: f.language, area: f.area || null, whatsappOk: f.consent });
      if (f.plate) await api.addVehicle(c.id, { plate: normalizePlate(f.plate), make: f.make || undefined, model: f.model || undefined });
      return c;
    },
    onSuccess: (c) => r.push(next === "job" ? `/app/jobs/new?customerId=${c.id}` : `/app/customers/${c.id}`),
  });
  if (!can("customers.edit")) return <Page><NoAccess need="Add customers" role={me?.role.name} person={me?.user.name} /></Page>;
  const bad = digits.length !== 10 || f.name.trim().length < 2 || !!same || (f.type === "company" && f.companyName.trim().length < 2) || (f.pincode !== "" && f.pincode.length !== 6) || (f.gstin.trim() !== "" && !/^\d{2}[A-Za-z]{5}\d{4}[A-Za-z][A-Za-z\d]Z[A-Za-z\d]$/.test(f.gstin.trim()));
  return (
    <Page>
      <Back href="/app/customers">Customers</Back>
      <TitleBlock title="Add customer" subtitle="Phone number first. We look for a copy before you type the rest." />
      <div className="flex flex-wrap items-start gap-6">
      <form className="flex min-w-0 flex-[999_1_620px] flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (!bad) save.mutate(); }}>
        <FormSection title="Phone number">
          <LField id="c-phone" label="Mobile number" hint="Reminders, estimates and bills go to this number. Type 10 digits."><input id="c-phone" type="tel" inputMode="numeric" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="98XXX XXXXX" className={FIELD_INPUT} /></LField>
          {same && <div role="alert" className="rounded-xl bg-[#fdf0c8] p-3 text-sm text-[#7a4b05]"><b>This number is already saved as {same.name}.</b> Open the record instead of adding a copy. <Link href={`/app/customers/${same.id}`} className="font-semibold">Open {same.name}</Link></div>}
        </FormSection>
        <FormSection title="Person or company?">
          <div role="group" aria-label="Customer type" className="flex gap-2">{(["person", "company"] as const).map((t) => <button key={t} type="button" aria-pressed={f.type === t} onClick={() => setF({ ...f, type: t })} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${f.type === t ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{t === "person" ? "Person" : "Company"}</button>)}</div>
          {f.type === "company" && (
            <div className={FIELD_GRID}>
              <LField id="c-co" label="Company name"><input id="c-co" value={f.companyName} onChange={(e) => setF({ ...f, companyName: e.target.value })} className={FIELD_INPUT} /></LField>
              <LField id="c-gst" label="GSTIN" hint="Optional. 15 characters, for GST bills."><input id="c-gst" value={f.gstin} onChange={(e) => setF({ ...f, gstin: e.target.value })} className={`${FIELD_INPUT} uppercase`} /></LField>
              <LField id="c-cn" label="Contact person" hint="Optional. Who brings the vehicles."><input id="c-cn" value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} className={FIELD_INPUT} /></LField>
              <LField id="c-cp" label="Contact person's number" hint="Optional."><input id="c-cp" type="tel" inputMode="numeric" value={f.contactPhone} onChange={(e) => setF({ ...f, contactPhone: e.target.value })} className={FIELD_INPUT} /></LField>
            </div>
          )}
          <div className={FIELD_GRID}>
            <LField id="c-name" label={f.type === "company" ? "Owner or main contact name" : "Name"}><input id="c-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Full name" className={FIELD_INPUT} /></LField>
            <LField id="c-lang" label="Language for messages" hint="Hindi or English. Messages go in this language."><select id="c-lang" value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })} className={FIELD_INPUT}><option>Hindi</option><option>English</option></select></LField>
          </div>
        </FormSection>
        <FormSection title="Address" hint="Optional for walk-ins.">
          <LField id="c-street" label="Street and area" hint="Needed for GST bills above ₹50,000."><input id="c-street" value={f.street} onChange={(e) => setF({ ...f, street: e.target.value })} className={FIELD_INPUT} /></LField>
          <div className={FIELD_GRID}>
            <LField id="c-city" label="City"><input id="c-city" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} className={FIELD_INPUT} /></LField>
            <LField id="c-state" label="State" hint="Decides CGST+SGST or IGST on bills."><input id="c-state" value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })} className={FIELD_INPUT} /></LField>
            <LField id="c-pin" label="Pincode"><input id="c-pin" inputMode="numeric" maxLength={6} value={f.pincode} onChange={(e) => setF({ ...f, pincode: e.target.value.replace(/\D/g, "") })} className={FIELD_INPUT} /></LField>
          </div>
          <LField id="c-area" label="Area"><input id="c-area" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} placeholder="Sector 14" className={FIELD_INPUT} /></LField>
        </FormSection>
        <FormSection title="Extra details">
          <div className={FIELD_GRID}>
            <LField id="c-src" label="How did they find us"><input id="c-src" value={f.src} onChange={(e) => setF({ ...f, src: e.target.value })} placeholder="Walk-in, Google, friend..." className={FIELD_INPUT} /></LField>
            <LField id="c-tags" label="Tags" hint="For example: Taxi, SUV owner, Regular. Used in Customer groups."><input id="c-tags" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} className={FIELD_INPUT} /></LField>
          </div>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-5" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} /><span><b>Customer agreed to get messages from us.</b><br />Job updates are always sent. Offers and reminders go only if this is ticked.</span></label>
        </FormSection>
        <FormSection title="Vehicle" hint="Add the first vehicle now, or do it later from the job card. Full details such as VIN and insurance are on the vehicle form.">
          <div className={FIELD_GRID}>
            <LField id="c-plate" label="Number plate"><input id="c-plate" value={f.plate} onChange={(e) => setF({ ...f, plate: e.target.value })} placeholder="HR 26 EB 1092" className={FIELD_INPUT} /></LField>
            <LField id="c-make" label="Make"><input id="c-make" value={f.make} onChange={(e) => setF({ ...f, make: e.target.value })} className={FIELD_INPUT} /></LField>
            <LField id="c-model" label="Model"><input id="c-model" value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} className={FIELD_INPUT} /></LField>
          </div>
          <div><ALink href="/app/vehicles/new">Open full vehicle form</ALink></div>
        </FormSection>
        <ErrorNote error={save.error} />
        <div className="flex flex-wrap gap-3"><Btn type="submit" disabled={save.isPending || bad} onClick={() => setNext("customer")}>Save customer</Btn>{can("jobs.create") && <Btn type="submit" kind="secondary" disabled={save.isPending || bad} onClick={() => setNext("job")}>Save and open a job card</Btn>}<Link href="/app/customers" className="inline-flex min-h-11 items-center px-3 font-semibold">Cancel</Link></div>
      </form>
      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
        <FormSection title="What happens next"><ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm leading-normal text-ink-2"><li>The customer gets one welcome message on WhatsApp only if consent is ticked.</li><li>The vehicle shows on the job card search by plate.</li><li>Udhaar, bills and visits collect on this customer automatically.</li></ul></FormSection>
        <FormSection title="Who can do this"><span className="text-sm leading-relaxed text-ink-2">Owner and Manager can add or edit customers. Mechanics and Accountant can open a customer but not change one. Mechanics never see the phone number.</span></FormSection>
        {can("roles.manage") && <FormSection title="Coming from another app"><span className="text-sm leading-normal text-ink-2">Adding many at once? Upload an Excel or CSV file. Saved the same person twice? Use Duplicate customers.</span><div className="flex flex-wrap items-center gap-3"><ALink href="/app/customers/import">Import customers</ALink><Link href="/app/customers/duplicates" className="font-semibold">Duplicate customers</Link></div></FormSection>}
      </aside>
      </div>
    </Page>
  );
}
