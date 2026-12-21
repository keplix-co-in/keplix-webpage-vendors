"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { apiC, apiE } from "@/lib/groupE";
import { lookupKind, lookupQuery, lookupReady } from "@/lib/jobflow";
import { steps } from "@/lib/steps";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote } from "@/components/ui";
import { ALink, Btn, FIELD_GRID, FIELD_INPUT, FormSection, LField, NoAccess, Page, Plate, TitleBlock } from "@/components/work";
import { Back } from "@/components/work/crm";
import { normalizePlate } from "@/lib/plate";
import { PhoneError } from "@/components/jobflow/PhoneFields";
import { validMobile } from "@/lib/phone";

const FUELS = [["petrol", tk("Petrol")], ["diesel", tk("Diesel")], ["cng", tk("CNG")], ["ev", tk("Electric")]] as const;
const GEARS = [["manual", tk("Manual")], ["automatic", tk("Automatic")]] as const;
const toggle = (on: boolean) => `min-h-10 rounded-xl border-[1.5px] px-4 text-sm font-semibold ${on ? "border-accent bg-[#fff0e6] text-[#9a3412]" : "border-line-strong bg-white text-ink"}`;
const NO_CAR = { plate: "", make: "", model: "", fuel: "", gear: "", variant: "", year: "", vin: "", eng: "", km: "", ins: "", insOn: "", pucOn: "" };

