"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Vehicle } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { normalizePlate, formatPlate } from "@/lib/plate";
import { ErrorNote } from "@/components/ui";
import { FIELD_INPUT, FIELD_TEXTAREA, carName } from "@/components/work";
import { steps } from "@/lib/steps";
import { JobTypeTabs } from "@/components/jobflow/JobTypeTabs";
import { FoundActions, type LookupContext, type LookupExtras } from "@/components/jobflow/FoundActions";
import { PhDenied, PhTitle } from "./index";
import { PhoneError, PhoneOwner, phoneOwnerOf } from "@/components/jobflow/PhoneFields";
import { validMobile } from "@/lib/phone";
import { canTakeJobs } from "@/lib/staff";

/** Ph-NewJob: one column. Plate first, we find the customer, problem chips, mechanic, Save and go to estimate. */
const COMPLAINTS = [tk("Brake noise"), tk("Service due"), tk("AC not cooling"), tk("Engine light"), tk("Tyre wear"), tk("Dent or paint")];
const pill = (on: boolean) => `min-h-11 flex-none cursor-pointer rounded-full border px-4 text-sm font-semibold ${on ? "border-ink bg-ink text-paper" : "border-[#d4cec2] bg-white text-ink"}`;
export function PhNewJob() {
  const tr = useT();
  const can = useCan(); const router = useRouter();
  const [plate, setPlate] = useState(""); const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [makeModel, setMakeModel] = useState("");
  const [chips, setChips] = useState<string[]>([]); const [more, setMore] = useState("");
  const qc = useQueryClient();
  const [phoneTyped, setPhoneTyped] = useState(""); const [separate, setSeparate] = useState(false); const [ownerSame, setOwnerSame] = useState(false);
  const [mech, setMech] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState<unknown>(null);
  const names = useQuery({ queryKey: ["service-names"], queryFn: api.serviceNames, enabled: can("jobs.create") });
  const own = !!names.data?.fromCatalogue; // the garage's own service names are shown as typed
  const options = own ? names.data!.services.map((s) => s.name) : COMPLAINTS;
  const norm = normalizePlate(plate);
  const mechanic = useMe().data?.role.key === "mechanic";
  const match = useQuery({
    queryKey: ["plate", norm, mechanic], enabled: norm.length >= 6,
    queryFn: async () => {
      if (!mechanic) return api.vehicles(norm);
      const r = await steps.lookup(norm);
      return r.customer ? r.vehicles.map((v: Vehicle) => ({ ...v, customerId: r.customer.id, customer: r.customer })) as Vehicle[] : [];
    },
  });
  const staff = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: can("jobs.assign") && can("staff.view") });
  const found = match.data?.[0];
  const phoneKey = can("customers.phone") && phoneTyped.replace(/\D/g, "").length === 10 ? phoneTyped.replace(/\D/g, "") : "";
  // open job, today's booking, unpaid balance, sold car: same answer as the desktop lookup
  const extra = useQuery({ queryKey: ["lookup", norm, phoneKey], queryFn: () => (phoneKey ? steps.lookup(norm, phoneKey) : steps.lookup(norm)), enabled: norm.length >= 6 && !!found });
  const ctx: LookupContext = extra.data ?? {};
  const car = (extra.data?.vehicles ?? [])[0] as (LookupExtras & { id: string; plate: string }) | undefined;
  const isNew = norm.length >= 6 && !match.isLoading && !found;
  if (!can("jobs.create")) return <PhDenied text={tr("Your role cannot create job cards. Ask the owner if you need it. Roles are set in Staff and roles.")} />;
  const complaint = [...chips, more.trim()].filter(Boolean).join(". ");
  const blocked = (!!car?.openJob && !separate) || (!!ctx.ownerMismatch && !ownerSame);
  const ok = !blocked && complaint !== "" && (!!found || (isNew && name.trim() !== "" && validMobile(phone)));
  async function submit(e: React.FormEvent) {
    e.preventDefault(); await save();
  }
  async function save(useCustomerId?: string) {
    setErr(null); setBusy(true);
    try {
      const [make, ...rest] = makeModel.trim().split(/\s+/);
      const body = found?.customerId ? { customerId: found.customerId, vehicleId: found.id, complaint, ...(separate && car?.openJob ? { allowSeparate: true } : {}), ...(mech ? { mechanicId: mech } : {}) } : { ...(useCustomerId ? { customerId: useCustomerId } : { customer: { name, phone, type: "person" as const } }), vehicle: { plate: norm, ...(make ? { make } : {}), ...(rest.length ? { model: rest.join(" ") } : {}) }, complaint, ...(mech ? { mechanicId: mech } : {}) };
      const job = await api.createJob(body);
      router.push(`/app/jobs/${job.id}`);
    } catch (x) { setErr(x); } finally { setBusy(false); }
  }
  return (
    <div className="flex flex-col gap-4">
      <PhTitle title={tr("New job card")} sub={tr("Type the plate. We find the customer.")} />
      {can("bills.create") && <JobTypeTabs quick={false} />}
      <form onSubmit={submit} className="flex flex-col gap-[18px]">
        <div className="flex flex-col gap-1.5"><label htmlFor="ph-plate" className="text-[13px] font-semibold text-ink-2">{tr("Number plate")}</label>
          <div className="flex items-stretch overflow-hidden rounded-lg border-2 border-ink bg-white"><span aria-hidden className="flex items-end bg-[#1d3f99] px-2 pb-1 text-[11px] font-semibold text-white">{tr("IND")}</span>
            <input id="ph-plate" value={plate} onChange={(e) => setPlate(e.target.value)} autoCapitalize="characters" autoComplete="off" placeholder="HR 26 AB 1234" className="h-[52px] min-w-0 flex-1 border-0 bg-transparent px-3 font-mono text-lg font-semibold uppercase tracking-[.06em]" /></div></div>
        {found && (
          <div role="status" className="flex items-center gap-3 rounded-xl bg-[#d8f3e1] px-3.5 py-3">
            <span aria-hidden className="grid size-10 flex-none place-items-center rounded-full bg-white text-sm font-bold text-[#135c32]">{(found.customer?.name ?? "?").split(" ").map((s) => s[0]).slice(0, 2).join("")}</span>
            <div className="flex flex-col"><span className="text-xs font-[650] uppercase tracking-[.06em] text-[#135c32]">{tr("Customer found")}</span><span className="text-base font-bold">{found.customer?.name}</span><span className="text-[13px] text-ink-2">{carName(found)}</span></div>
          </div>)}
        {found && extra.data && (
          <>
            {can("customers.phone") && <div className="flex flex-col gap-1.5"><label htmlFor="ph-phone" className="text-[13px] font-semibold text-ink-2">{tr("Customer phone, if different")}</label>
              <input id="ph-phone" type="tel" inputMode="numeric" value={phoneTyped} onChange={(e) => { setPhoneTyped(e.target.value); setOwnerSame(false); }} placeholder={tr("Optional")} className={FIELD_INPUT} /></div>}
            <FoundActions vehicle={car ?? null} ctx={ctx} separate={separate} onSeparate={setSeparate} ownerSame={ownerSame} onOwnerSame={() => setOwnerSame(true)} typedPhone={phoneKey}
              onMoved={() => { setOwnerSame(false); setPhoneTyped(""); void qc.invalidateQueries({ queryKey: ["lookup"] }); void qc.invalidateQueries({ queryKey: ["plate"] }); }}
              onAddText={(t) => setMore((m) => (m.includes(t) ? m : m ? `${m}. ${t}` : t))} onStart={() => document.getElementById("ph-more")?.focus()} quickHref={can("bills.create") ? `/app/jobs/quick?q=${encodeURIComponent(norm)}` : undefined} />
          </>
        )}
        {isNew && (<div className="flex flex-col gap-2.5 rounded-xl bg-[#fdf0c8] px-3.5 py-3"><span className="text-sm font-semibold text-[#7a4b05]">{tr("New car, not in your records yet. Add the customer.")}</span>
          <input aria-label={tr("Customer name")} required value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("Customer name")} className={FIELD_INPUT} />
          <input aria-label={tr("Phone (WhatsApp)")} required type="tel" inputMode="numeric" value={phone} onChange={(e) => { setPhone(e.target.value); if (phoneOwnerOf(err)) setErr(null); }} id="ph-newphone" placeholder={tr("Phone (WhatsApp)")} className={FIELD_INPUT} /><PhoneError value={phone} />
          <input aria-label={tr("Make and model")} value={makeModel} onChange={(e) => setMakeModel(e.target.value)} placeholder={tr("Make and model, e.g. Maruti Baleno")} className={FIELD_INPUT} /></div>)}
        <div className="flex flex-col gap-2"><span id="ph-cmp" className="text-[13px] font-semibold text-ink-2">{tr("What is the problem?")}</span>
          <div role="group" aria-labelledby="ph-cmp" className="flex flex-wrap gap-2">{options.map((c) => <button key={c} type="button" aria-pressed={chips.includes(c)} onClick={() => setChips((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))} className={pill(chips.includes(c))}>{own ? c : tr(c)}</button>)}</div>
          <label htmlFor="ph-more" className="text-[13px] font-semibold text-ink-2">{tr("More about the problem")}</label>
          <textarea id="ph-more" rows={3} value={more} onChange={(e) => setMore(e.target.value)} placeholder={tr("Anything else the customer said")} className={FIELD_TEXTAREA} /></div>
        {(staff.data ?? []).some(canTakeJobs) && <div className="flex flex-col gap-2"><span id="ph-mech" className="text-[13px] font-semibold text-ink-2">{tr("Give to mechanic")}</span>
          <div role="group" aria-labelledby="ph-mech" className="flex flex-wrap gap-2">{(staff.data ?? []).filter(canTakeJobs).map((s) => <button key={s.id} type="button" aria-pressed={mech === s.id} onClick={() => setMech(mech === s.id ? "" : s.id)} className={pill(mech === s.id)}>{s.name.split(" ")[0]}</button>)}</div></div>}
        {phoneOwnerOf(err) ? <PhoneOwner owner={phoneOwnerOf(err)!} busy={busy} onUse={() => void save(phoneOwnerOf(err)!.customerId)} onChange={() => { setErr(null); setPhone(""); document.getElementById("ph-newphone")?.focus(); }} /> : <ErrorNote error={err} />}
        <button type="submit" disabled={!ok || busy} className="min-h-[52px] cursor-pointer rounded-xl border-0 bg-accent text-base font-semibold text-white disabled:opacity-50">{tr("Save and go to estimate")}</button>
      </form>
    </div>
  );
}
