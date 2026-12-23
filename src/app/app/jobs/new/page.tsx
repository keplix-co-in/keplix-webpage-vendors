"use client";
import { useT, tk } from "@/lib/i18n";
import { errorText } from "@/lib/serverText";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PhoneSplit } from "@/components/phone";
import { PhNewJob } from "@/components/phone/PhNewJob";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { formatPlate, normalizePlate } from "@/lib/plate";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, ASIDE_CARD, Btn, CheckRow, FIELD_GRID, FIELD_INPUT, FIELD_TEXTAREA, FORM_ASIDE, FORM_COLS, FORM_MAIN, FormSection, LField, NoAccess, Page, TitleBlock, carName } from "@/components/work";
import { JobSteps, Ico, ICON } from "@/components/steps";
import { JobTypeTabs } from "@/components/jobflow/JobTypeTabs";
import { Lookup, type LookupState } from "@/components/jobflow/Lookup";
import { FoundActions, type LookupContext, type LookupExtras } from "@/components/jobflow/FoundActions";
import { Belongings, BodyMarks, PhotoSlots, SignPad, VoiceNote, PHOTO_SLOTS, type Mark, type Signature } from "@/components/jobflow/CheckIn";
import { istLocalToIso } from "@/lib/dates";
import { steps, waLink } from "@/lib/steps";
import { PhoneError, PhoneOwner, phoneOwnerOf } from "@/components/jobflow/PhoneFields";
import { validMobile } from "@/lib/phone";
import { canTakeJobs } from "@/lib/staff";

const FUELS = ["petrol", "diesel", "cng", "ev", "lpg", "hybrid"] as const;
const CHIPS = [tk("Periodic service"), tk("Brake noise"), tk("AC not cooling"), tk("Engine light on"), tk("Vibration"), tk("Dent and paint"), tk("Battery"), tk("Tyres")];
const firstOf = (n?: string | null) => (n ?? "").trim().split(/\s+/)[0] ?? "";
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

