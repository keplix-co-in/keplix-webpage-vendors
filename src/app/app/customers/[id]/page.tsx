"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { ALink, Btn, Chip, FIELD_INPUT, FIELD_TEXTAREA, NoAccess, Page, Plate, Section, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, carName, jobNo } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDate } from "@/lib/dates";
import { SendList } from "@/components/work/crm";
import type { WaSend } from "@/lib/groupE";

const bGrid = "grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]";
const longDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export default function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const allowed = can("customers.view");
  const q = useQuery({ queryKey: ["customers", "one", id], queryFn: () => apiE.customerFull(id), enabled: allowed });
  const [v, setV] = useState({ plate: "", make: "", model: "" }); const [open, setOpen] = useState(false);
  const [editInfo, setEditInfo] = useState(false); const [info, setInfo] = useState({ area: "", language: "" });
  const [wa2, setWa2] = useState<WaSend | null>(null);
  const [editNote, setEditNote] = useState(false); const [note, setNote] = useState("");
  const refresh = () => void qc.invalidateQueries({ queryKey: ["customers"] });
  const add = useMutation({ mutationFn: () => api.addVehicle(id, { plate: v.plate, make: v.make || undefined, model: v.model || undefined }), onSuccess: () => { setOpen(false); setV({ plate: "", make: "", model: "" }); refresh(); } });
  const patch = useMutation({ mutationFn: (b: Parameters<typeof apiE.patchCustomer>[1]) => apiE.patchCustomer(id, b), onSuccess: () => { setEditNote(false); setEditInfo(false); refresh(); } });
  if (!allowed) return <Page><NoAccess need="View customers" phone="Customer details and phone numbers are for the counter and accounts. Roles are set by the owner in Staff and roles." role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Loading />;
  const c = q.data;
  if (!c) return <ErrorNote error={q.error ?? new Error("Not found")} />;
  const edit = can("customers.edit");
  const jobs = c.jobs ?? []; const bills = c.bills ?? [];
  const first = c.name.split(/\s+/)[0];
  const initials = c.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const wa = c.phone && !/x/i.test(c.phone) ? c.phone.replace(/\D/g, "") : "";
  const firstVeh = c.vehicles?.[0];
  const since = new Date(c.since).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const consent = c.whatsappOk !== false;
  return (
    <Page>
      <TitleBlock title={c.name} subtitle="Contact, car, visits and bills in one place.">
        {can("jobs.create") && firstVeh && edit && <ALink kind="primary" href={`/app/jobs/new?customerId=${c.id}&vehicleId=${firstVeh.id}`}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>New job for {first}</ALink>}
        {!edit && <Chip tone="received">View only</Chip>}
      </TitleBlock>
      {wa2 && <SendList result={wa2} onClose={() => setWa2(null)} />}
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Section id="veh-h" title="Vehicles" aside={edit ? <button type="button" className="font-semibold text-accent" onClick={() => setOpen(!open)} aria-expanded={open}>Add vehicle</button> : undefined}>
            {open && (
              <form className="grid gap-2 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
                <input aria-label="Plate" required placeholder="HR26AB1234" value={v.plate} onChange={(e) => setV({ ...v, plate: e.target.value })} className={`${FIELD_INPUT} font-mono uppercase`} />
                <input aria-label="Make" placeholder="Make" value={v.make} onChange={(e) => setV({ ...v, make: e.target.value })} className={FIELD_INPUT} />
                <input aria-label="Model" placeholder="Model" value={v.model} onChange={(e) => setV({ ...v, model: e.target.value })} className={FIELD_INPUT} />
                <Btn type="submit" disabled={add.isPending}>Save</Btn>
                <div className="md:col-span-4"><ErrorNote error={add.error} /></div>
              </form>
            )}
            <ul className="m-0 flex list-none flex-col p-0">
              {c.vehicles?.map((x) => {
                const inGarage = jobs.find((j) => j.vehicleId === x.id && !["delivered", "cancelled"].includes(j.status));
                return (
                  <li key={x.id} className="flex flex-wrap items-center gap-3.5 border-t border-[#f0ece4] py-3 first:border-t-0">
                    <Plate plate={x.plate} />
                    <span className="flex min-w-0 flex-1 flex-col"><span className="text-[15px] font-semibold">{carName(x)}{x.fuel ? ` · ${x.fuel}` : ""}</span>{x.odometerKm ? <span className="text-[13px] text-muted">{x.odometerKm.toLocaleString("en-IN")} km at last visit</span> : null}</span>
                    {inGarage && <Link href={`/app/jobs/${inGarage.id}`} className="text-sm font-semibold">In garage: {jobNo(inGarage.number)}</Link>}
                    {can("jobs.create") && !inGarage && <ALink kind="small" href={`/app/jobs/new?customerId=${c.id}&vehicleId=${x.id}`}>New job</ALink>}
                  </li>
                );
              })}
              {(c.vehicles?.length ?? 0) === 0 && <li className="text-sm text-ink-2">No vehicles yet. Add one to start a job.</li>}
            </ul>
          </Section>
          <Section id="vis-h" title="Visit history">
            {jobs.map((j, i) => (
              <Link key={j.id} href={`/app/jobs/${j.id}`} className="flex items-center gap-3.5 border-t border-[#f0ece4] pt-3 text-ink no-underline first:border-t-0 first:pt-0">
                <span aria-hidden className={`size-2.5 flex-none rounded-full ${i === 0 ? "bg-[#1d3f99]" : "bg-line-strong"}`} />
                <span className="flex min-w-0 flex-1 flex-col"><span className="text-[15px] font-semibold">{j.complaint}</span><span className="text-[13px] text-muted">{i === 0 && new Date(j.createdAt).toDateString() === new Date().toDateString() ? "Today, " : ""}{longDate(j.createdAt)} · Job {jobNo(j.number)}{j.mechanic ? ` · ${j.mechanic}` : ""}</span></span>
                {j.amountPaise !== undefined && <span className="font-semibold tabular-nums">{formatPaise(j.amountPaise)}</span>}
              </Link>
            ))}
            {jobs.length === 0 && <p className="m-0 text-sm text-ink-2">No jobs yet.</p>}
          </Section>
          {can("bills.view") && (
            <Section id="bills-h" title="Bills">
              <TableShell label="Bills" minW={460}>
                <div role="row" className={`${TABLE_HEAD} ${bGrid}`}><span role="columnheader">Bill no.</span><span role="columnheader">Date</span><span role="columnheader">Status</span><span role="columnheader" className="text-right">Amount</span></div>
                {bills.map((b) => (
                  <Link key={b.id} role="row" href={`/app/bills/${b.id}`} className={`${TABLE_ROW} ${bGrid} text-ink no-underline hover:bg-paper`}>
                    <span role="cell" className="font-mono text-[13px] font-semibold">#{b.number}</span><span role="cell">{longDate(b.issuedAt)}</span>
                    <span role="cell"><Chip status={b.status === "cancelled" ? "cancelled" : b.paidPaise >= b.totalPaise ? "paid" : b.paidPaise > 0 ? "partial" : "unpaid"} /></span>
                    <span role="cell" className="text-right font-semibold tabular-nums">{formatPaise(b.totalPaise)}</span>
                  </Link>
                ))}
                {bills.length === 0 && <div className="px-4 py-6 text-center text-sm text-ink-2">No bills yet.</div>}
              </TableShell>
            </Section>
          )}
          {c.complaints && (
            <Section id="cmp-h" title="Complaints" aside={<Link href="/app/complaints" className="font-semibold text-accent">All complaints</Link>}>
              {[...new Set(c.complaints.map((x) => x.workType ?? "Other"))].sort().map((wt) => (
                <div key={wt} className="flex flex-col gap-1.5 border-t border-[#f0ece4] pt-2.5 first:border-t-0 first:pt-0">
                  <span className="text-[13px] font-bold uppercase tracking-wide text-ink-2">{wt}</span>
                  {c.complaints!.filter((x) => (x.workType ?? "Other") === wt).map((x) => <span key={x.id} className="text-sm"><b>{x.no}</b> {x.text} <span className="text-muted">· {x.status}</span></span>)}
                </div>
              ))}
              {c.complaints.length === 0 && <p className="m-0 text-sm text-ink-2">No complaints.</p>}
            </Section>
          )}
        </div>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
            <div className="flex items-center gap-3"><span aria-hidden className="grid size-11 place-items-center rounded-full bg-[#efece5] text-sm font-bold text-ink-2">{initials}</span><div className="flex flex-col"><span className="text-lg font-[650]">{c.name}</span><span className="text-[13px] text-muted">Customer since {since}</span></div></div>
            {c.type === "company" && <div className="flex justify-between gap-3 text-[15px]"><span className="text-muted">Company</span><span className="text-right font-semibold">{c.companyName}</span></div>}
            {c.type === "company" && c.gstin && <div className="flex justify-between gap-3 text-[15px]"><span className="text-muted">GSTIN</span><span className="font-mono text-sm">{c.gstin}</span></div>}
            {c.type === "company" && c.contactName && <div className="flex justify-between gap-3 text-[15px]"><span className="text-muted">Contact person</span><span className="text-right">{c.contactName}{c.contactPhone ? ` · ${c.contactPhone}` : ""}</span></div>}
            <div className="flex justify-between gap-3 text-[15px]"><span className="text-muted">Phone</span><Phone value={c.phone} /></div>
            {c.area && <div className="flex justify-between gap-3 text-[15px]"><span className="text-muted">Area</span><span>{c.area}</span></div>}
            {c.language && <div className="flex justify-between gap-3 text-[15px]"><span className="text-muted">Language</span><span>{c.language}</span></div>}
            {edit && !editInfo && <button type="button" className="self-start text-sm font-semibold text-accent" onClick={() => { setInfo({ area: c.area ?? "", language: c.language ?? "" }); setEditInfo(true); }}>Edit details</button>}
            {editInfo && (
              <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); patch.mutate({ area: info.area.trim() || null, language: info.language.trim() || null }); }}>
                <input aria-label="Area" placeholder="Area" value={info.area} onChange={(e) => setInfo({ ...info, area: e.target.value })} className={FIELD_INPUT} />
                <input aria-label="Language" placeholder="Language" value={info.language} onChange={(e) => setInfo({ ...info, language: e.target.value })} className={FIELD_INPUT} />
                <div className="flex gap-2"><Btn type="submit" disabled={patch.isPending}>Save</Btn><Btn kind="secondary" onClick={() => setEditInfo(false)}>Cancel</Btn></div>
              </form>
            )}
            {wa && edit && c.whatsappOk !== false && <button type="button" onClick={() => setWa2({ items: [{ customerId: c.id, name: c.name, text: `Hello ${first}, `, link: `https://wa.me/${wa.length === 10 ? "91" + wa : wa}` }], skipped: [] })} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink">Message {first} on WhatsApp</button>}
          </section>
          {c.udhaarPaise !== undefined && can("money.view") && (
            <section className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-[18px]">
              <span className="text-[13px] font-semibold text-ink-2">Udhaar balance</span>
              <span className={`font-heading text-[32px] font-bold tabular-nums ${c.udhaarPaise > 0 ? "text-bad" : ""}`}>{formatPaise(c.udhaarPaise)}</span>
              <span className="text-[13px] text-muted">{c.udhaarPaise > 0 ? <Link href="/app/udhaar">See the ledger</Link> : "Nothing owed."}</span>
            </section>
          )}
          {can("money.view") && <ALink href={`/app/customers/${c.id}/statement`}>Customer statement</ALink>}
          <Section id="msg-h" title="Messages">
            <div className="flex items-start gap-2.5">
              <input id="consent" type="checkbox" checked={consent} disabled={!edit || patch.isPending} onChange={(e) => patch.mutate({ whatsappOk: e.target.checked })} className="mt-1 size-[18px]" />
              <label htmlFor="consent" className="flex flex-col gap-0.5 text-[15px] font-semibold">Okay to message on WhatsApp<span className="text-[13px] font-normal leading-snug text-muted">{consent && c.whatsappOkAt ? `${first} agreed on ${longDate(c.whatsappOkAt)}. ` : ""}Turn off and we stop service reminders and offers. Job updates still go out.</span></label>
            </div>
            <ErrorNote error={patch.error} />
          </Section>
          <Section id="notes-h" title="Notes" aside={edit ? <button type="button" className="font-semibold text-accent" onClick={() => { setNote(c.notes ?? ""); setEditNote(!editNote); }}>Edit</button> : undefined}>
            {editNote ? (
              <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); patch.mutate({ notes: note.trim() || null }); }}>
                <textarea aria-label="Notes" rows={4} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className={FIELD_TEXTAREA} />
                <div className="flex gap-2"><Btn type="submit" disabled={patch.isPending}>Save</Btn><Btn kind="secondary" onClick={() => setEditNote(false)}>Cancel</Btn></div>
              </form>
            ) : <p className="m-0 text-[15px] leading-relaxed text-ink-2">{c.notes || "No notes yet."}</p>}
          </Section>
        </aside>
      </div>
    </Page>
  );
}