/** One page for a new customer and for a new car: type a phone or plate first, like New job. */
function Inner() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe(); const r = useRouter();
  const [f, setF] = useState({ type: "person" as "person" | "company", companyName: "", gstin: "", contactName: "", contactPhone: "", phone: "", name: "", language: "Hindi", area: "", street: "", city: "", state: "", pincode: "", src: "", tags: "", consent: false });
  const [car, setCar] = useState(NO_CAR);
  const param = useSearchParams().get("customer") ?? "";
  const [find, setFind] = useState(""); const [q, setQ] = useState("");
  useEffect(() => { const t = setTimeout(() => setQ(find.trim()), 300); return () => clearTimeout(t); }, [find]);
  const phoneVal = f.phone || (lookupKind(q) === "phone" ? lookupQuery(q) : "");
  const plateVal = car.plate || (lookupKind(q) === "plate" && /\d/.test(q) ? lookupQuery(q) : "");
  const digits = phoneVal.replace(/\D/g, "").slice(-10);
  const found = useQuery({ queryKey: ["lookup", lookupQuery(q), ""], queryFn: () => steps.lookup(lookupQuery(q)), enabled: !param && lookupReady(q) && can("customers.edit") });
  const lookedUp = !param && lookupReady(q) ? found.data?.customer ?? null : null;
  const [madeId, setMadeId] = useState("");
  const match = lookedUp?.id === madeId ? null : lookedUp;
  const fixed = useQuery({ queryKey: ["customer", param], queryFn: () => apiE.customerFull(param), enabled: !!param && can("customers.edit") });
  const owner = param ? fixed.data ?? null : match;
  const ownerCars: { id: string; plate: string; make?: string | null; model?: string | null }[] = (param ? fixed.data?.vehicles : found.data?.vehicles) ?? [];
  const carOnly = !!param || !!match;
  const plate = normalizePlate(plateVal);
  const plateErr = plateVal && (plate.length < 6 || plate.length > 10) ? tr("A plate has 6 to 10 letters and numbers.") : "";
  const vinErr = car.vin && !/^[A-HJ-NPR-Z0-9]{17}$/i.test(car.vin.trim()) ? tr("A VIN has 17 letters and numbers (no I, O or Q).") : "";
  const yearErr = car.year && !(Number(car.year) >= 1950 && Number(car.year) <= 2100) ? tr("Enter a 4-digit year.") : "";
  const carBad = !!(plateErr || vinErr || yearErr);
  // what an earlier try already saved, so pressing Save again never makes a second customer or car
  const made = useRef<{ customer?: { id: string; phone: string }; car?: { id: string; key: string } }>({});
  async function addCar(customerId: string) {
    const key = `${customerId}:${plate}`;
    const details = { plate, make: car.make || undefined, model: car.model || undefined, fuel: car.fuel || undefined, odometerKm: car.km ? Number(car.km.replace(/,/g, "")) : undefined, variant: car.variant.trim() || undefined, year: car.year ? Number(car.year) : undefined, gearbox: car.gear || undefined, vin: car.vin.trim().toUpperCase() || undefined, engineNo: car.eng.trim() || undefined };
    const kept = made.current.car?.key === key ? made.current.car.id : null;
    // a retry also saves whatever was corrected since the first try
    if (kept) await api.patchVehicle(kept, details);
    const v = kept ? { id: kept } : await api.addVehicle(customerId, details);
    made.current.car = { id: v.id, key };
    const docs = [car.insOn && { name: car.ins.trim() ? `Insurance (${car.ins.trim()})` : "Insurance", expiresOn: car.insOn }, car.pucOn && { name: "PUC", expiresOn: car.pucOn }].filter(Boolean) as { name: string; expiresOn: string }[];
    if (docs.length) await apiC.vehicleDocs(v.id, docs);
    return v;
  }
  const dup = useQuery({ queryKey: ["customers", "dup", digits], queryFn: () => apiE.customerList({ q: digits }), enabled: !carOnly && digits.length === 10 && can("customers.phone") });
  const same = dup.data?.customers.find((c) => c.id !== madeId && (c.phone ?? "").replace(/\D/g, "").slice(-10) === digits);
  const [next, setNext] = useState<"customer" | "job">("customer");
  const save = useMutation({
    mutationFn: async () => {
      if (carOnly) { const v = await addCar(owner!.id); return { id: owner!.id, vehicleId: v.id }; }
      const notes = [f.src && `Found us: ${f.src}`, f.tags && `Tags: ${f.tags}`].filter(Boolean).join(". ") || undefined;
      const co = f.type === "company";
      const kept = made.current.customer?.phone === digits ? made.current.customer : null;
      const details = { name: f.name.trim(), phone: digits, notes, ...(f.street.trim() ? { street: f.street.trim() } : {}), ...(f.city.trim() ? { city: f.city.trim() } : {}), ...(f.state.trim() ? { state: f.state.trim() } : {}), ...(f.pincode ? { pincode: f.pincode } : {}), ...(co ? { type: "company" as const, companyName: f.companyName.trim(), ...(f.gstin.trim() ? { gstin: f.gstin.trim().toUpperCase() } : {}), ...(f.contactName.trim() ? { contactName: f.contactName.trim() } : {}), ...(f.contactPhone.replace(/\D/g, "").length === 10 ? { contactPhone: f.contactPhone.replace(/\D/g, "") } : {}) } : {}) };
      const c = kept ?? await api.addCustomer(details);
      made.current.customer = { id: c.id, phone: digits }; setMadeId(c.id);
      // a retry also saves whatever was corrected since the first try
      await apiE.patchCustomer(c.id, { ...(kept ? details : {}), language: f.language, area: f.area || null, whatsappOk: f.consent });
      const v = plate ? await addCar(c.id) : null;
      return { id: c.id, vehicleId: v?.id };
    },
    onSuccess: (c) => r.push(next === "job" ? `/app/jobs/new?customerId=${c.id}${c.vehicleId ? `&vehicleId=${c.vehicleId}` : ""}` : `/app/customers/${c.id}`),
  });
  if (!can("customers.edit")) return <Page><NoAccess need={tr("Add customers")} role={me?.role.name} person={me?.user.name} /></Page>;
  const bad = carBad || (carOnly ? !owner || !plate : !validMobile(digits) || f.name.trim().length < 2 || !!same || (f.type === "company" && f.companyName.trim().length < 2) || (f.pincode !== "" && f.pincode.length !== 6) || (f.gstin.trim() !== "" && !/^\d{2}[A-Za-z]{5}\d{4}[A-Za-z][A-Za-z\d]Z[A-Za-z\d]$/.test(f.gstin.trim())));
  return (
    <Page>
      <Back href={param ? `/app/customers/${param}` : "/app/customers"}>{param ? owner?.name ?? tr("Customer") : tr("Customers")}</Back>
      <TitleBlock title={carOnly ? tr("Add a car") : tr("Add customer")} subtitle={carOnly ? tr("For a customer you already have.") : tr("Type a phone or number plate first. We look for them before you type the rest.")} />
      <div className="flex flex-wrap items-start gap-6">
      <form className="flex min-w-0 flex-[999_1_620px] flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (!bad) save.mutate(); }}>
        {!param && (
          <FormSection title={tr("Find first")}>
            <LField id="c-find" label={tr("Phone number or number plate")}><input id="c-find" autoComplete="off" value={find} onChange={(e) => { setFind(e.target.value); setF((x) => ({ ...x, phone: "" })); setCar((x) => ({ ...x, plate: "" })); }} placeholder="98730 55120 or HR 26 EB 1092" className={FIELD_INPUT} /></LField>
            {found.isFetching && <p role="status" className="m-0 text-sm text-ink-2">{tr("Looking…")}</p>}
            <ErrorNote error={found.error} />
          </FormSection>
        )}
        {carOnly && owner && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#d8f3e1] px-4 py-3.5">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-[650] uppercase tracking-[.06em] text-ok">{param ? tr("Adding a car for") : tr("Found in your records")}</span>
              <span className="font-heading text-xl font-bold">{owner.name}</span>
              <span className="flex flex-wrap gap-2">{ownerCars.map((v) => <Link key={v.id} href={`/app/vehicles/${v.id}`} aria-label={tr("Open {a}", { a: v.plate })}><Plate plate={v.plate} size="sm" /></Link>)}</span>
            </div>
            <span className="flex flex-wrap gap-2.5">{can("jobs.create") && <ALink kind="primary" href={`/app/jobs/new?q=${encodeURIComponent(lookupKind(q) === "plate" ? lookupQuery(q) : ownerCars[0]?.plate ?? "")}`}>{tr("Start new job")}</ALink>}<ALink href={`/app/customers/${owner.id}`}>{tr("Open customer")}</ALink></span>
          </div>
        )}
        {!carOnly && (<>
        <FormSection title={tr("Phone number")}>
          <LField id="c-phone" label={tr("Mobile number")} hint={tr("Reminders, estimates and bills go to this number. Type 10 digits.")}><input id="c-phone" type="tel" inputMode="numeric" value={phoneVal} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder={tr("98XXX XXXXX")} className={FIELD_INPUT} /><PhoneError value={phoneVal} /></LField>
          {same && <div role="alert" className="rounded-xl bg-[#fdf0c8] p-3 text-sm text-[#7a4b05]"><b>{tr("This number is already saved as {a}.", { a: same.name })}</b> {tr("Open the record instead of adding a copy.")} <Link href={`/app/customers/${same.id}`} className="font-semibold">{tr("Open {a}", { a: same.name })}</Link></div>}
        </FormSection>
        <FormSection title={tr("Person or company?")}>
          <div role="group" aria-label={tr("Customer type")} className="flex gap-2">{(["person", "company"] as const).map((t) => <button key={t} type="button" aria-pressed={f.type === t} onClick={() => setF({ ...f, type: t })} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${f.type === t ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{t === "person" ? tr("Person") : tr("Company")}</button>)}</div>
          {f.type === "company" && (
            <div className={FIELD_GRID}>
              <LField id="c-co" label={tr("Company name")}><input id="c-co" value={f.companyName} onChange={(e) => setF({ ...f, companyName: e.target.value })} className={FIELD_INPUT} /></LField>
              <LField id="c-gst" label="GSTIN" hint={tr("Optional. 15 characters, for GST bills.")}><input id="c-gst" value={f.gstin} onChange={(e) => setF({ ...f, gstin: e.target.value })} className={`${FIELD_INPUT} uppercase`} /></LField>
              <LField id="c-cn" label={tr("Contact person")} hint={tr("Optional. Who brings the vehicles.")}><input id="c-cn" value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} className={FIELD_INPUT} /></LField>
              <LField id="c-cp" label={tr("Contact person's number")} hint={tr("Optional.")}><input id="c-cp" type="tel" inputMode="numeric" value={f.contactPhone} onChange={(e) => setF({ ...f, contactPhone: e.target.value })} className={FIELD_INPUT} /></LField>
            </div>
          )}
          <div className={FIELD_GRID}>
            <LField id="c-name" label={f.type === "company" ? tr("Owner or main contact name") : tr("Name")}><input id="c-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={tr("Full name")} className={FIELD_INPUT} /></LField>
            <LField id="c-lang" label={tr("Language for messages")} hint={tr("Hindi or English. Messages go in this language.")}><select id="c-lang" value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })} className={FIELD_INPUT}><option value="Hindi">{tr("Hindi")}</option><option value="English">{tr("English")}</option></select></LField>
          </div>
        </FormSection>
        <FormSection title={tr("Address")} hint={tr("Optional for walk-ins.")}>
          <LField id="c-street" label={tr("Street and area")} hint={tr("Needed for GST bills above ₹50,000.")}><input id="c-street" value={f.street} onChange={(e) => setF({ ...f, street: e.target.value })} className={FIELD_INPUT} /></LField>
          <div className={FIELD_GRID}>
            <LField id="c-city" label={tr("City")}><input id="c-city" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} className={FIELD_INPUT} /></LField>
            <LField id="c-state" label={tr("State")} hint={tr("Decides CGST+SGST or IGST on bills.")}><input id="c-state" value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })} className={FIELD_INPUT} /></LField>
            <LField id="c-pin" label={tr("Pincode")}><input id="c-pin" inputMode="numeric" maxLength={6} value={f.pincode} onChange={(e) => setF({ ...f, pincode: e.target.value.replace(/\D/g, "") })} className={FIELD_INPUT} /></LField>
          </div>
          <LField id="c-area" label={tr("Area")}><input id="c-area" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} placeholder={tr("Sector 14")} className={FIELD_INPUT} /></LField>
        </FormSection>
        <FormSection title={tr("Extra details")}>
          <div className={FIELD_GRID}>
            <LField id="c-src" label={tr("How did they find us")}><input id="c-src" value={f.src} onChange={(e) => setF({ ...f, src: e.target.value })} placeholder={tr("Walk-in, Google, friend...")} className={FIELD_INPUT} /></LField>
            <LField id="c-tags" label={tr("Tags")} hint={tr("For example: Taxi, SUV owner, Regular. Used in Customer groups.")}><input id="c-tags" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} className={FIELD_INPUT} /></LField>
          </div>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-5" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} /><span><b>{tr("Customer agreed to get messages from us.")}</b><br />{tr("Job updates are always sent. Offers and reminders go only if this is ticked.")}</span></label>
        </FormSection>
        </>)}
        <FormSection title={carOnly ? tr("New car") : "Car"} hint={carOnly ? undefined : tr("Optional. You can also add it later from a job.")}>
          <div className={FIELD_GRID}>
            <LField id="c-plate" label={tr("Number plate")}><input id="c-plate" value={plateVal} onChange={(e) => setCar({ ...car, plate: e.target.value })} placeholder="HR 26 EB 1092" aria-invalid={!!plateErr} className={`${FIELD_INPUT} uppercase`} />{plateErr && <span className="text-[13px] text-bad">{plateErr}</span>}</LField>
            <LField id="c-make" label={tr("Make")}><input id="c-make" value={car.make} onChange={(e) => setCar({ ...car, make: e.target.value })} placeholder={tr("Maruti")} className={FIELD_INPUT} /></LField>
            <LField id="c-model" label={tr("Model")}><input id="c-model" value={car.model} onChange={(e) => setCar({ ...car, model: e.target.value })} placeholder={tr("Swift")} className={FIELD_INPUT} /></LField>
          </div>
          <div role="group" aria-label={tr("Fuel")} className="flex flex-wrap gap-2">{FUELS.map(([k, l]) => <button key={k} type="button" aria-pressed={car.fuel === k} onClick={() => setCar({ ...car, fuel: car.fuel === k ? "" : k })} className={toggle(car.fuel === k)}>{tr(l)}</button>)}</div>
          <details>
            <summary className="cursor-pointer text-sm font-semibold">{tr("More car details (VIN, year, insurance, PUC)")}</summary>
            <div className="flex flex-col gap-3 pt-3">
              <div className={FIELD_GRID}>
                <LField id="v-var" label={tr("Variant")}><input id="v-var" value={car.variant} onChange={(e) => setCar({ ...car, variant: e.target.value })} placeholder={tr("LXi, SX...")} className={FIELD_INPUT} /></LField>
                <LField id="v-year" label={tr("Year")}><input id="v-year" inputMode="numeric" maxLength={4} value={car.year} onChange={(e) => setCar({ ...car, year: e.target.value.replace(/\D/g, "") })} className={FIELD_INPUT} />{yearErr && <span className="text-[13px] text-bad">{yearErr}</span>}</LField>
                <LField id="v-odo" label={tr("Odometer now (km)")}><input id="v-odo" inputMode="numeric" value={car.km} onChange={(e) => setCar({ ...car, km: e.target.value })} className={FIELD_INPUT} /></LField>
              </div>
              <div role="group" aria-label={tr("Gearbox")} className="flex flex-wrap gap-2">{GEARS.map(([k, l]) => <button key={k} type="button" aria-pressed={car.gear === k} onClick={() => setCar({ ...car, gear: car.gear === k ? "" : k })} className={toggle(car.gear === k)}>{tr(l)}</button>)}</div>
              <div className={FIELD_GRID}>
                <LField id="v-vin" label={tr("VIN or chassis number")}><input id="v-vin" maxLength={17} value={car.vin} onChange={(e) => setCar({ ...car, vin: e.target.value })} aria-invalid={!!vinErr} className={`${FIELD_INPUT} uppercase`} />{vinErr && <span className="text-[13px] text-bad">{vinErr}</span>}</LField>
                <LField id="v-eng" label={tr("Engine number")}><input id="v-eng" maxLength={30} value={car.eng} onChange={(e) => setCar({ ...car, eng: e.target.value })} className={`${FIELD_INPUT} uppercase`} /></LField>
              </div>
              <div className={FIELD_GRID}>
                <LField id="v-ins" label={tr("Insurance company")}><input id="v-ins" value={car.ins} onChange={(e) => setCar({ ...car, ins: e.target.value })} className={FIELD_INPUT} /></LField>
                <LField id="v-insd" label={tr("Insurance expires on")}><input id="v-insd" type="date" value={car.insOn} onChange={(e) => setCar({ ...car, insOn: e.target.value })} className={FIELD_INPUT} /></LField>
                <LField id="v-puc" label={tr("PUC expires on")}><input id="v-puc" type="date" value={car.pucOn} onChange={(e) => setCar({ ...car, pucOn: e.target.value })} className={FIELD_INPUT} /></LField>
              </div>
            </div>
          </details>
        </FormSection>
        <ErrorNote error={save.error} />
        <div className="flex flex-wrap gap-3"><Btn type="submit" disabled={save.isPending || bad} onClick={() => setNext("customer")}>{carOnly ? tr("Save car") : tr("Save customer")}</Btn>{can("jobs.create") && <Btn type="submit" kind="secondary" disabled={save.isPending || bad} onClick={() => setNext("job")}>{tr("Save and open a job card")}</Btn>}<Link href="/app/customers" className="inline-flex min-h-11 items-center px-3 font-semibold">{tr("Cancel")}</Link></div>
      </form>
      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
        <FormSection title={tr("What happens next")}><ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm leading-normal text-ink-2"><li>{tr("The customer gets one welcome message on WhatsApp only if consent is ticked.")}</li><li>{tr("The vehicle shows on the job card search by plate.")}</li><li>{tr("Udhaar, bills and visits collect on this customer automatically.")}</li></ul></FormSection>
        <FormSection title={tr("Who can do this")}><span className="text-sm leading-relaxed text-ink-2">{tr("Owner and Manager can add or edit customers. Mechanics and Accountant can open a customer but not change one. Mechanics never see the phone number.")}</span></FormSection>
        {can("roles.manage") && <FormSection title={tr("Coming from another app")}><span className="text-sm leading-normal text-ink-2">{tr("Adding many at once? Upload an Excel or CSV file. Saved the same person twice? Use Duplicate customers.")}</span><div className="flex flex-wrap items-center gap-3"><ALink href="/app/customers/import">{tr("Import customers")}</ALink><Link href="/app/customers/duplicates" className="font-semibold">{tr("Duplicate customers")}</Link></div></FormSection>}
      </aside>
      </div>
    </Page>
  );
}
export default function NewCustomer() { return <Suspense fallback={null}><Inner /></Suspense>; }
