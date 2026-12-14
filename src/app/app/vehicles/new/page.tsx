"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { apiC, apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { Btn, FIELD_GRID, FIELD_INPUT, FormSection, LField, NoAccess, Page, Plate, TitleBlock } from "@/components/work";
import { Back } from "@/components/work/crm";
import { formatPlate, normalizePlate } from "@/lib/plate";

const FUELS = [["petrol", "Petrol"], ["diesel", "Diesel"], ["cng", "CNG"], ["ev", "Electric"]] as const;

const GEARS = [["manual", "Manual"], ["automatic", "Automatic"]] as const;

function Inner() {
  const can = useCan(); const { data: me } = useMe(); const r = useRouter();
  const [cid, setCid] = useState(useSearchParams().get("customer") ?? "");
  const [tab, setTab] = useState<"All" | "People" | "Companies">("All"); const [oq, setOq] = useState("");
  const owners = useQuery({ queryKey: ["customers", "owners", oq], queryFn: () => apiE.customerList({ q: oq || undefined }), enabled: can("customers.edit") });
  const owner = useQuery({ queryKey: ["customer", cid], queryFn: () => apiE.customerFull(cid), enabled: !!cid && can("customers.edit") });
  const [f, setF] = useState({ plate: "", make: "", model: "", fuel: "", gear: "", variant: "", year: "", vin: "", eng: "", km: "", ins: "", insOn: "", pucOn: "" });
  const [go, setGo] = useState<"vehicle" | "job">("vehicle");
  const plate = normalizePlate(f.plate); const vinErr = f.vin && !/^[A-HJ-NPR-Z0-9]{17}$/i.test(f.vin.trim()) ? "A VIN has 17 letters and numbers (no I, O or Q)." : ""; const yearErr = f.year && !(Number(f.year) >= 1950 && Number(f.year) <= 2100) ? "Enter a 4-digit year." : "";
  const plateErr = f.plate && (plate.length < 6 || plate.length > 10) ? "A plate has 6 to 10 letters and numbers." : "";
  const save = useMutation({
    mutationFn: async () => {
      const v = await api.addVehicle(cid, { plate, make: f.make || undefined, model: f.model || undefined, fuel: f.fuel || undefined, odometerKm: f.km ? Number(f.km.replace(/,/g, "")) : undefined, variant: f.variant.trim() || undefined, year: f.year ? Number(f.year) : undefined, gearbox: f.gear || undefined, vin: f.vin.trim().toUpperCase() || undefined, engineNo: f.eng.trim() || undefined });
      const docs = [f.insOn && { name: f.ins.trim() ? `Insurance (${f.ins.trim()})` : "Insurance", expiresOn: f.insOn }, f.pucOn && { name: "PUC", expiresOn: f.pucOn }].filter(Boolean) as { name: string; expiresOn: string }[];
      if (docs.length) await apiC.vehicleDocs(v.id, docs);
      return v;
    },
    onSuccess: (v) => r.push(go === "job" ? `/app/jobs/new?plate=${encodeURIComponent(v.plate)}` : `/app/vehicles/${v.id}`),
  });
  if (!can("customers.edit")) return <Page><NoAccess need="Add vehicles" role={me?.role.name} person={me?.user.name} /></Page>;
  const c = owner.data;
  const list = (owners.data?.customers ?? []).filter((o) => tab === "All" || (tab === "Companies") === (o.type === "company"));
  return (
    <Page>
      <Back href={cid ? `/app/customers/${cid}` : "/app/customers"}>{c?.name ?? "Customers"}</Back>
      <TitleBlock title="Add vehicle" subtitle="Plate first. The make, model and papers help us remind the owner on time." />
      <div className="flex flex-wrap items-start gap-6">
      <form className="flex min-w-0 flex-[999_1_620px] flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (!plateErr && !vinErr && !yearErr && plate && cid) save.mutate(); }}>
        <FormSection title="Number plate">
          <LField id="v-plate" label="Plate number" hint="Letters and numbers only. We format it for you."><input id="v-plate" required value={f.plate} onChange={(e) => setF({ ...f, plate: e.target.value })} placeholder="HR 26 EB 1092" aria-invalid={!!plateErr} className={`${FIELD_INPUT} ${plateErr ? "!border-bad" : ""}`} />{plateErr && <span className="text-[13px] text-bad">{plateErr}</span>}</LField>
          <div className="flex items-center gap-3 text-sm text-ink-2">How it will look <Plate plate={plate ? formatPlate(plate) : "HR 26 EB 1092"} /></div>
        </FormSection>
        <FormSection title="Make and model">
          <div className={FIELD_GRID}>
            <LField id="v-make" label="Make"><input id="v-make" value={f.make} onChange={(e) => setF({ ...f, make: e.target.value })} placeholder="Maruti, Hyundai, Honda..." className={FIELD_INPUT} /></LField>
            <LField id="v-model" label="Model"><input id="v-model" value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} placeholder="Swift, Creta..." className={FIELD_INPUT} /></LField>
          </div>
          <div className={FIELD_GRID}>
            <LField id="v-var" label="Variant"><input id="v-var" value={f.variant} onChange={(e) => setF({ ...f, variant: e.target.value })} placeholder="LXi, SX..." className={FIELD_INPUT} /></LField>
            <LField id="v-year" label="Year"><input id="v-year" inputMode="numeric" maxLength={4} value={f.year} onChange={(e) => setF({ ...f, year: e.target.value.replace(/\D/g, "") })} className={FIELD_INPUT} />{yearErr && <span className="text-[13px] text-bad">{yearErr}</span>}</LField>
          </div>
          <div role="group" aria-label="Gearbox" className="flex flex-wrap gap-2">{GEARS.map(([k, l]) => <button key={k} type="button" aria-pressed={f.gear === k} onClick={() => setF({ ...f, gear: f.gear === k ? "" : k })} className={`min-h-10 rounded-xl border-[1.5px] px-4 text-sm font-semibold ${f.gear === k ? "border-accent bg-[#fff0e6] text-[#9a3412]" : "border-line-strong bg-white"}`}>{l}</button>)}</div>
          <div role="group" aria-label="Fuel" className="flex flex-wrap gap-2">{FUELS.map(([k, l]) => <button key={k} type="button" aria-pressed={f.fuel === k} onClick={() => setF({ ...f, fuel: f.fuel === k ? "" : k })} className={`min-h-10 rounded-xl border-[1.5px] px-4 text-sm font-semibold ${f.fuel === k ? "border-accent bg-[#fff0e6] text-[#9a3412]" : "border-line-strong bg-white"}`}>{l}</button>)}</div>
        </FormSection>
        <FormSection title="Identity numbers">
          <div className={FIELD_GRID}>
            <LField id="v-vin" label="VIN or chassis number" hint="On the RC book and under the windscreen. Needed for insurance claims."><input id="v-vin" maxLength={17} value={f.vin} onChange={(e) => setF({ ...f, vin: e.target.value })} aria-invalid={!!vinErr} className={`${FIELD_INPUT} uppercase`} />{vinErr && <span className="text-[13px] text-bad">{vinErr}</span>}</LField>
            <LField id="v-eng" label="Engine number"><input id="v-eng" maxLength={30} value={f.eng} onChange={(e) => setF({ ...f, eng: e.target.value })} className={`${FIELD_INPUT} uppercase`} /></LField>
          </div>
        </FormSection>
        <FormSection title="Odometer">
          <LField id="v-odo" label="Odometer now (km)" hint="Next service due is worked out from this."><input id="v-odo" inputMode="numeric" value={f.km} onChange={(e) => setF({ ...f, km: e.target.value })} className={FIELD_INPUT} /></LField>
        </FormSection>
        <FormSection title="Insurance and PUC" hint="Optional. These dates show on the Vehicle page and in Service reminders.">
          <div className={FIELD_GRID}>
            <LField id="v-ins" label="Insurance company"><input id="v-ins" value={f.ins} onChange={(e) => setF({ ...f, ins: e.target.value })} placeholder="ICICI Lombard, HDFC Ergo..." className={FIELD_INPUT} /></LField>
            <LField id="v-insd" label="Insurance expires on"><input id="v-insd" type="date" value={f.insOn} onChange={(e) => setF({ ...f, insOn: e.target.value })} className={FIELD_INPUT} /></LField>
            <LField id="v-puc" label="PUC expires on"><input id="v-puc" type="date" value={f.pucOn} onChange={(e) => setF({ ...f, pucOn: e.target.value })} className={FIELD_INPUT} /></LField>
          </div>
        </FormSection>
        <FormSection title="Who owns this vehicle" hint="Pick a person or a company. One vehicle has one owner. A company can own many vehicles.">
          <div role="group" aria-label="Owner type" className="flex flex-wrap gap-2">{(["All", "People", "Companies"] as const).map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${tab === t ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{t}</button>)}</div>
          <LField id="v-oq" label="Search owner"><input id="v-oq" value={oq} onChange={(e) => setOq(e.target.value)} placeholder="Search by name or phone" className={FIELD_INPUT} /></LField>
          <div className="flex flex-col gap-2">
            {list.slice(0, 8).map((o) => <button key={o.id} type="button" aria-pressed={cid === o.id} onClick={() => setCid(o.id)} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-left font-[inherit] ${cid === o.id ? "border-ink bg-paper" : "border-line bg-white"}`}><span className="flex flex-col"><span className="font-semibold">{o.name}</span><span className="text-[13px] text-muted">{o.phone ? <Phone value={o.phone} /> : "Number hidden"} · {o.vehicles?.length ?? 0} vehicle{o.vehicles?.length === 1 ? "" : "s"}</span></span><span className="text-xs font-[650] text-ink-2">{o.type === "company" ? "Company" : "Person"}</span></button>)}
            {!owners.isLoading && list.length === 0 && <span className="text-sm text-ink-2">No match. <Link href="/app/customers/new" className="font-semibold">Add this customer first</Link>.</span>}
          </div>
          <span className="text-sm text-ink-2">Not in the list? <Link href="/app/customers/new" className="font-semibold">Add a person or a company</Link>, then come back.</span>
        </FormSection>
        <ErrorNote error={save.error} />
        <div className="flex flex-wrap gap-3"><Btn type="submit" disabled={save.isPending || !plate || !cid} onClick={() => setGo("vehicle")}>Save vehicle</Btn>{can("jobs.create") && <Btn type="submit" kind="secondary" disabled={save.isPending || !plate || !cid} onClick={() => setGo("job")}>Save and open a job card</Btn>}<Link href={`/app/customers/${cid}`} className="inline-flex min-h-11 items-center px-3 font-semibold">Cancel</Link></div>
      </form>
      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
        <FormSection title={c ? `Vehicles already saved for ${c.name}` : "Vehicles already saved"}>{c ? (c.vehicles?.length ? <div className="flex flex-col gap-1.5">{c.vehicles.map((v) => <Link key={v.id} href={`/app/vehicles/${v.id}`} className="font-semibold">{formatPlate(v.plate)} {[v.make, v.model].filter(Boolean).join(" ")}</Link>)}</div> : <span className="text-sm text-ink-2">None yet.</span>) : <span className="text-sm text-ink-2">Pick the owner to see their vehicles.</span>}</FormSection>
        <FormSection title="Who can do this"><span className="text-sm leading-relaxed text-ink-2">Owner and Manager add vehicles. Mechanics can see a vehicle on their own jobs but cannot add one. A plate is checked against all customers, so one plate is never saved twice.</span></FormSection>
      </aside>
      </div>
    </Page>
  );
}
export default function NewVehicle() { return <Suspense fallback={<Loading />}><Inner /></Suspense>; }
