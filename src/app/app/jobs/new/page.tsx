"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { normalizePlate, formatPlate } from "@/lib/plate";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, ASIDE_CARD, Btn, CheckRow, FIELD_GRID, FIELD_INPUT, FIELD_TEXTAREA, FORM_ASIDE, FORM_COLS, FORM_MAIN, FormSection, HINT, LField, NoAccess, Page, Plate, TitleBlock, carName } from "@/components/work";
import { istLocalToIso } from "@/lib/dates";

const CHIPS = ["Periodic service", "Brake noise", "AC not cooling", "Engine light on", "Vibration", "Dent and paint", "Battery", "Tyres"];

function NewJob() {
  const router = useRouter();
  const sp = useSearchParams();
  const can = useCan();
  const { data: me } = useMe();
  const customerId = sp.get("customerId") ?? undefined;
  const vehicleId = sp.get("vehicleId") ?? undefined;
  const known = useQuery({ queryKey: ["customer", customerId], queryFn: () => api.customer(customerId!), enabled: !!customerId });
  const [plate, setPlate] = useState(""); const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [makeModel, setMakeModel] = useState("");
  const [complaint, setComplaint] = useState(""); const [km, setKm] = useState(""); const [mechanic, setMechanic] = useState(""); const [promise, setPromise] = useState("");
  const [err, setErr] = useState<unknown>(null); const [busy, setBusy] = useState(false);
  const norm = normalizePlate(plate);
  const match = useQuery({ queryKey: ["plate", norm], queryFn: () => api.vehicles(norm), enabled: !customerId && norm.length >= 6 });
  const staffQ = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: can(["jobs.assign"]) && can("staff.view") });
  const existing = match.data?.[0];
  const vehicle = known.data?.vehicles?.find((v) => v.id === vehicleId);
  const preset = !!(customerId && vehicleId);
  const isNew = !preset && !existing && norm.length >= 6 && !match.isLoading;

  if (!can("jobs.create")) return <Page><NoAccess need="Create job" role={me?.role.name} person={me?.user.name} /></Page>;

  const toggle = (c: string) => setComplaint((t) => (t.includes(c) ? t.replace(c, "").replace(/^[,.\s]+|[,.\s]+$/g, "").replace(/\s{2,}/g, " ") : t ? `${t}. ${c}` : c));
  const carOk = preset || !!existing || (norm.length >= 6 && name.trim() !== "" && phone.trim() !== "");

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setBusy(true);
    try {
      const odometerKm = km ? Number(km) : undefined;
      const [make, ...rest] = makeModel.trim().split(/\s+/);
      const body = preset ? { customerId, vehicleId, complaint, odometerKm }
        : existing?.customerId ? { customerId: existing.customerId, vehicleId: existing.id, complaint, odometerKm }
        : { newCustomer: { name, phone }, newVehicle: { plate: norm, ...(make ? { make } : {}), ...(rest.length ? { model: rest.join(" ") } : {}) }, complaint, odometerKm };
      let job = await api.createJob(body);
      if (mechanic) job = await api.assign(job.id, mechanic);
      if (promise) job = await api.updateJob(job.id, { promisedAt: istLocalToIso(promise) });
      router.push(`/app/jobs/${job.id}`);
    } catch (x) { setErr(x); } finally { setBusy(false); }
  }

  return (
    <Page>
      <TitleBlock title="New job card" subtitle="Takes about a minute. Type the number plate first, the rest fills itself for returning customers.">
        <ALink href="/app/jobs"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>Back to jobs</ALink>
      </TitleBlock>
      <form onSubmit={submit} className={FORM_COLS}>
        <div className={FORM_MAIN}>
          <FormSection title="1. Which car?" hint="Search by plate. Returning customers need no typing.">
            {preset ? (
              <div className="flex flex-wrap items-center gap-4 rounded-xl bg-[#d8f3e1] px-4 py-3.5">
                <div className="flex flex-col gap-1"><span className="text-xs font-[650] uppercase tracking-[.06em] text-ok">Found in your records</span><span className="font-heading text-xl font-bold">{vehicle ? carName(vehicle) : "Vehicle"}</span><span className="text-sm">{known.data?.name ?? "Customer"}</span></div>
                {vehicle && <Plate plate={vehicle.plate} />}
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="plate" className="text-[13px] font-semibold text-ink-2">Number plate</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex max-w-[380px] flex-[1_1_260px] items-stretch overflow-hidden rounded-lg border-2 border-ink bg-white">
                      <span aria-hidden className="flex items-end bg-[#1d3f99] px-2 pb-1 text-[11px] font-semibold text-white">IND</span>
                      <input id="plate" required value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="HR 26 AB 1234" autoComplete="off" className="h-[52px] min-w-0 flex-1 border-0 px-3 font-mono text-2xl font-semibold uppercase tracking-[.08em] text-ink" />
                    </span>
                    <span className={HINT}>Letters and numbers only, we add the spaces.</span>
                  </div>
                </div>
                {existing && (
                  <div role="status" className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#d8f3e1] px-4 py-3.5">
                    <div className="flex flex-col gap-1"><span className="text-xs font-[650] uppercase tracking-[.06em] text-ok">Found in your records</span><span className="font-heading text-xl font-bold">{carName(existing)}{existing.fuel ? ` · ${existing.fuel}` : ""}</span><span className="text-sm text-ink">{existing.customer?.name ?? "Customer"} · {formatPlate(existing.plate)}{existing.odometerKm ? ` · ${existing.odometerKm.toLocaleString("en-IN")} km` : ""}</span></div>
                    {existing.customerId && <ALink href={`/app/customers/${existing.customerId}`}>View history</ALink>}
                  </div>
                )}
                {isNew && (
                  <>
                    <div role="status" className="rounded-xl bg-[#fdf0c8] px-4 py-3 text-sm font-semibold text-[#7a4b05]">New car, not in your records yet. Add the customer below.</div>
                    <div className={FIELD_GRID}>
                      <LField id="cname" label="Customer name"><input id="cname" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Meera Kapoor" className={FIELD_INPUT} /></LField>
                      <LField id="cphone" label="Phone (WhatsApp)" hint="Estimate and bill links go to this number."><input id="cphone" required type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98XXX XXXXX" className={FIELD_INPUT} /></LField>
                      <LField id="cmake" label="Make and model"><input id="cmake" value={makeModel} onChange={(e) => setMakeModel(e.target.value)} placeholder="e.g. Maruti Baleno" className={FIELD_INPUT} /></LField>
                    </div>
                  </>
                )}
              </>
            )}
          </FormSection>

          <FormSection title="2. What is the problem?">
            <div className="flex flex-wrap gap-2">
              {CHIPS.map((c) => { const on = complaint.includes(c); return <button key={c} type="button" aria-pressed={on} onClick={() => toggle(c)} className={`min-h-10 cursor-pointer rounded-full border px-3.5 text-sm font-semibold ${on ? "border-accent bg-[#fff0e6] text-accent-dark" : "border-line-strong bg-white text-ink"}`}>{c}</button>; })}
            </div>
            <LField id="note" label="In the customer’s words" hint="Write it the way the customer said it. Hindi is fine."><textarea id="note" required rows={3} value={complaint} onChange={(e) => setComplaint(e.target.value)} className={FIELD_TEXTAREA} /></LField>
          </FormSection>

          <FormSection title="3. Condition at drop-off">
            <div className={FIELD_GRID}>
              <LField id="odo" label="Odometer (km)" hint="Read it off the dashboard."><input id="odo" type="number" inputMode="numeric" min={0} value={km} onChange={(e) => setKm(e.target.value)} className={FIELD_INPUT} /></LField>
            </div>
          </FormSection>

          {can("jobs.assign") && (
            <FormSection title="4. Who and when?">
              <div className={FIELD_GRID}>
                {staffQ.data && (
                  <LField id="mech" label="Assign mechanic">
                    <select id="mech" value={mechanic} onChange={(e) => setMechanic(e.target.value)} className={FIELD_INPUT}>
                      <option value="">Decide later</option>
                      {staffQ.data.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </LField>
                )}
                <LField id="promise" label="Promised by" hint="Shown to the customer on their status link."><input id="promise" type="datetime-local" value={promise} onChange={(e) => setPromise(e.target.value)} className={FIELD_INPUT} /></LField>
              </div>
            </FormSection>
          )}
        </div>

        <aside className={FORM_ASIDE} aria-label="Summary">
          <section className={ASIDE_CARD}>
            <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Ready to create</h2>
            <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm">
              <CheckRow ok={carOk}>Car and customer</CheckRow>
              <CheckRow ok={complaint.trim() !== ""}>Problem described</CheckRow>
              <CheckRow ok={km !== ""}>Odometer</CheckRow>
              <CheckRow ok={false}>Estimate is added on the next screen</CheckRow>
            </ul>
            <ErrorNote error={err} />
            <Btn type="submit" disabled={busy || !carOk || !complaint.trim()}>{busy ? "Creating…" : "Create job card"}</Btn>
            <ALink href="/app/jobs">Cancel</ALink>
          </section>
        </aside>
      </form>
    </Page>
  );
}
export default function NewJobPage() { return <Suspense fallback={<Loading />}><NewJob /></Suspense>; }
