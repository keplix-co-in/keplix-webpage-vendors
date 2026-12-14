"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { apiC, apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Btn, Chip, FIELD_INPUT, FIELD_TEXTAREA, LField, NoAccess, Page, Plate, Section, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, carName, jobNo } from "@/components/work";
import { Back } from "@/components/work/crm";
import { formatPaise } from "@/lib/money";
import { fmtDate } from "@/lib/dates";

const VG = "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]";
const TABS = ["Jobs", "Bills & Udhaar", "Complaints", "Reminders"] as const;
const mon = (d: string) => new Date(d).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/** One customer: details (editable), vehicles with last service and next due, history tabs. Mechanics are refused by the server. */
export default function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const allowed = can("customers.view"); const edit = can("customers.edit");
  const q = useQuery({ queryKey: ["customers", "one", id], queryFn: () => apiE.customerFull(id), enabled: allowed });
  const rem = useQuery({ queryKey: ["crm", "reminders"], queryFn: apiC.reminders, enabled: allowed && can("appointments.manage") });
  const [tab, setTab] = useState<(typeof TABS)[number]>("Jobs"); const [panel, setPanel] = useState(false);
  const [d, setD] = useState<{ type: "person" | "company"; name: string; phone: string; companyName: string; gstin: string; contactName: string; street: string; city: string; state: string; pincode: string } | null>(null);
  const [v, setV] = useState({ plate: "", make: "", fuel: "", km: "" }); const [note, setNote] = useState<string | null>(null);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["customers"] });
  const add = useMutation({ mutationFn: () => { const [make, ...rest] = v.make.trim().split(/\s+/); return api.addVehicle(id, { plate: v.plate, make: make || undefined, model: rest.join(" ") || undefined, fuel: v.fuel || undefined, odometerKm: v.km ? Number(v.km.replace(/,/g, "")) : undefined }); }, onSuccess: () => { setPanel(false); setV({ plate: "", make: "", fuel: "", km: "" }); refresh(); } });
  const patch = useMutation({ mutationFn: (b: Parameters<typeof apiE.patchCustomer>[1]) => apiE.patchCustomer(id, b), onSuccess: () => { setNote(null); setD(null); refresh(); } });
  if (!allowed) return <Page><NoAccess need="View customers" phone="Customer details and phone numbers are for the counter and accounts. Roles are set by the owner in Staff and roles." role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Loading />;
  const c = q.data;
  if (!c) return <ErrorNote error={q.error ?? new Error("Not found")} />;
  const jobs = c.jobs ?? []; const bills = c.bills ?? []; const cars = c.vehicles ?? [];
  const company = (d?.type ?? c.type) === "company"; const first = c.name.split(/\s+/)[0];
  const cur = d ?? { type: c.type ?? "person", name: c.name, phone: c.phone ?? "", companyName: c.companyName ?? "", gstin: c.gstin ?? "", contactName: c.contactName ?? "", street: c.street ?? "", city: c.city ?? "", state: c.state ?? "", pincode: c.pincode ?? "" };
  const digits = (c.phone ?? "").replace(/\D/g, "").slice(-10); const wa = digits.length === 10 && !/x/i.test(c.phone ?? "");
  const lastJob = (vid: string) => jobs.find((j) => j.vehicleId === vid);
  const due = (vid: string) => (rem.data?.rows as { vehicleId: string; svc: string; dueText: string }[] | undefined)?.find((r) => r.vehicleId === vid);
  const consent = c.whatsappOk !== false;
  const setF = (p: Partial<NonNullable<typeof d>>) => setD({ ...cur, ...p });
  const saveDetails = () => patch.mutate({ type: cur.type, name: cur.name.trim(), ...(can("customers.phone") && cur.phone !== (c.phone ?? "") ? { phone: cur.phone.replace(/\D/g, "").slice(-10) } : {}), ...(cur.type === "company" ? { companyName: cur.companyName.trim() || null, gstin: cur.gstin.trim().toUpperCase() || null, contactName: cur.contactName.trim() || null } : {}), ...(can("customers.phone") ? { street: cur.street.trim() || null, city: cur.city.trim() || null, state: cur.state.trim() || null, pincode: cur.pincode.trim() || null } : {}) });
  const tabRows: [string, string, string, string][] = tab === "Jobs" ? jobs.map((j) => [fmtDate(j.createdAt), cars.find((x) => x.id === j.vehicleId)?.plate ?? "", j.complaint, j.status.replace("_", " ")])
    : tab === "Bills & Udhaar" ? bills.map((b) => [fmtDate(b.issuedAt), `#${b.number}`, b.paidPaise >= b.totalPaise ? "Paid in full" : b.paidPaise > 0 ? `${formatPaise(b.totalPaise - b.paidPaise)} left` : "Not paid yet", formatPaise(b.totalPaise)])
    : tab === "Complaints" ? (c.complaints ?? []).map((x) => [fmtDate(x.createdAt), x.jobLabel ?? "", x.text, x.status])
    : ((rem.data?.rows as { customerId: string; plate: string; svc: string; dueText: string; sentToday: boolean }[] | undefined) ?? []).filter((r) => r.customerId === id).map((r) => [r.dueText, r.plate, r.svc, r.sentToday ? "Sent today" : "Not yet"]);
  const heads = { Jobs: ["Date", "Vehicle", "Work", "Status"], "Bills & Udhaar": ["Date", "Bill", "Note", "Amount"], Complaints: ["Date", "Job", "What happened", "Status"], Reminders: ["Due", "Vehicle", "Service", "Sent"] }[tab];
  return (
    <Page>
      <Back href="/app/customers">Back to Customers</Back>
      <TitleBlock title={c.type === "company" ? c.companyName ?? c.name : c.name} subtitle={`Customer since ${mon(c.since)} · ${cars.length} vehicle${cars.length === 1 ? "" : "s"} · ${jobs.length} job${jobs.length === 1 ? "" : "s"}${jobs[0] ? ` · last visit ${fmtDate(jobs[0].createdAt)}` : ""}`}>
        {c.type === "company" && <Chip tone="estimate">Company</Chip>}{(c.udhaarPaise ?? 0) > 0 && can("money.view") && <Chip tone="bad">Udhaar {formatPaise(c.udhaarPaise!)}</Chip>}
        {wa && <a href={`tel:+91${digits}`} className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-white px-4 font-semibold text-ink no-underline">Call</a>}
        {wa && edit && consent && <a href={`https://wa.me/91${digits}?text=${encodeURIComponent(`Hello ${first}, `)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-white px-4 font-semibold text-ink no-underline">WhatsApp</a>}
        {can("money.view") && <ALink href={`/app/customers/${id}/statement`}>Statement</ALink>}
        {can("jobs.create") && edit && cars[0] && <ALink kind="primary" href={`/app/jobs/new?customerId=${id}&vehicleId=${cars[0].id}`}>New job</ALink>}
        {!edit && <Chip tone="received">View only</Chip>}
      </TitleBlock>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Section id="det-h" title="Details" aside={edit ? <span className="flex gap-2">{(["person", "company"] as const).map((t) => <button key={t} type="button" aria-pressed={cur.type === t} onClick={() => setF({ type: t })} className={`min-h-9 rounded-full border px-3.5 text-sm font-semibold ${cur.type === t ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{t === "person" ? "Person" : "Company"}</button>)}</span> : undefined}>
            <div className="grid gap-3.5 sm:grid-cols-2">
              {company ? <>
                <LField id="d-co" label="Company name"><input id="d-co" disabled={!edit} value={cur.companyName} onChange={(e) => setF({ companyName: e.target.value })} className={FIELD_INPUT} /></LField>
                <LField id="d-gst" label="GSTIN"><input id="d-gst" disabled={!edit} value={cur.gstin} onChange={(e) => setF({ gstin: e.target.value })} className={`${FIELD_INPUT} uppercase`} /></LField>
                <LField id="d-cn" label="Contact person"><input id="d-cn" disabled={!edit} value={cur.contactName || cur.name} onChange={(e) => setF({ contactName: e.target.value, name: e.target.value })} className={FIELD_INPUT} /></LField>
              </> : <LField id="d-name" label="Name"><input id="d-name" disabled={!edit} value={cur.name} onChange={(e) => setF({ name: e.target.value })} className={FIELD_INPUT} /></LField>}
              {can("customers.phone") && <>
                <LField id="d-st" label="Street and area"><input id="d-st" disabled={!edit} value={cur.street} onChange={(e) => setF({ street: e.target.value })} className={FIELD_INPUT} /></LField>
                <LField id="d-city" label="City"><input id="d-city" disabled={!edit} value={cur.city} onChange={(e) => setF({ city: e.target.value })} className={FIELD_INPUT} /></LField>
                <LField id="d-state" label="State"><input id="d-state" disabled={!edit} value={cur.state} onChange={(e) => setF({ state: e.target.value })} className={FIELD_INPUT} /></LField>
                <LField id="d-pin" label="Pincode"><input id="d-pin" inputMode="numeric" maxLength={6} disabled={!edit} value={cur.pincode} onChange={(e) => setF({ pincode: e.target.value.replace(/\D/g, "") })} className={FIELD_INPUT} /></LField>
              </>}
              <LField id="d-ph" label="Phone"><input id="d-ph" type="tel" disabled={!edit || !can("customers.phone")} value={cur.phone} onChange={(e) => setF({ phone: e.target.value })} className={FIELD_INPUT} /></LField>
            </div>
            {edit && <div className="flex flex-wrap items-center justify-between gap-3">{can("roles.manage") ? <Link href="/app/customers/duplicates" className="text-sm font-semibold">Saved twice? Merge duplicate customers</Link> : <span />}<Btn disabled={patch.isPending || !d} onClick={saveDetails}>Save details</Btn></div>}
            <ErrorNote error={patch.error} />
          </Section>
          <Section id="veh-h" title={<>Vehicles <span className="text-sm font-normal text-muted">{cars.length}</span></>} aside={edit ? <button type="button" className="font-semibold text-accent" onClick={() => setPanel(!panel)} aria-expanded={panel}>Add vehicle</button> : undefined}>
            <TableShell label="Vehicles" minW={560}>
              <div role="row" className={`${TABLE_HEAD} ${VG}`}><span role="columnheader">Plate</span><span role="columnheader">Model</span><span role="columnheader">Last service</span><span role="columnheader">Next due</span></div>
              {cars.map((x) => { const lj = lastJob(x.id); const nd = due(x.id); return (
                <Link key={x.id} role="row" href={`/app/vehicles/${x.id}`} className={`${TABLE_ROW} ${VG} text-ink no-underline hover:bg-paper`}>
                  <span role="cell"><Plate plate={x.plate} size="sm" /></span><span role="cell">{carName(x)}</span>
                  <span role="cell">{lj ? `${fmtDate(lj.createdAt)} · ${lj.complaint}` : "No visit yet"}</span><span role="cell" className={nd ? "font-[650] text-[#7a4b05]" : "text-ink-2"}>{nd ? `${nd.svc} · ${nd.dueText}` : "Not set"}</span>
                </Link>); })}
              {cars.length === 0 && <div className="px-4 py-6 text-center text-sm text-ink-2">No vehicles yet. Add one to start a job.</div>}
            </TableShell>
          </Section>
          <Section id="hist-h" title="History">
            <div role="tablist" aria-label="Customer history" className="flex flex-wrap gap-1 border-b border-line">{TABS.filter((t) => t !== "Reminders" || can("appointments.manage")).map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-10 border-b-2 px-3.5 text-sm font-semibold ${tab === t ? "border-accent text-ink" : "border-transparent text-ink-2"}`}>{t}</button>)}</div>
            <TableShell label={tab} minW={520}>
              <div role="row" className={`${TABLE_HEAD} ${VG}`}>{heads.map((h) => <span key={h} role="columnheader">{h}</span>)}</div>
              {tabRows.map((r, i) => <div key={i} role="row" className={`${TABLE_ROW} ${VG}`}>{r.map((x, k) => <span key={k} role="cell">{x}</span>)}</div>)}
              {tabRows.length === 0 && <div className="px-4 py-6 text-center text-sm text-ink-2">Nothing here yet.</div>}
            </TableShell>
          </Section>
          <div className="flex flex-wrap gap-5">
            <Section id="msg-h" title="Messages" className="flex-[1_1_320px]">
              <div className="flex items-start gap-2.5">
                <input id="consent" type="checkbox" checked={consent} disabled={!edit || patch.isPending} onChange={(e) => patch.mutate({ whatsappOk: e.target.checked })} className="mt-1 size-[18px]" />
                <label htmlFor="consent" className="flex flex-col gap-0.5 text-[15px] font-semibold">Okay to message on WhatsApp<span className="text-[13px] font-normal leading-snug text-muted">{consent && c.whatsappOkAt ? `${first} agreed on ${fmtDate(c.whatsappOkAt)}. ` : ""}Turn off and we stop service reminders and offers. Job updates still go out.</span></label>
              </div>
            </Section>
            <Section id="notes-h" title="Notes" className="flex-[1_1_320px]" aside={edit && note === null ? <button type="button" className="font-semibold text-accent" onClick={() => setNote(c.notes ?? "")}>Edit</button> : undefined}>
              {note !== null ? <div className="flex flex-col gap-2"><textarea aria-label="Notes" rows={4} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className={FIELD_TEXTAREA} /><div className="flex gap-2"><Btn disabled={patch.isPending} onClick={() => patch.mutate({ notes: note.trim() || null })}>Save</Btn><Btn kind="secondary" onClick={() => setNote(null)}>Cancel</Btn></div></div>
                : <p className="m-0 text-[15px] leading-relaxed text-ink-2">{c.notes || "No notes yet."}</p>}
            </Section>
          </div>
        </div>
        {panel && (
          <aside aria-label="Add vehicle" className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
            <div className="flex items-center justify-between"><h2 className="m-0 text-[17px] font-[650]">Add vehicle</h2><Btn kind="secondary" onClick={() => setPanel(false)}>Close</Btn></div>
            <LField id="av-plate" label="Number plate"><input id="av-plate" value={v.plate} onChange={(e) => setV({ ...v, plate: e.target.value })} placeholder="HR 55 AL 0000" className={`${FIELD_INPUT} font-mono uppercase`} /></LField>
            <LField id="av-make" label="Make and model"><input id="av-make" value={v.make} onChange={(e) => setV({ ...v, make: e.target.value })} placeholder="Maruti Ertiga" className={FIELD_INPUT} /></LField>
            <LField id="av-fuel" label="Fuel"><select id="av-fuel" value={v.fuel} onChange={(e) => setV({ ...v, fuel: e.target.value })} className={FIELD_INPUT}><option value="">Not set</option><option value="petrol">Petrol</option><option value="diesel">Diesel</option><option value="cng">CNG</option><option value="ev">Electric</option></select></LField>
            <LField id="av-km" label="Kilometres now (optional)"><input id="av-km" inputMode="numeric" value={v.km} onChange={(e) => setV({ ...v, km: e.target.value })} placeholder="42,000" className={FIELD_INPUT} /></LField>
            <span className="text-[13px] text-muted">A vehicle can have only one owner (a person or a company). You can add as many as this customer has.</span>
            <Link href={`/app/vehicles/new?customer=${id}`} className="text-sm font-semibold">Open the full vehicle form (VIN, papers, owner)</Link>
            <ErrorNote error={add.error} />
            <Btn disabled={add.isPending || !v.plate.trim()} onClick={() => add.mutate()}>Save vehicle</Btn>
          </aside>
        )}
      </div>
    </Page>
  );
}
