"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Btn, Chip, FIELD_INPUT, NoAccess, Page, Section, TABLE_HEAD, TABLE_ROW, TableShell, btnClass, carName } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { StockPicker } from "@/components/StockPicker";
import { StepHeader, JobColumns, RailCard, Ico, ICON } from "@/components/steps";
import { TimeNeeded } from "@/components/jobflow/TimeNeeded";
import { PartTaken } from "@/components/jobflow/PartTaken";
import { JobPhotos } from "@/components/jobflow/JobPhotos";
import { PhJobWork } from "@/components/phone/PhJobWork";
import { steps, waLink } from "@/lib/steps";
import { APPROVAL_TEXT, approvalOf, billTotals, isBillable, pairLabour, type Approval } from "@/lib/jobflow";
import { WorkDoneActions } from "@/components/jobflow/Actions";
import { callablePhone } from "@/lib/phone";
import { RefundAdvance } from "@/components/finance/RefundAdvance";

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
const SEC_GAP = "gap-3.5";

/** Mechanics get the Ph-JobWork phone screen below md; everyone else (and desktop) gets the job card. */
export default function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const can = useCan();
  if (!(!can("jobs.view_all") && can("jobs.view_own"))) return <JobDesk params={params} />;
  return <><div className="md:hidden"><PhJobWork id={id} /></div><div className="hidden md:block"><JobDesk params={params} /></div></>;
}

