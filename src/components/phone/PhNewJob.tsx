"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { normalizePlate, formatPlate } from "@/lib/plate";
import { ErrorNote } from "@/components/ui";
import { FIELD_INPUT, FIELD_TEXTAREA, carName } from "@/components/work";
import { PhDenied, PhTitle } from "./index";

/** Ph-NewJob: one column. Plate first, we find the customer, problem chips, odometer, fuel level, mechanic, Create job card. */
const COMPLAINTS = ["Brake noise", "Service due", "AC not cooling", "Engine light", "Tyre wear", "Dent or paint"];
const FUEL = ["E", "1/4", "1/2", "3/4", "F"];
const pill = (on: boolean) => `min-h-11 flex-none cursor-pointer rounded-full border px-4 text-sm font-semibold ${on ? "border-ink bg-ink text-paper" : "border-[#d4cec2] bg-white text-ink"}`;
export function PhNewJob() {
  const can = useCan(); const router = useRouter();
  const [plate, setPlate] = useState(""); const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [chips, setChips] = useState<string[]>([]); const [more, setMore] = useState(""); const [km, setKm] = useState(""); const [fuel, setFuel] = useState("");
  const [mech, setMech] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState<unknown>(null);
  const norm = normalizePlate(plate);
  const match = useQuery({ queryKey: ["plate", norm], queryFn: () => api.vehicles(norm), enabled: norm.length >= 6 });
  const staff = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: can("jobs.assign") && can("staff.view") });
  const found = match.data?.[0];
  const isNew = norm.length >= 6 && !match.isLoading && !found;
  if (!can("jobs.create")) return <PhDenied text="Only the owner and manager create job cards. Ask the owner if you need it. Roles are set in Staff and roles." />;
  const complaint = [...chips, more.trim()].filter(Boolean).join(". ");
  const ok = complaint !== "" && (!!found || (isNew && name.trim() !== "" && phone.trim() !== ""));
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setBusy(true);
    try {
      const odometerKm = km ? Number(km.replace(/\D/g, "")) : undefined;
      const body = found?.customerId ? { customerId: found.customerId, vehicleId: found.id, complaint, odometerKm } : { newCustomer: { name, phone }, newVehicle: { plate: norm }, complaint, odometerKm };
      let job = await api.createJob(body);
      if (mech) job = await api.assign(job.id, mech);
      if (fuel && can("jobs.edit")) job = await api.updateJob(job.id, { notes: `Fuel level: ${fuel}` });
      router.push(`/app/jobs/${job.id}`);
    } catch (x) { setErr(x); } finally { setBusy(false); }
  }
  return (
    <div className="flex flex-col gap-4">
      <PhTitle title="New job card" sub="Type the plate. We find the customer." />
      <form onSubmit={submit} className="flex flex-col gap-[18px]">
        <div className="flex flex-col gap-1.5"><label htmlFor="ph-plate" className="text-[13px] font-semibold text-ink-2">Number plate</label>
          <div className="flex items-stretch overflow-hidden rounded-lg border-2 border-ink bg-white"><span aria-hidden className="flex items-end bg-[#1d3f99] px-2 pb-1 text-[11px] font-semibold text-white">IND</span>
            <input id="ph-plate" value={plate} onChange={(e) => setPlate(e.target.value)} autoCapitalize="characters" autoComplete="off" placeholder="HR 26 AB 1234" className="h-[52px] min-w-0 flex-1 border-0 bg-transparent px-3 font-mono text-lg font-semibold uppercase tracking-[.06em]" /></div></div>
        {found && (
          <div role="status" className="flex items-center gap-3 rounded-xl bg-[#d8f3e1] px-3.5 py-3">
            <span aria-hidden className="grid size-10 flex-none place-items-center rounded-full bg-white text-sm font-bold text-[#135c32]">{(found.customer?.name ?? "?").split(" ").map((s) => s[0]).slice(0, 2).join("")}</span>
            <div className="flex flex-col"><span className="text-xs font-[650] uppercase tracking-[.06em] text-[#135c32]">Customer found</span><span className="text-base font-bold">{found.customer?.name}</span><span className="text-[13px] text-ink-2">{carName(found)}</span></div>
          </div>)}
        {isNew && (<div className="flex flex-col gap-2.5 rounded-xl bg-[#fdf0c8] px-3.5 py-3"><span className="text-sm font-semibold text-[#7a4b05]">New car, not in your records yet. Add the customer.</span>
          <input aria-label="Customer name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name" className={FIELD_INPUT} />
          <input aria-label="Phone (WhatsApp)" required type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (WhatsApp)" className={FIELD_INPUT} /></div>)}
        <div className="flex flex-col gap-2"><span id="ph-cmp" className="text-[13px] font-semibold text-ink-2">What is the problem?</span>
          <div role="group" aria-labelledby="ph-cmp" className="flex flex-wrap gap-2">{COMPLAINTS.map((c) => <button key={c} type="button" aria-pressed={chips.includes(c)} onClick={() => setChips((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))} className={pill(chips.includes(c))}>{c}</button>)}</div>
          <label htmlFor="ph-more" className="text-[13px] font-semibold text-ink-2">More about the problem</label>
          <textarea id="ph-more" rows={3} value={more} onChange={(e) => setMore(e.target.value)} placeholder="Anything else the customer said" className={FIELD_TEXTAREA} /></div>
        <div className="flex flex-col gap-1.5"><label htmlFor="ph-odo" className="text-[13px] font-semibold text-ink-2">Odometer (km)</label><input id="ph-odo" inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value)} className={FIELD_INPUT} /></div>
        <div className="flex flex-col gap-2"><span id="ph-fuel" className="text-[13px] font-semibold text-ink-2">Fuel level</span><div role="group" aria-labelledby="ph-fuel" className="flex gap-2">{FUEL.map((f) => <button key={f} type="button" aria-pressed={fuel === f} onClick={() => setFuel(f)} className={pill(fuel === f)}>{f}</button>)}</div></div>
        {(staff.data ?? []).length > 0 && <div className="flex flex-col gap-2"><span id="ph-mech" className="text-[13px] font-semibold text-ink-2">Give to mechanic</span>
          <div role="group" aria-labelledby="ph-mech" className="flex flex-wrap gap-2">{(staff.data ?? []).filter((s) => s.active).map((s) => <button key={s.id} type="button" aria-pressed={mech === s.id} onClick={() => setMech(mech === s.id ? "" : s.id)} className={pill(mech === s.id)}>{s.name.split(" ")[0]}</button>)}</div></div>}
        <ErrorNote error={err} />
        <button type="submit" disabled={!ok || busy} className="min-h-[52px] cursor-pointer rounded-xl border-0 bg-accent text-base font-semibold text-white disabled:opacity-50">Create job card</button>
      </form>
    </div>
  );
}