function NewJob() {
  const tr = useT();
  const router = useRouter(); const qc = useQueryClient();
  const sp = useSearchParams();
  const can = useCan();
  const { data: me } = useMe();
  const presetCust = sp.get("customerId") ?? undefined;
  const presetVeh = sp.get("vehicleId") ?? undefined;
  const apptId = sp.get("appointmentId") ?? undefined;
  const [presetSeparate, setPresetSeparate] = useState(false);
  const known = useQuery({ queryKey: ["customer", presetCust], queryFn: () => api.customer(presetCust!), enabled: !!presetCust });
  // a booking can arrive without a car: the customer is known, the car is picked or added here
  const preset = !!presetCust && (!!presetVeh || !!apptId);
  const [pickedVeh, setPickedVeh] = useState(""); const [newPlate, setNewPlate] = useState("");
  const onlyCar = known.data?.vehicles?.length === 1 && !newPlate ? known.data.vehicles[0]!.id : "";
  const presetCar = presetVeh ?? (preset ? pickedVeh || onlyCar : "");
  const presetVehicle = known.data?.vehicles?.find((v) => v.id === presetCar);
  // The same "what is going on with this car" answer as the lookup box gives, for a car that arrives already picked.
  const presetLookup = useQuery({ queryKey: ["lookup", presetVehicle?.plate, ""], queryFn: () => steps.lookup(presetVehicle!.plate), enabled: preset && !!presetVehicle?.plate });
  const presetExtras = (presetLookup.data?.vehicles ?? []).find((v: { id: string }) => v.id === presetCar) as (LookupExtras & { id: string; plate: string }) | undefined;
  const [lk, setLk] = useState<LookupState>({ q: "", customer: null, vehicle: null, isNew: false, addCar: false });
  const [type, setType] = useState<"person" | "company">("person");
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [company, setCompany] = useState(""); const [gstin, setGstin] = useState("");
  const [extra, setExtra] = useState({ street: "", city: "", pincode: "", contactName: "", contactPhone: "" });
  const extraFilled = () => Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
  const [makeModel, setMakeModel] = useState(""); const [yearFuel, setYearFuel] = useState("");
  const [complaint, setComplaint] = useState(sp.get("complaint") ?? ""); const [voice, setVoice] = useState("");
  const [marks, setMarks] = useState<Mark[]>([]); const [photos, setPhotos] = useState<Record<string, string>>({}); const [belong, setBelong] = useState<string[]>([]);
  const [mechanic, setMechanic] = useState(""); const [promise, setPromise] = useState(""); const [sign, setSign] = useState<Signature | null>(null);
  const [err, setErr] = useState<unknown>(null); const [busy, setBusy] = useState(false);
  const names = useQuery({ queryKey: ["service-names"], queryFn: api.serviceNames, enabled: can("jobs.create") });
  // the garage's own services; the common problems only until the catalogue has something
  const chips = names.data?.fromCatalogue ? names.data.services.map((s) => s.name) : CHIPS;
  const addToOpen = async (jobId: string) => {
    setErr(null); setBusy(true);
    try { await api.arriveAppointment(apptId!, { existingJobId: jobId, ...(vehicleId ? { vehicleId } : {}) }); void qc.invalidateQueries({ queryKey: ["appointments"] }); router.push(`/app/jobs/${jobId}`); }
    catch (x) { setErr(x); } finally { setBusy(false); }
  };
  const staffQ = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: can(["jobs.assign"]) && can("staff.view") });
  const jobsQ = useQuery({ queryKey: ["jobs", "load"], queryFn: () => api.jobs(), enabled: can("jobs.create") && can("jobs.view_all") });
  const load = (id: string) => (jobsQ.data ?? []).filter((j) => j.assignedTo?.id === id && !["delivered", "cancelled"].includes(j.status)).length;

  if (!can("jobs.create")) return <Page><NoAccess need={tr("Create job")} phone={tr("Your role cannot create job cards. Ask the owner if you need it. Roles are set in Staff and roles.")} role={me?.role.name} person={me?.user.name} /></Page>;

  // A customer opened from a customer page or an appointment arrives with the car already picked.
  const presetCtx: LookupContext = presetLookup.data ?? {};
  const customerId = preset ? presetCust : lk.customer?.id;
  const vehicleId = preset ? presetCar || undefined : lk.vehicle?.id;
  const blocked = preset ? !!presetExtras?.openJob && !presetSeparate : !!lk.blocked;
  const separate = preset ? !!presetExtras?.openJob && presetSeparate : !!lk.separate;
  const addText = (t: string) => setComplaint((c) => (c.includes(t) ? c : c ? `${c}. ${t}` : t));
  const startJob = () => { const el = document.getElementById("note"); el?.scrollIntoView?.({ behavior: "smooth", block: "center" }); el?.focus(); };
  const needsCar = !vehicleId && (preset || lk.isNew || lk.addCar);
  const plateTyped = normalizePlate(preset ? newPlate : lk.q);
  const custName = preset ? known.data?.name : lk.customer?.name ?? name;
  const custPhone = preset ? known.data?.phone : lk.customer?.phone ?? phone;
  const carLabel = preset ? carName(presetVehicle) : lk.vehicle ? carName(lk.vehicle) : makeModel || "car";
  const plateShown = formatPlate(preset ? presetVehicle?.plate : lk.vehicle?.plate ?? plateTyped);
  const waText = `Namaste ${firstOf(custName)} ji, your ${carLabel}${plateShown !== "—" ? ` (${plateShown})` : ""} is received at ${me?.garage.name ?? "our garage"}. We will send the estimate shortly.`;
  const carOk = !!vehicleId || (needsCar && plateTyped.length >= 6 && (preset || makeModel.trim() !== ""));
  const custOk = preset || !!customerId || (lk.isNew && name.trim() !== "" && validMobile(phone) && (type === "person" || company.trim() !== ""));
  const mechs = (staffQ.data ?? []).filter((s) => canTakeJobs(s) && jobsQ.data);
  const light = mechs.length > 1 ? [...mechs].sort((a, b) => load(a.id) - load(b.id))[0] : undefined;
  const toggle = (c: string) => setComplaint((t) => (t.includes(c) ? t.replace(c, "").replace(/^[,.\s]+|[,.\s]+$/g, "").replace(/\s{2,}/g, " ") : t ? `${t}. ${c}` : c));

  async function submit(e: React.FormEvent) {
    e.preventDefault(); await save();
  }
  /** useCustomerId: the counter said "Use X" for a phone saved under another name. */
  async function save(useCustomerId?: string) {
    setErr(null); setBusy(true);
    try {
      const [make, ...rest] = makeModel.trim().split(/\s+/);
      const fuel = FUELS.find((f) => yearFuel.toLowerCase().includes(f));
      const body = {
        complaint, ...(apptId && can("appointments.manage") ? { appointmentId: apptId } : {}), ...(separate ? { allowSeparate: true } : {}), ...(voice.trim() ? { voiceNoteText: voice.trim() } : {}), ...(mechanic ? { mechanicId: mechanic } : {}), ...(promise ? { promisedAt: istLocalToIso(promise) } : {}),
        ...(customerId || useCustomerId ? { customerId: customerId ?? useCustomerId } : { customer: { name, phone, type, ...extraFilled(), ...(type === "company" ? { companyName: company, ...(gstin.trim() ? { gstin: gstin.trim().toUpperCase() } : {}) } : {}) } }),
        ...(vehicleId ? { vehicleId } : { vehicle: { plate: plateTyped, ...(make ? { make } : {}), ...(rest.length ? { model: rest.join(" ") } : {}), ...(fuel ? { fuel } : {}) } }),
      };
      const job = await api.createJob(body);
      // The job exists from here on: a later failure must not leave the form open (a second Save would make a second job).
      const failed: string[] = [];
      const attempt = async (what: string, run: () => Promise<unknown>) => { try { await run(); return true; } catch (x) { failed.push(`${what} (${errorText(tr, x)})`); return false; } };
      // Check-in details: marks, belongings, then photos and the signature (the signature needs the saved check-in).
      const saved = await attempt(tr("marks and belongings"), () => steps.saveCheckin(job.id, { marks, belongings: belong, complaintText: complaint || null }));
      for (const [slot, dataUrl] of Object.entries(photos)) await attempt(tr("photo {a}", { a: slot }), () => steps.addPhoto(job.id, { area: "checkin", slot, label: slot, dataUrl }));
      if (sign) {
        if (saved) await attempt(tr("signature"), () => steps.sign(job.id, { ...sign, name: sign.name.trim() || custName?.trim() || "Customer" }));
        else failed.push(tr("signature (check-in was not saved)"));
      }
      if (failed.length) sessionStorage.setItem(`job-warn-${job.id}`, tr("The job was created, but these were not saved: {a}.", { a: failed.join(", ") }));
      if (apptId) void qc.invalidateQueries({ queryKey: ["appointments"] });
      router.push(`/app/jobs/${job.id}`);
    } catch (x) { setErr(x); } finally { setBusy(false); }
  }

  return (
    <>
      <JobSteps active="new" />
      <Page>
        <TitleBlock title={tr("New job and check-in")} subtitle={tr("Step 1 of 4. Type the number plate or phone number. Known cars fill in by themselves. New cars are added right here.")}>
          <ALink href="/app/jobs"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>{tr("Back to jobs")}</ALink>
        </TitleBlock>
        <JobTypeTabs quick={false} />
        <span className="-mt-3 text-[13px] text-muted">{tr("Full job = 4 steps, with an estimate the customer approves. Quick job = one screen for small work like a puncture or a bulb.")}</span>
        <form onSubmit={submit} className={FORM_COLS}>
          <div className={FORM_MAIN}>
            <FormSection title={tr("1. Find the car and customer")} hint={tr("Use one box: number plate or phone number. If we know it, the customer and car fill in. If not, add them below. No separate add-customer step.")}>
              {preset ? (
                <>
                  <div className="flex flex-wrap items-center gap-4 rounded-xl bg-[#d8f3e1] px-4 py-3.5">
                    <div className="flex flex-col gap-1"><span className="text-xs font-[650] uppercase tracking-[.06em] text-ok">{tr("Found in your records")}</span><span className="font-heading text-xl font-bold">{presetVehicle ? `${carName(presetVehicle)} · ${formatPlate(presetVehicle.plate)}` : tr("Pick or add the car")}</span><span className="text-sm">{known.data?.name ?? tr("Customer")}</span></div>
                  </div>
                  <ErrorNote error={known.error} />
                  {!presetVeh && known.data && (
                    <div className="flex flex-col gap-2">
                      {!!known.data.vehicles?.length && <div role="group" aria-label={tr("Pick a car")} className="flex flex-wrap gap-2">{known.data.vehicles.map((v) => <button key={v.id} type="button" aria-pressed={presetCar === v.id} onClick={() => { setPickedVeh(v.id); setNewPlate(""); setPresetSeparate(false); }} className={`min-h-11 cursor-pointer rounded-xl border-[1.5px] px-3.5 text-sm font-semibold ${presetCar === v.id ? "border-accent bg-[#fff0e6]" : "border-line-strong bg-white"}`}>{carName(v)} · {formatPlate(v.plate)}</button>)}</div>}
                      <LField id="pplate" label={known.data.vehicles?.length ? tr("Or a new car: number plate") : tr("Number plate")}><input id="pplate" value={newPlate} onChange={(e) => { setNewPlate(e.target.value); setPickedVeh(""); }} className={`${FIELD_INPUT} uppercase`} /></LField>
                    </div>
                  )}
                  {presetExtras && (
                    <>
                      <FoundActions vehicle={presetExtras} ctx={{ udhaar: presetCtx.udhaar }} separate={presetSeparate} onSeparate={setPresetSeparate} ownerSame onOwnerSame={() => undefined} typedPhone="" onMoved={() => undefined} onAddText={addText} onStart={startJob} hideStart />
                      {apptId && presetExtras.openJob && !presetSeparate && can("appointments.manage") && <Btn kind="secondary" disabled={busy} onClick={() => void addToOpen(presetExtras.openJob!.id)}>{tr("Put this booking on job #{a}", { a: presetExtras.openJob.number })}</Btn>}
                    </>
                  )}
                </>
              ) : <Lookup onChange={setLk} initial={sp.get("q") ?? ""} actions={{ onAddText: addText, onStart: () => { const n = document.getElementById("note"); n?.scrollIntoView({ behavior: "smooth", block: "center" }); n?.focus(); }, phoneCheck: can("customers.phone") }} />}
              {(preset ? needsCar && !!newPlate.trim() : lk.isNew || lk.addCar) && (
                <div className={FIELD_GRID}>
                  {!preset && lk.isNew && <>
                    <div role="radiogroup" aria-label={tr("Customer type")} className="col-span-full flex gap-2">
                      {([["person", tr("Person")], ["company", tr("Company")]] as const).map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={type === v} onClick={() => setType(v)} className={`min-h-10 cursor-pointer rounded-full border px-4 text-sm font-semibold ${type === v ? "border-accent bg-[#fff0e6] text-accent-dark" : "border-line-strong bg-white text-ink"}`}>{l}</button>)}
                    </div>
                    <LField id="cname" label={tr("Customer name")}><input id="cname" required value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("e.g. Meera Kapoor")} className={FIELD_INPUT} /></LField>
                    <LField id="cphone" label={tr("Phone (WhatsApp)")} hint={tr("Estimate and bill links go to this number.")}><input id="cphone" required type="tel" inputMode="numeric" value={phone} onChange={(e) => { setPhone(e.target.value); if (phoneOwnerOf(err)) setErr(null); }} placeholder={tr("98XXX XXXXX")} className={FIELD_INPUT} /><PhoneError value={phone} /></LField>
                    {type === "company" && <>
                      <LField id="ccompany" label={tr("Company name")}><input id="ccompany" required value={company} onChange={(e) => setCompany(e.target.value)} className={FIELD_INPUT} /></LField>
                      <LField id="cgstin" label="GSTIN" hint={tr("Optional. It goes on the tax invoice.")}><input id="cgstin" value={gstin} onChange={(e) => setGstin(e.target.value)} maxLength={15} className={`${FIELD_INPUT} uppercase`} /></LField>
                    </>}
                  </>}
                  <LField id="cmake" label={tr("Make and model")}><input id="cmake" value={makeModel} onChange={(e) => setMakeModel(e.target.value)} placeholder={tr("e.g. Maruti Baleno")} className={FIELD_INPUT} /></LField>
                  <LField id="cyear" label={tr("Year and fuel (optional)")}><input id="cyear" value={yearFuel} onChange={(e) => setYearFuel(e.target.value)} placeholder={tr("e.g. 2020 petrol")} className={FIELD_INPUT} /></LField>
                  {!preset && lk.addCar && <LField id="cplate" label={tr("Number plate")}><input id="cplate" readOnly value={formatPlate(plateTyped)} className={FIELD_INPUT} /></LField>}
                  {!preset && lk.isNew && <>
                    {([["street", tr("Address"), tr("House, street, area")], ["city", tr("City"), ""], ["pincode", tr("Pincode"), tr("6 digits")], ["contactName", tr("Second contact name"), tr("Family member or driver")], ["contactPhone", tr("Second contact phone"), ""]] as const).map(([k, label, ph]) => (
                      <LField key={k} id={`c-${k}`} label={label} hint={k === "street" ? tr("Optional. Ask only for what the customer is happy to give.") : tr("Optional")}><input id={`c-${k}`} value={extra[k]} placeholder={ph} inputMode={k === "pincode" || k === "contactPhone" ? "numeric" : undefined} pattern={k === "pincode" ? "[0-9]{6}" : undefined} onChange={(e) => setExtra({ ...extra, [k]: e.target.value })} className={FIELD_INPUT} /></LField>
                    ))}
                  </>}
                </div>
              )}
            </FormSection>

            <FormSection title={tr("2. What is the problem?")}>
              <div className="flex flex-wrap gap-2">
                {chips.map((c) => { const on = complaint.includes(c); return <button key={c} type="button" aria-pressed={on} onClick={() => toggle(c)} className={`min-h-10 cursor-pointer rounded-full border px-3.5 text-sm font-semibold ${on ? "border-accent bg-[#fff0e6] text-accent-dark" : "border-line-strong bg-white text-ink"}`}>{tr(c)}</button>; })}
              </div>
              <LField id="note" label={tr("In the customer’s words")} hint={tr("Write it the way the customer said it. Hindi is fine.")}><textarea id="note" required rows={3} value={complaint} onChange={(e) => setComplaint(e.target.value)} className={FIELD_TEXTAREA} /></LField>
              <VoiceNote value={voice} onChange={setVoice} />
            </FormSection>

            <FormSection title={tr("3. Marks on the body")}><BodyMarks marks={marks} onChange={setMarks} /></FormSection>
            <FormSection title={tr("4. Photos")}><span className="text-[13px] text-ink-2">{tr("{a} of {b} taken · 4 needed", { a: Object.keys(photos).length, b: PHOTO_SLOTS.length })}</span><PhotoSlots photos={photos} onChange={setPhotos} /></FormSection>
            <FormSection title={tr("5. Things left in the car")}><Belongings value={belong} onChange={setBelong} /></FormSection>

            {can("jobs.assign") && (
              <FormSection title={tr("6. Who and when?")}>
                <div className={FIELD_GRID}>
                  {staffQ.data && (
                    <div className="flex flex-col gap-1.5">
                      <span id="mech-l" className="text-[13px] font-semibold text-ink-2">{tr("Assign mechanic")}</span>
                      <div role="group" aria-labelledby="mech-l" className="flex flex-wrap gap-2">
                        {staffQ.data.filter(canTakeJobs).map((s) => { const on = mechanic === s.id; return (
                          <button key={s.id} type="button" aria-pressed={on} onClick={() => setMechanic(on ? "" : s.id)} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border-[1.5px] px-3 py-1 text-left text-ink ${on ? "border-accent bg-[#fff0e6]" : "border-line-strong bg-white"}`}>
                            <span aria-hidden className="grid size-7 place-items-center rounded-full bg-[#17140f] text-[11px] font-bold text-[#faf8f4]">{initials(s.name)}</span>
                            <span className="flex flex-col"><span className="text-sm font-[650]">{s.name}</span>{jobsQ.data && <span className="text-xs text-ink-2">{load(s.id)} {load(s.id) === 1 ? "job" : "jobs"} {tr("now")}</span>}</span>
                          </button>
                        ); })}
                        <button type="button" aria-pressed={mechanic === ""} onClick={() => setMechanic("")} className={`min-h-11 cursor-pointer rounded-xl border-[1.5px] px-3.5 text-sm font-semibold ${mechanic === "" ? "border-accent bg-[#fff0e6]" : "border-line-strong bg-white"}`}>{tr("Decide later")}</button>
                      </div>
                      <span className="text-[13px] text-muted">{light ? tr("{a} has the lightest load. ", { a: light.name.split(" ")[0] }) : ""}{tr("You can change the mechanic later on the job card.")}</span>
                    </div>
                  )}
                  <LField id="promise" label={tr("Promised by")} hint={tr("Shown to the customer on their status link.")}><input id="promise" type="datetime-local" value={promise} onChange={(e) => setPromise(e.target.value)} className={FIELD_INPUT} /></LField>
                </div>
              </FormSection>
            )}
          </div>

          <aside className={FORM_ASIDE} aria-label={tr("Summary")}>
            <section className={ASIDE_CARD}>
              <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Ready to create")}</h2>
              <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm">
                <CheckRow ok={custOk && carOk && !blocked}>{tr("Car and customer")}</CheckRow>
                <CheckRow ok={complaint.trim() !== ""}>{tr("Problem described")}</CheckRow>
                <CheckRow ok={marks.length > 0 || Object.keys(photos).length > 0 || belong.length > 0}>{tr("Marks, photos and belongings")}</CheckRow>
                <CheckRow ok={false}>{tr("Estimate is added on the next step")}</CheckRow>
              </ul>
              <a href={waLink(custPhone, waText)} target="_blank" rel="noreferrer" aria-disabled={!custPhone} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink no-underline"><Ico d={ICON.send} />{tr("Send updates on WhatsApp")}</a>
              <span className="text-[13px] text-muted">{tr("This opens WhatsApp with a ready message to the customer. You only tap Send.")}</span>
              <div className="rounded-xl bg-[#d8f3e1] p-3 text-[13px] leading-relaxed text-ink">{waText}</div>
            </section>
            <section className={ASIDE_CARD}>
              <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Customer signature")}</h2>
              <SignPad name={custName ?? ""} value={sign} onChange={setSign} />
            </section>
            {phoneOwnerOf(err) ? <PhoneOwner owner={phoneOwnerOf(err)!} busy={busy} onUse={() => void save(phoneOwnerOf(err)!.customerId)} onChange={() => { setErr(null); setPhone(""); document.getElementById("cphone")?.focus(); }} /> : <ErrorNote error={err} />}
            <div className="flex flex-col gap-2.5">
              <Btn type="submit" disabled={busy || blocked || !custOk || !carOk || !complaint.trim()}><Ico d={ICON.check} />{busy ? tr("Creating…") : tr("Save and go to estimate")}</Btn>
              <ALink href="/app/jobs">{tr("Cancel")}</ALink>
            </div>
          </aside>
        </form>
      </Page>
    </>
  );
}
function Screens() {
  // a booking carries the customer, car and service: phones use the same filled-in form, so nothing is retyped
  return useSearchParams().get("appointmentId") ? <NewJob /> : <PhoneSplit phone={<PhNewJob />}><NewJob /></PhoneSplit>;
}
export default function NewJobPage() { return <Suspense fallback={<Loading />}><Screens /></Suspense>; }
