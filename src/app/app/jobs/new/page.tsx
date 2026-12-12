"use client";
import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { PhoneSplit } from "@/components/phone";
import { PhNewJob } from "@/components/phone/PhNewJob";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { normalizePlate, formatPlate } from "@/lib/plate";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, ASIDE_CARD, Btn, CheckRow, FIELD_GRID, FIELD_INPUT, FIELD_LABEL, FIELD_TEXTAREA, FORM_ASIDE, FORM_COLS, FORM_MAIN, FormSection, HINT, LField, NoAccess, Page, Plate, TitleBlock, carName } from "@/components/work";
import { istLocalToIso } from "@/lib/dates";

const FUEL_LEVELS = ["Empty", "1/4", "1/2", "3/4", "Full"];
const FUELS = ["petrol", "diesel", "cng", "ev", "lpg", "hybrid"] as const;
const firstOf = (n?: string | null) => (n ?? "").trim().split(/\s+/)[0] ?? "";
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
  const [yearFuel, setYearFuel] = useState(""); const [fuelLevel, setFuelLevel] = useState(""); const [sendWa, setSendWa] = useState(true); const noteRef = useRef<HTMLTextAreaElement>(null);
  const [complaint, setComplaint] = useState(""); const [km, setKm] = useState(""); const [mechanic, setMechanic] = useState(""); const [promise, setPromise] = useState("");
  const [err, setErr] = useState<unknown>(null); const [busy, setBusy] = useState(false);
  const [rec, setRec] = useState(false);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const [recErr, setRecErr] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  // Voice note is recorded in the browser and played back here; saving it onto the job card needs the upload service, which is not switched on yet.
  const toggleRec = async () => {
    if (rec) { recRef.current?.stop(); setRec(false); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream); const chunks: Blob[] = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setVoiceUrl(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType }))); };
      recRef.current = mr; mr.start(); setRec(true); setRecErr(null);
    } catch { setRecErr("Microphone is not allowed. Allow it in the browser and try again."); }
  };
  const norm = normalizePlate(plate);
  const match = useQuery({ queryKey: ["plate", norm], queryFn: () => api.vehicles(norm), enabled: !customerId && norm.length >= 6 });
  const staffQ = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: can(["jobs.assign"]) && can("staff.view") });
  const existing = match.data?.[0];
  const jobsQ = useQuery({ queryKey: ["jobs", "load"], queryFn: () => api.jobs(), enabled: can("jobs.view_all") });
  const load = (id: string) => (jobsQ.data ?? []).filter((j) => j.assignedTo?.id === id && !["delivered", "cancelled"].includes(j.status)).length;
  const vehicle = known.data?.vehicles?.find((v) => v.id === vehicleId);
  const preset = !!(customerId && vehicleId);
  const isNew = !preset && !existing && norm.length >= 6 && !match.isLoading;

  if (!can("jobs.create")) return <Page><NoAccess need="Create job" phone="Only the owner and manager create job cards. Ask the owner if you need it. Roles are set in Staff and roles." role={me?.role.name} person={me?.user.name} /></Page>;

  const toggle = (c: string) => setComplaint((t) => (t.includes(c) ? t.replace(c, "").replace(/^[,.\s]+|[,.\s]+$/g, "").replace(/\s{2,}/g, " ") : t ? `${t}. ${c}` : c));
  const garageName = me?.garage.name ?? "our garage";
  const cur = preset ? vehicle : existing;
  const custName = preset ? known.data?.name : existing?.customer?.name ?? name;
  const carLabel = [cur?.make, cur?.model].filter(Boolean).join(" ") || makeModel || "car";
  const plateShown = formatPlate(cur?.plate ?? plate);
  const waText = `Namaste ${firstOf(custName)}, your ${carLabel}${plateShown ? ` (${plateShown})` : ""} is received at ${garageName}. We will send the estimate shortly.`;
  const mechs = (staffQ.data ?? []).filter((s) => s.active && jobsQ.data);
  const light = mechs.length > 1 ? [...mechs].sort((a, b) => load(a.id) - load(b.id))[0] : undefined;
  const carOk = preset || !!existing || (norm.length >= 6 && name.trim() !== "" && phone.trim() !== "");

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setBusy(true);
    try {
      const odometerKm = km ? Number(km) : undefined;
      const [make, ...rest] = makeModel.trim().split(/\s+/);
      const fuel = FUELS.find((f) => yearFuel.toLowerCase().includes(f));
      const year = /\b(19|20)\d{2}\b/.exec(yearFuel)?.[0];
      const body = preset ? { customerId, vehicleId, complaint, odometerKm }
        : existing?.customerId ? { customerId: existing.customerId, vehicleId: existing.id, complaint, odometerKm }
        : { newCustomer: { name, phone }, newVehicle: { plate: norm, ...(make ? { make } : {}), ...(rest.length ? { model: rest.join(" ") } : {}), ...(fuel ? { fuel } : {}) }, complaint, odometerKm };
      let job = await api.createJob(body);
      if (mechanic) job = await api.assign(job.id, mechanic);
      if (promise) job = await api.updateJob(job.id, { promisedAt: istLocalToIso(promise) });
      const extra = [year ? `Year: ${year}` : "", fuelLevel ? `Fuel level: ${fuelLevel}` : ""].filter(Boolean).join(". ");
      if (extra && can("jobs.edit")) job = await api.updateJob(job.id, { notes: extra });
      const digits = phone.replace(/\D/g, "");
      if (sendWa && digits) window.open(`https://wa.me/${digits.length === 10 ? "91" + digits : digits}?text=${encodeURIComponent(waText)}`, "_blank", "noopener");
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
                      <LField id="cyear" label="Year and fuel"><input id="cyear" value={yearFuel} onChange={(e) => setYearFuel(e.target.value)} placeholder="e.g. 2020 petrol" className={FIELD_INPUT} /></LField>
                    </div>
                  </>
                )}
              </>
            )}
          </FormSection>

          <FormSection title="2. What is the problem?">
            <div className="flex flex-wrap gap-2">
              {CHIPS.map((c) => { const on = complaint.includes(c); return <button key={c} type="button" aria-pressed={on} onClick={() => toggle(c)} className={`min-h-10 cursor-pointer rounded-full border px-3.5 text-sm font-semibold ${on ? "border-accent bg-[#fff0e6] text-accent-dark" : "border-line-strong bg-white text-ink"}`}>{c}</button>; })}
              <button type="button" onClick={() => noteRef.current?.focus()} className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-line-strong bg-white px-3.5 text-sm font-semibold text-ink"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>Other</button>
            </div>
            <LField id="note" label="In the customer’s words" hint="Write it the way the customer said it. Hindi is fine."><textarea ref={noteRef} id="note" required rows={3} value={complaint} onChange={(e) => setComplaint(e.target.value)} className={FIELD_TEXTAREA} /></LField>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={toggleRec} aria-pressed={rec} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${rec ? "border-bad bg-[#fdecea] text-bad" : "border-line-strong bg-white text-ink"}`}>{rec ? "Stop recording" : "Record voice note"}</button>
              <span className="text-[13px] text-muted">{recErr ?? "Hold and speak. The mechanic can listen on the job card."}</span>
              {voiceUrl && <audio controls src={voiceUrl} className="h-10" />}
            </div>
          </FormSection>

          <FormSection title="3. Condition at drop-off">
            <div className={FIELD_GRID}>
              <LField id="odo" label="Odometer (km)" hint="Read it off the dashboard."><input id="odo" type="number" inputMode="numeric" min={0} value={km} onChange={(e) => setKm(e.target.value)} className={FIELD_INPUT} /></LField>
            </div>
            <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Fuel level</span><div role="radiogroup" aria-label="Fuel level" className="flex flex-wrap gap-4">{FUEL_LEVELS.map((l) => <label key={l} className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-[15px]"><input type="radio" name="fuel" checked={fuelLevel === l} onChange={() => setFuelLevel(l)} className="size-[18px]" />{l}</label>)}</div></div>
            <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Photos of the car</span><button type="button" disabled className="flex min-h-[72px] items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-paper text-sm font-semibold text-muted"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" /></svg>Drop photos or tap to add</button><span className={HINT}>Photos protect you if the customer says a scratch was not there before. Photo upload is not switched on yet.</span></div>
          </FormSection>

          {can("jobs.assign") && (
            <FormSection title="4. Who and when?">
              <div className={FIELD_GRID}>
                {staffQ.data && (
                  <LField id="mech" label="Assign mechanic" hint={light ? `${light.name.split(" ")[0]} has the lightest load.` : undefined}>
                    <select id="mech" value={mechanic} onChange={(e) => setMechanic(e.target.value)} className={FIELD_INPUT}>
                      <option value="">Decide later</option>
                      {staffQ.data.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}{jobsQ.data ? ` · ${load(s.id)} ${load(s.id) === 1 ? "job" : "jobs"} now` : ""}</option>)}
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
              <CheckRow ok={km !== "" && fuelLevel !== ""}>Odometer and fuel</CheckRow>
              <CheckRow ok={false}>Estimate is added on the next screen</CheckRow>
            </ul>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={sendWa} onChange={(e) => setSendWa(e.target.checked)} className="size-[18px]" />Create and send WhatsApp to customer</label>
            <div className="rounded-xl bg-[#d8f3e1] p-3 text-[13px] leading-relaxed text-ink">{waText}</div>
            <ErrorNote error={err} />
            <Btn type="submit" disabled={busy || !carOk || !complaint.trim()}>{busy ? "Creating…" : "Create job card"}</Btn>
            <ALink href="/app/jobs">Cancel</ALink>
          </section>
        </aside>
      </form>
    </Page>
  );
}
export default function NewJobPage() { return <PhoneSplit phone={<PhNewJob />}><Suspense fallback={<Loading />}><NewJob /></Suspense></PhoneSplit>; }