function JobDesk({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter(); const qc = useQueryClient(); const can = useCan(); const me = useMe().data;
  const q = useQuery({ queryKey: ["job", id], queryFn: () => api.job(id) });
  // left by New job when the job was made but a check-in step failed; shown once
  const [saveWarn] = useState(() => (typeof window === "undefined" ? null : sessionStorage.getItem(`job-warn-${id}`)));
  useEffect(() => { sessionStorage.removeItem(`job-warn-${id}`); }, [id]);
  const staff = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: can("jobs.assign") && can("staff.view") });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["job", id] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); };
  // Work done: the job moves to Ready. The owner or manager goes on to the bill; a mechanic only tells the counter.
  const workDone = useMutation({ mutationFn: (to: string | null) => api.updateJob(id, { status: "ready" }).then(() => to), onSuccess: (to) => { refresh(); if (to) router.push(to); } });
  const assign = useMutation({ mutationFn: (m: string) => steps.setMechanic(id, m), onSuccess: () => { setChanging(false); refresh(); } });
  const [changing, setChanging] = useState(false);
  const [disc, setDisc] = useState<string | null>(null);
  const discount = useMutation({ mutationFn: (p: number) => steps.setDiscount(id, p), onSuccess: async () => { refresh(); await qc.invalidateQueries({ queryKey: ["estimate", id] }); setDisc(null); } });
  const yesOnCall = useMutation({ mutationFn: (ids: string[]) => steps.approveByCall(id, ids), onSuccess: refresh });
  const del = useMutation({ mutationFn: (l: string) => api.deleteLine(id, l), onSuccess: refresh });
  const [line, setLine] = useState({ kind: "part" as "labour" | "part", name: "", qty: "1", price: "", labour: "", gst: "18", partId: "" });
  const add = useMutation({
    mutationFn: async () => {
      const unitPaise = line.price.trim() ? rupeesToPaise(line.price) : null;
      if (unitPaise === null) throw new Error("Enter a valid price in rupees.");
      // a part can carry its own labour charge, saved as a separate labour line so bill and GST stay correct
      const labourPaise = line.kind === "part" && line.labour.trim() ? rupeesToPaise(line.labour) : 0;
      if (labourPaise === null) throw new Error("Enter a valid labour charge in rupees.");
      const gstRate = line.gst === "" ? 18 : Number(line.gst);
      await api.addLine(id, { kind: line.kind, name: line.name, qty: Number(line.qty), unitPaise, gstRate, ...(line.partId ? { partId: line.partId } : {}) });
      if (!labourPaise) return;
      try {
        await api.addLine(id, { kind: "labour", name: `Labour: ${line.name}`, qty: 1, unitPaise: labourPaise, gstRate });
      } catch (e) {
        // the part is already saved: leave only the labour in the form, so pressing Add again does not add the part twice
        setLine({ ...line, kind: "labour", name: `Labour: ${line.name}`, qty: "1", price: line.labour, labour: "", partId: "" });
        refresh();
        throw e;
      }
    },
    onSuccess: () => { setLine({ ...line, name: "", price: "", labour: "", gst: "18", partId: "" }); refresh(); void qc.invalidateQueries({ queryKey: ["parts"] }); },
  });

  const stepsQ = useQuery({ queryKey: ["job-steps", id], queryFn: () => steps.steps(id), retry: false });
  const sd = stepsQ.data;
  const estQ = useQuery({ queryKey: ["estimate", id], queryFn: () => steps.estimate(id), retry: false });
  const discountPaise: number = estQ.data?.estimate?.discountPaise ?? 0;
  const photos = useQuery({ queryKey: ["job-photos", id], queryFn: () => steps.photos(id, "job") });
  const checkinPhotos = useQuery({ queryKey: ["job-photos-ci", id], queryFn: () => steps.photos(id, "checkin") });
  const tick = useMutation({ mutationFn: (v: { l: string; d: boolean }) => steps.tick(id, v.l, v.d), onSuccess: refresh });
  const addPhoto = useMutation({ mutationFn: (dataUrl: string) => steps.addPhoto(id, { area: "job", label: "Job photo", dataUrl }), onSuccess: () => void qc.invalidateQueries({ queryKey: ["job-photos", id] }) });
  if (q.isLoading) return <Loading />;
  const j = q.data;
  if (!j) return <ErrorNote error={q.error ?? new Error("Job not found")} />;
  if (!can(["jobs.view_all", "jobs.view_own"])) return <Page><NoAccess need="See all jobs" phone={can("jobs.edit") ? "Job work is for mechanics and the counter. Ask the owner if you need it. Roles are set in Staff and roles." : "Job cards with prices are for the counter and mechanics. Accounts see bills instead. Roles are set by the owner in Staff and roles."} /></Page>;

  const isMech = !can("jobs.view_all") && can("jobs.view_own");
  const showMoney = j.lines?.some((l) => l.totalPaise !== undefined) || j.estimatePaise !== undefined;
  const lines = j.lines ?? [];
  const canBill = can("bills.create");
  const people = (staff.data ?? []).filter((s) => s.active);
  const assignee = j.assignedTo?.name ?? (j.assignedToId ? "Assigned" : null);
  const regular = me?.garage.gstType === "regular";
  const tot = billTotals(lines, discountPaise, regular);
  const counts = (["whatsapp", "call", "pending", "declined"] as Approval[]).map((a) => lines.filter((l) => approvalOf(l) === a).length);
  const waiting = lines.filter((l) => approvalOf(l) === "pending");
  // a part and its labour are one row on screen (two lines underneath, so bill and GST stay correct)
  const estRows = pairLabour(waiting);
  const estGrid = "grid-cols-[minmax(0,2fr)_70px_50px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)]";
  const grid = "grid-cols-[minmax(0,2.4fr)_minmax(0,.9fr)_50px_minmax(0,1.1fr)_minmax(0,1.4fr)]";
  const wa = callablePhone(j.customer?.phone);

  const billable = lines.filter((l) => isBillable(approvalOf(l)));
  // waiting lines sit in the Estimate box until the customer says yes or no
  const mainLines = lines.filter((l) => approvalOf(l) !== "pending");
  // before work starts the box is the estimate; anything added after that is extra work
  const started = ["in_progress", "qc", "ready"].includes(j.status);
  const waitingPaise = waiting.reduce((n, l) => n + (l.totalPaise ?? 0), 0);
  const estimatePaise = lines.filter((l) => approvalOf(l) !== "declined").reduce((n, l) => n + (l.totalPaise ?? 0), 0);
  // the server locks a billed, delivered or cancelled job, so its edit controls are not offered
  const locked = !!j.bill || j.status === "delivered" || j.status === "cancelled";
  // a ₹0 line has no price for the customer to say yes to
  const priced = waiting.filter((l) => (l.totalPaise ?? 0) > 0);
  const tasks = pairLabour(billable);
  const doneCount = tasks.filter((t) => t.l.done).length;
  const nextText = j.status === "cancelled" ? "This job was cancelled."
    : j.status === "delivered" ? "The car has been delivered."
    : j.bill ? "Bill made. Hand the car over."
    : j.status === "ready" ? "Work is done. Make the bill."
    : !lines.length ? "Add the work and prices."
    : !billable.length ? "Get the customer's yes."
    : `${doneCount} of ${tasks.length} tasks done${waiting.length ? ` · ${waiting.length} waiting for the customer` : ""}`;

  // one discount box, right under whichever table has the lines
  const discountBox = !locked && can("jobs.prices") && (
    <form className="flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3" onSubmit={(e) => { e.preventDefault(); const p = rupeesToPaise((disc ?? "").trim() || "0"); if (p !== null) discount.mutate(p); }}>
      <div className="flex flex-col items-start gap-2">
        <label htmlFor="disc" className="text-[13px] font-semibold text-ink-2">Discount (₹)</label>
        <input id="disc" inputMode="decimal" className={`${FIELD_INPUT} !w-40`} value={disc ?? String(discountPaise / 100)} onChange={(e) => setDisc(e.target.value)} />
        <Btn type="submit" kind="secondary" disabled={discount.isPending || disc === null || rupeesToPaise(disc.trim() || "0") === null}>{discount.isPending ? "Applying…" : "Apply discount"}</Btn>
        {discount.error && <ErrorNote error={discount.error} />}
      </div>
      <span className="text-[15px]">After discount <b className="text-[19px] tabular-nums">{formatPaise(Math.max(0, estimatePaise - discountPaise))}</b><span className="text-xs text-muted"> before GST</span></span>
    </form>
  );

  return (
    <Page>
      <StepHeader job={j} active="work" chip={<Chip status={j.status} />} actions={!can("jobs.edit") && <Chip tone="received">View only</Chip>}
        sub={[j.vehicle?.fuel, j.odometerKm ? `${j.odometerKm.toLocaleString("en-IN")} km` : null, j.createdAt ? `came in ${hhmm(j.createdAt)}` : null, j.promisedAt ? `promised by ${new Date(j.promisedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}` : null].filter(Boolean).join(" · ")} />
      <ErrorNote error={workDone.error ?? assign.error ?? del.error ?? add.error ?? yesOnCall.error ?? discount.error ?? tick.error ?? addPhoto.error} />
      {!isMech && <RefundAdvance jobId={id} unappliedPaise={j.advanceUnappliedPaise} />}
      {saveWarn && <p role="alert" className="rounded-xl bg-bad-soft p-3 text-sm text-bad-ink">{saveWarn}</p>}

      <JobColumns rail={<>
          <RailCard next={nextText}>
            {showMoney && !isMech && (
              <div className="flex flex-col gap-2 border-b border-line pb-3">
              {([["Labour", tot.labour], ["Parts", tot.parts], ["Discount", -tot.discount], ...(regular ? [["Taxable value", tot.taxable], ["CGST", tot.cgst], ["SGST", tot.sgst]] : [])] as [string, number][]).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 text-[15px]"><span>{k}</span><span className="tabular-nums">{v < 0 ? "−" + formatPaise(-v) : formatPaise(v)}</span></div>
              ))}
              <div className="flex justify-between gap-3 border-t border-line pt-2.5 text-[15px] font-bold"><span>Approved total</span><span className="tabular-nums">{formatPaise(tot.total)}</span></div>
              <span className="text-[13px] leading-[1.45] text-muted">{regular ? "Tax invoice, because this garage is GST Regular. " : ""}Only approved lines are billed.</span>
              {sd?.discountLimit && <span className="rounded-lg bg-[#fdf0c8] px-2.5 py-1.5 text-[13px] font-semibold text-[#7a4b05]">Your discount limit is {sd.discountLimit.pct}%{sd.discountLimit.capPaise != null ? ` (up to ${formatPaise(sd.discountLimit.capPaise)} on this bill)` : ""}. More needs the owner.</span>}
              </div>
            )}
          {j.status === "delivered" || j.bill ? (
            <>
              {j.bill && !isMech && <ALink href={`/app/bills/${j.bill.id}`}>Open bill</ALink>}
              {j.bill && j.status !== "delivered" && canBill && <ALink kind="primary" href={`/app/jobs/${id}/handover`}>Go to handover</ALink>}
            </>
          ) : j.status === "ready" ? (
            canBill && <ALink kind="primary" href={`/app/jobs/${id}/bill`}>Make the bill</ALink>
          ) : (
            j.status !== "cancelled" && can("jobs.edit") && <WorkDoneActions canBill={canBill} isMech={isMech} busy={workDone.isPending} onWorkDone={() => workDone.mutate(isMech ? null : `/app/jobs/${id}/bill`)} waHref={wa ? `https://wa.me/${wa.length === 10 ? "91" + wa : wa}` : undefined} />
          )}
          {!isMech && j.status === "delivered" && !j.bill && !!j.cancelledBills?.length && canBill && <ALink kind="primary" href={`/app/jobs/${id}/bill`}>Make the bill again</ALink>}
          {!isMech && (j.cancelledBills ?? []).map((c) => <Link key={c.id} href={`/app/bills/${c.id}`} className="text-[13px] text-bad">Bill #{c.number} was cancelled{c.cancelReason ? `: ${c.cancelReason}` : ""}</Link>)}
              <ALink href={`/app/jobs/${id}/print`}>Print job card</ALink>
          </RailCard>
          <Section id="cust-h" title="Customer and mechanic" className="gap-2.5">
            {j.customer && can("customers.view") && <Link href={`/app/customers/${j.customer.id}`} className="text-sm font-semibold">Open customer page</Link>}
            {sd?.earlierVisits?.count > 0 && <span className="text-[13px] text-ink-2">{sd.earlierVisits.count} earlier visit{sd.earlierVisits.count > 1 ? "s" : ""} · last on {new Date(sd.earlierVisits.lastAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>}
            {isMech && !wa && <span className="text-[13px] text-muted">Customer number is kept with the counter.</span>}
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-ink-2">Assigned mechanic</span>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[15px] font-[650]">{assignee ?? "Not given"}</span>
                {can("jobs.assign") && !changing && <button type="button" onClick={() => setChanging(true)} className="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold">Change</button>}
              </div>
              {changing && (
                <select aria-label="Mechanic" defaultValue="" onChange={(e) => e.target.value && assign.mutate(e.target.value)} className={FIELD_INPUT}>
                  <option value="">Pick a mechanic</option>
                  {(staff.data ?? []).filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              )}
              <span className="text-[13px] text-muted">Owner and manager can give the job to someone else. The new mechanic sees it on their list.</span>
            </div>
          </Section>
      </>}>
          <TimeNeeded jobId={id} value={j.estHours} canEdit={!locked && can("jobs.edit") && can("jobs.view_all")} />
          {!locked && showMoney && !isMech && can(["jobs.prices", "jobs.edit"]) && (
            <section aria-labelledby="est-h" className={`${started ? "order-last " : ""}flex flex-col gap-3.5 rounded-2xl border-2 border-[#c2410c] bg-white p-5`}>
              <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex flex-col gap-0.5"><h2 id="est-h" className="m-0 font-sans text-[19px] font-bold tracking-normal text-[#c2410c]">{started ? "Extra work" : "Estimate"}</h2><span className="text-[13px] text-muted">{started ? "Found something more? Add it here. It is billed only after the customer says yes." : "Add each job or part and its price, then get the customer’s yes. Only approved lines are billed."}</span></div><div className="flex flex-col items-end"><b className="text-[19px] tabular-nums">{formatPaise(started ? waitingPaise : estimatePaise)}</b><span className="text-xs text-muted">{started ? "Waiting for the customer" : "Estimate total"}, before GST and discount</span></div></div>
              {waiting.length > 0 && (
                <TableShell label="Waiting for the customer" minW={640}>
                  <div role="row" className={`${TABLE_HEAD} ${estGrid}`}><span role="columnheader">Item</span><span role="columnheader">Type</span><span role="columnheader">Qty</span><span role="columnheader" className="text-right">Amount</span><span role="columnheader" className="text-right">Labour cost</span><span role="columnheader">Customer</span></div>
                  {estRows.map(({ l, lab }) => (
                    <div role="row" key={l.id} className={`${TABLE_ROW} ${estGrid} text-[15px]`}>
                      <span role="cell" className="min-w-0 font-semibold">{l.name}</span>
                      <span role="cell" className="text-sm capitalize">{l.kind}</span>
                      <span role="cell" className="tabular-nums">{l.qty}</span>
                      <span role="cell" className="text-right font-semibold tabular-nums">{l.kind === "labour" ? "—" : formatPaise(l.totalPaise)}</span>
                      <span role="cell" className="text-right font-semibold tabular-nums">{l.kind === "labour" ? formatPaise(l.totalPaise) : lab ? formatPaise(lab.totalPaise) : "—"}</span>
                      <span role="cell" className="flex flex-wrap items-center gap-2"><Chip tone="estimate">Waiting</Chip>{!locked && can("jobs.prices") && <button type="button" aria-label={`Remove ${l.name}`} className="min-h-8 min-w-8 text-bad" onClick={() => { if (window.confirm(`Remove "${l.name}" from this job?`)) { del.mutate(l.id); if (lab) del.mutate(lab.id); } }}>×</button>}</span>
                    </div>
                  ))}
                </TableShell>
              )}
                  <div className="flex flex-wrap gap-2">
                    {can("jobs.edit") && waiting.length > 0 && <a className={btnClass("secondary")} target="_blank" rel="noreferrer" href={waLink(j.customer?.phone, `Namaste ${(j.customer?.name ?? "").split(" ")[0]} ji, ${started ? "more work is needed on" : "here is the estimate for"} your ${carName(j.vehicle)}: ${waiting.map((l) => `${l.name} ${formatPaise(l.totalPaise)}`).join(", ")}. Please reply YES to approve.`)}><Ico d={ICON.send} />{started ? "Send new lines for approval" : "Send estimate on WhatsApp"}</a>}
                    {can("jobs.edit") && waiting.length > 0 && <Btn kind="secondary" type="button" disabled={yesOnCall.isPending || priced.length === 0} onClick={() => { if (window.confirm(`Did ${j.customer?.name ?? "the customer"} say yes to ${priced.length} line${priced.length === 1 ? "" : "s"} on the phone?`)) yesOnCall.mutate(priced.map((l) => l.id)); }}><Ico d={ICON.check} />Customer said yes on call</Btn>}
                  </div>
              {waiting.length > priced.length && <span className="text-[13px] font-semibold text-[#7a4b05]">A line at ₹0 cannot be approved on call. Remove it and add it again with a price.</span>}
              {can("jobs.prices") && (
                <form className="flex flex-col gap-3 rounded-xl border border-line p-3.5" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-[minmax(0,2fr)_1fr_80px_1fr_1fr]">
                    {can("stock.view") && <StockPicker onPick={(p) => setLine({ kind: "part", name: p.name, qty: line.qty || "1", price: String(p.sellPaise / 100), labour: line.labour, gst: String(p.gstRate ?? 18), partId: p.id })} />}
                    <label className="col-span-2 flex flex-col gap-1.5 md:col-span-1"><span className="text-[13px] font-semibold text-ink-2">Item</span><input aria-label="Name" required placeholder="e.g. Rear brake pads" value={line.name} onChange={(e) => setLine({ ...line, name: e.target.value })} className={FIELD_INPUT} /></label>
                    <label className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">Type</span><select aria-label="Kind" className={FIELD_INPUT} value={line.kind} onChange={(e) => setLine({ ...line, kind: e.target.value as "labour" | "part", partId: e.target.value === "part" ? line.partId : "" })}><option value="part">Part</option><option value="labour">Labour</option></select></label>
                    <label className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">Qty</span><input aria-label="Quantity" type="number" step="any" min="0" value={line.qty} onChange={(e) => setLine({ ...line, qty: e.target.value })} className={FIELD_INPUT} /></label>
                    <label className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">Price (₹)</span><input aria-label="Price in rupees" required inputMode="decimal" placeholder="0" value={line.price} onChange={(e) => setLine({ ...line, price: e.target.value })} className={FIELD_INPUT} /></label>
                    {line.kind === "part" && <label className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">Labour cost (₹)</span><input aria-label="Labour charge in rupees" inputMode="decimal" placeholder="0" value={line.labour} onChange={(e) => setLine({ ...line, labour: e.target.value })} className={FIELD_INPUT} /></label>}
                  </div>
                  <div className="flex flex-wrap items-center gap-3"><Btn type="submit" kind="secondary" disabled={add.isPending}><Ico d={ICON.plus} />Add line</Btn><span className="text-[13px] text-muted">New lines show as Waiting. Work on them starts only after the customer says yes.</span></div>
                </form>
              )}
              {!mainLines.length && discountBox}
            </section>
          )}
          {showMoney && !isMech && (
            <section className={`flex flex-col ${SEC_GAP} rounded-2xl border border-line bg-white p-5`}>
              <div className="flex flex-col gap-0.5"><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Work and prices</h2><span className="text-[13px] text-muted">Tick each line as you finish it. Each line shows how the customer said yes.</span></div>
              <TableShell label="Estimate lines" minW={640}>
                <div role="row" className={`${TABLE_HEAD} ${estGrid}`}><span role="columnheader">Item</span><span role="columnheader">Type</span><span role="columnheader">Qty</span><span role="columnheader" className="text-right">Amount</span><span role="columnheader" className="text-right">Labour cost</span><span role="columnheader">Customer</span></div>
                {pairLabour(mainLines).map(({ l, lab }) => { const ap = approvalOf(l); return (
                  <div role="row" key={l.id} className={`${TABLE_ROW} ${estGrid} text-[15px]`}>
                    <span role="cell" className="flex min-w-0 flex-wrap items-center gap-2.5 font-semibold">{!locked && can("jobs.edit") && isBillable(ap) && <input type="checkbox" className="size-5 flex-none" aria-label={`Done: ${l.name}`} checked={!!l.done} disabled={tick.isPending} onChange={(e) => { tick.mutate({ l: l.id, d: e.target.checked }); if (lab) tick.mutate({ l: lab.id, d: e.target.checked }); }} />}<span className={l.done ? "line-through opacity-60" : ""}>{l.name}</span>{l.partId && can("stock.view") && <Link href={`/app/parts/${l.partId}`} className="ml-2 text-xs font-medium underline">Stock</Link>}{l.partId && isBillable(ap) && can("jobs.edit") && <span className="basis-full"><PartTaken jobId={id} line={l} people={people} defaultPerson={j.assignedToId} locked={locked} /></span>}</span>
                    <span role="cell" className="text-sm capitalize">{l.kind}</span>
                    <span role="cell" className="tabular-nums">{l.qty}</span>
                    <span role="cell" className="text-right font-semibold tabular-nums">{l.kind === "labour" ? "—" : formatPaise(l.totalPaise)}</span>
                    <span role="cell" className="text-right font-semibold tabular-nums">{l.kind === "labour" ? formatPaise(l.totalPaise) : lab ? formatPaise(lab.totalPaise) : "—"}</span>
                    <span role="cell" className="flex flex-wrap items-center gap-2">
                      <Chip tone={isBillable(ap) ? "work" : ap === "declined" ? "bad" : "estimate"}>{APPROVAL_TEXT[ap]}</Chip>
                      {ap !== "pending" && l.approvedBy && <span className="text-xs text-muted">by {l.approvedBy}{l.approvedAt ? ` · ${hhmm(l.approvedAt)}` : ""}</span>}
                      {!locked && can("jobs.prices") && <button type="button" aria-label={`Remove ${l.name}`} className="min-h-8 min-w-8 text-bad" onClick={() => { if (window.confirm(`Remove "${l.name}" from this job?`)) { del.mutate(l.id); if (lab) del.mutate(lab.id); } }}>×</button>}
                    </span>
                  </div>
                ); })}
                {mainLines.length === 0 && <div className="px-4 py-6 text-center text-sm text-ink-2">Nothing approved yet.</div>}
              </TableShell>
              {mainLines.length > 0 && discountBox}
              <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))]">
                <div className="flex flex-col gap-2">
                  <span className="text-[13px] font-semibold text-ink-2">Customer approval</span>
                  <span className="text-[15px]">{counts[0]} approved on WhatsApp · {counts[1]} approved on call · {counts[2]} waiting · {counts[3]} declined.</span>
                  <span className="text-[13px] text-muted">How it is saved: <b>Approved on call · by {me?.user.name.split(" ")[0] ?? "you"} · the time you tap</b>. The line then counts as approved and goes on the bill, the same as a WhatsApp yes.</span>
                </div>
              </div>
            </section>
          )}
          {(isMech || (!showMoney && can("jobs.edit"))) && (
            <Section id="work-h" title="Work to do" aside={<span className="font-normal text-ink-2">Tick each line as you finish it</span>}>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {pairLabour(lines).map(({ l, lab }) => approvalOf(l) === "declined" ? (
                  <li key={l.id} className="flex min-h-[52px] items-center gap-3 rounded-xl bg-[#fde0dc] px-3.5 text-[15px] font-semibold text-[#9b1c1c]"><Ico d={ICON.x} s={20} />{l.name}: customer said no. Do not change.</li>
                ) : isBillable(approvalOf(l)) ? (
                  <li key={l.id} className="flex min-h-[52px] flex-wrap items-center gap-3 rounded-xl border border-line px-3.5 py-1.5">
                    <input type="checkbox" className="size-6 rounded-[7px]" aria-label={`Done: ${l.name}`} checked={!!l.done} disabled={tick.isPending || locked} onChange={(e) => { tick.mutate({ l: l.id, d: e.target.checked }); if (lab) tick.mutate({ l: lab.id, d: e.target.checked }); }} />
                    <span className={`flex-1 text-base font-semibold ${l.done ? "line-through opacity-60" : ""}`}>{l.name}{l.qty !== 1 ? ` × ${l.qty}` : ""}</span>
                    {l.partId && <PartTaken jobId={id} line={l} locked={locked} />}
                  </li>
                ) : (
                  <li key={l.id} className="flex min-h-[52px] items-center gap-3 rounded-xl bg-[#fdf0c8] px-3.5 text-[15px] font-semibold text-[#7a4b05]"><Ico d={ICON.clock} s={20} />{l.name}: waiting for the customer to say yes. Do not start it.</li>
                ))}
                {lines.length === 0 && <li className="text-sm text-ink-2">No work lines yet.</li>}
              </ul>
            </Section>
          )}
          <Section id="photos-h" title="Photos and notes" aside={<span className="font-normal text-ink-2">{(photos.data?.photos?.length ?? 0) + (checkinPhotos.data?.photos?.length ?? 0)} photos</span>}>
            <div className="flex flex-wrap gap-3">
              {[...(checkinPhotos.data?.photos ?? []), ...(photos.data?.photos ?? [])].map((p: { id: string; slot?: string; label?: string; dataUrl: string }) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.id} src={p.dataUrl} alt={p.label ?? p.slot ?? "Job photo"} className="h-28 w-[148px] rounded-xl border border-line bg-[#f2efe8] object-cover" />
              ))}
              
            </div>
            {can("jobs.edit") && <JobPhotos saved={(photos.data?.photos ?? []).length} onSave={(d) => addPhoto.mutateAsync(d)} />}
            {j.notes && <div className="flex items-start gap-3 rounded-xl bg-[#f2efe8] px-3.5 py-2.5"><Ico d={ICON.mic} s={20} /><span className="flex flex-col"><span className="text-[15px] font-semibold">Voice note</span><span className="text-[13px] text-ink-2">“{j.notes}”</span></span></div>}
          </Section>
          <details className="rounded-2xl border border-line bg-white p-5">
            <summary className="cursor-pointer text-[17px] font-[650]">History ({(j.events ?? []).length})</summary>
            <ol className="m-0 flex list-none flex-col p-0">
              {(j.events ?? []).map((e) => (
                <li key={e.id} className="flex gap-4 border-t border-[#f0ece4] py-2.5 text-[15px]"><span className="w-[72px] flex-none pt-0.5 font-mono text-[13px] text-ink-2">{hhmm(e.createdAt)}</span><span>{logText(e)}</span></li>
              ))}
              {(j.events ?? []).length === 0 && <li className="text-sm text-ink-2">Nothing logged yet.</li>}
            </ol>
          </details>
      </JobColumns>
    </Page>
  );
}

/** Plain words for a job event, using its payload when there is one. */
const STATUS_WORDS: Record<string, string> = { received: "Received", inspecting: "Inspecting", estimate_sent: "Estimate sent", approved: "Approved", in_progress: "In work", qc: "Quality check", ready: "Ready", delivered: "Delivered", cancelled: "Cancelled" };
function logText(e: { type: string; payload?: unknown }): string {
  const p = (e.payload ?? {}) as Record<string, unknown>;
  switch (e.type) {
    case "created": return "Job created";
    case "status_changed": return `Status: ${STATUS_WORDS[String(p.from)] ?? p.from ?? "?"} → ${STATUS_WORDS[String(p.to)] ?? p.to ?? "?"}`;
    case "line_added": return p.name ? `Added “${String(p.name)}”` : "Line added";
    case "line_updated": return "Line changed";
    case "line_removed": return "Line removed";
    case "assigned": return "Mechanic changed";
    case "billed": return p.number ? `Bill #${String(p.number)} made` : "Bill made";
    default: return e.type.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
  }
}
