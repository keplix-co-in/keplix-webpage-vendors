"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { ALink, Btn, Chip, FIELD_INPUT, NoAccess, Page, Plate, Section, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, carName, jobNo } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDate } from "@/lib/dates";

export default function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const allowed = can("customers.view");
  const q = useQuery({ queryKey: ["customer", id], queryFn: () => api.customer(id), enabled: allowed });
  const billsQ = useQuery({ queryKey: ["bills", "all"], queryFn: () => api.bills(), enabled: allowed && can("bills.view") });
  const [v, setV] = useState({ plate: "", make: "", model: "" }); const [open, setOpen] = useState(false);
  const add = useMutation({ mutationFn: () => api.addVehicle(id, { plate: v.plate, make: v.make || undefined, model: v.model || undefined }),
    onSuccess: () => { setOpen(false); setV({ plate: "", make: "", model: "" }); void qc.invalidateQueries({ queryKey: ["customer", id] }); } });
  if (!allowed) return <Page><NoAccess need="View customers" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Loading />;
  const c = q.data;
  if (!c) return <ErrorNote error={q.error ?? new Error("Not found")} />;
  const edit = can("customers.edit");
  const jobs = c.jobs ?? [];
  const bills = (billsQ.data ?? []).filter((b) => b.customerId === c.id || b.customer?.id === c.id);
  const first = c.name.split(/\s+/)[0];
  const initials = c.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const wa = c.phone && !/x/i.test(c.phone) ? c.phone.replace(/\D/g, "") : "";
  const firstVeh = c.vehicles?.[0];
  const bGrid = "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]";

  return (
    <Page>
      <TitleBlock title={c.name} subtitle="Contact, car, visits and bills in one place.">
        {can("jobs.create") && firstVeh && <ALink kind="primary" href={`/app/jobs/new?customerId=${c.id}&vehicleId=${firstVeh.id}`}>New job for {first}</ALink>}
        {!edit && <Chip tone="received">View only</Chip>}
      </TitleBlock>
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
            {jobs.map((j) => (
              <Link key={j.id} href={`/app/jobs/${j.id}`} className="flex items-center gap-3.5 border-t border-[#f0ece4] pt-3 text-ink no-underline first:border-t-0 first:pt-0">
                <span aria-hidden className={`size-2.5 flex-none rounded-full ${["delivered", "cancelled"].includes(j.status) ? "bg-line-strong" : "bg-[#1d3f99]"}`} />
                <span className="flex min-w-0 flex-1 flex-col"><span className="text-[15px] font-semibold">{j.complaint}</span><span className="text-[13px] text-muted">{fmtDate(j.createdAt)} · Job {jobNo(j.number)}</span></span>
                <Chip status={j.status} />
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
                    <span role="cell" className="font-mono text-[13px] font-semibold">#{b.number}</span><span role="cell">{fmtDate(b.issuedAt)}</span>
                    <span role="cell"><Chip status={b.status === "cancelled" ? "cancelled" : b.balancePaise <= 0 ? "paid" : b.paidPaise > 0 ? "partial" : "unpaid"} /></span>
                    <span role="cell" className="text-right font-semibold tabular-nums">{formatPaise(b.totalPaise)}</span>
                  </Link>
                ))}
                {bills.length === 0 && <div className="px-4 py-6 text-center text-sm text-ink-2">No bills yet.</div>}
              </TableShell>
            </Section>
          )}
        </div>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
            <div className="flex items-center gap-3"><span aria-hidden className="grid size-11 place-items-center rounded-full bg-[#efece5] text-sm font-bold text-ink-2">{initials}</span><span className="text-lg font-[650]">{c.name}</span></div>
            <div className="flex justify-between gap-3 text-[15px]"><span className="text-muted">Phone</span><Phone value={c.phone} /></div>
            {wa && edit && <a href={`https://wa.me/${wa.length === 10 ? "91" + wa : wa}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink no-underline">WhatsApp {first}</a>}
          </section>
          {c.udhaarPaise !== undefined && can("money.view") && (
            <section className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-[18px]">
              <span className="text-[13px] font-semibold text-ink-2">Udhaar balance</span>
              <span className={`font-heading text-[32px] font-bold tabular-nums ${c.udhaarPaise > 0 ? "text-bad" : ""}`}>{formatPaise(c.udhaarPaise)}</span>
              <span className="text-[13px] text-muted">{c.udhaarPaise > 0 ? <Link href="/app/udhaar">See the ledger</Link> : "Nothing owed."}</span>
            </section>
          )}
          {c.notes && <Section id="notes-h" title="Notes"><p className="m-0 text-[15px] leading-relaxed text-ink-2">{c.notes}</p></Section>}
        </aside>
      </div>
    </Page>
  );
}
