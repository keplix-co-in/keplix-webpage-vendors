"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { Btn, FIELD_GRID, FIELD_INPUT, FormSection, LField, NoAccess, Page, Plate, TitleBlock } from "@/components/work";
import { Back } from "@/components/work/crm";
import { formatPlate, normalizePlate } from "@/lib/plate";

const FUELS = [["petrol", "Petrol"], ["diesel", "Diesel"], ["cng", "CNG"], ["ev", "Electric"]] as const;

function Inner() {
  const can = useCan(); const { data: me } = useMe(); const r = useRouter();
  const cid = useSearchParams().get("customer") ?? "";
  const owner = useQuery({ queryKey: ["customer", cid], queryFn: () => apiE.customerFull(cid), enabled: !!cid && can("customers.edit") });
  const [f, setF] = useState({ plate: "", make: "", model: "", fuel: "", km: "" });
  const [go, setGo] = useState<"vehicle" | "job">("vehicle");
  const plate = normalizePlate(f.plate); const plateErr = f.plate && (plate.length < 6 || plate.length > 10) ? "A plate has 6 to 10 letters and numbers." : "";
  const save = useMutation({
    mutationFn: () => api.addVehicle(cid, { plate, make: f.make || undefined, model: f.model || undefined, fuel: f.fuel || undefined, odometerKm: f.km ? Number(f.km.replace(/,/g, "")) : undefined }),
    onSuccess: (v) => r.push(go === "job" ? `/app/jobs/new?plate=${encodeURIComponent(v.plate)}` : `/app/vehicles/${v.id}`),
  });
  if (!can("customers.edit")) return <Page><NoAccess need="Add vehicles" role={me?.role.name} person={me?.user.name} /></Page>;
  if (!cid) return <Page><Back href="/app/customers">Customers</Back><p className="text-sm">Open a customer first, then press Add vehicle.</p></Page>;
  if (owner.isLoading) return <Page><Loading /></Page>;
  const c = owner.data;
  return (
    <Page>
      <Back href={`/app/customers/${cid}`}>{c?.name ?? "Customer"}</Back>
      <TitleBlock title="Add vehicle" subtitle="Plate first. The make, model and papers help us remind the owner on time." />
      <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (!plateErr && plate) save.mutate(); }}>
        <FormSection title="Number plate">
          <LField id="v-plate" label="Plate number" hint="Letters and numbers only. We format it for you."><input id="v-plate" required value={f.plate} onChange={(e) => setF({ ...f, plate: e.target.value })} placeholder="HR 26 EB 1092" aria-invalid={!!plateErr} className={`${FIELD_INPUT} ${plateErr ? "!border-bad" : ""}`} />{plateErr && <span className="text-[13px] text-bad">{plateErr}</span>}</LField>
          <div className="flex items-center gap-3 text-sm text-ink-2">How it will look <Plate plate={plate ? formatPlate(plate) : "HR 26 EB 1092"} /></div>
        </FormSection>
        <FormSection title="Make and model">
          <div className={FIELD_GRID}>
            <LField id="v-make" label="Make"><input id="v-make" value={f.make} onChange={(e) => setF({ ...f, make: e.target.value })} placeholder="Maruti, Hyundai, Honda..." className={FIELD_INPUT} /></LField>
            <LField id="v-model" label="Model"><input id="v-model" value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} placeholder="Swift, Creta..." className={FIELD_INPUT} /></LField>
          </div>
          <div role="group" aria-label="Fuel" className="flex flex-wrap gap-2">{FUELS.map(([k, l]) => <button key={k} type="button" aria-pressed={f.fuel === k} onClick={() => setF({ ...f, fuel: f.fuel === k ? "" : k })} className={`min-h-10 rounded-xl border-[1.5px] px-4 text-sm font-semibold ${f.fuel === k ? "border-accent bg-[#fff0e6] text-[#9a3412]" : "border-line-strong bg-white"}`}>{l}</button>)}</div>
        </FormSection>
        <FormSection title="Odometer">
          <LField id="v-odo" label="Odometer now (km)" hint="Next service due is worked out from this."><input id="v-odo" inputMode="numeric" value={f.km} onChange={(e) => setF({ ...f, km: e.target.value })} className={FIELD_INPUT} /></LField>
        </FormSection>
        <FormSection title="Owner"><div className="flex flex-wrap items-center gap-3 text-sm"><span className="font-semibold">{c?.name}</span>{c && <Phone value={c.phone} />}<Link href="/app/customers" className="font-semibold">Change owner</Link></div></FormSection>
        <ErrorNote error={save.error} />
        <div className="flex flex-wrap gap-3"><Btn type="submit" disabled={save.isPending || !plate} onClick={() => setGo("vehicle")}>Save vehicle</Btn>{can("jobs.create") && <Btn type="submit" kind="secondary" disabled={save.isPending || !plate} onClick={() => setGo("job")}>Save and open a job card</Btn>}<Link href={`/app/customers/${cid}`} className="inline-flex min-h-11 items-center px-3 font-semibold">Cancel</Link></div>
      </form>
    </Page>
  );
}
export default function NewVehicle() { return <Suspense fallback={<Loading />}><Inner /></Suspense>; }
