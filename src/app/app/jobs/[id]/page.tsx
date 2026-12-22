"use client";
import { JobPhoto } from "@/components/work/JobPhoto";
import { useT, tk } from "@/lib/i18n";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { useSeesCustomers } from "@/hooks/useSeesCustomers";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Btn, Chip, FIELD_INPUT, NoAccess, Page, Section, btnClass, carName } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { StockPicker } from "@/components/StockPicker";
import { StepHeader, JobColumns, RailCard, Ico, ICON } from "@/components/steps";
import { TimeNeeded } from "@/components/jobflow/TimeNeeded";
import { RemoveReason } from "@/components/jobflow/RemoveReason";
import { ItemCard } from "@/components/jobflow/ItemCard";
import { JobPhotos } from "@/components/jobflow/JobPhotos";
import { PhJobWork } from "@/components/phone/PhJobWork";
import { steps } from "@/lib/steps";
import { AskPart } from "@/components/jobflow/AskPart";
import { SendEstimate } from "@/components/jobflow/SendEstimate";
import { APPROVAL_TEXT, approvalOf, billTotals, isBillable, pairLabour, type Approval } from "@/lib/jobflow";
import { WorkDoneActions } from "@/components/jobflow/Actions";
import { PartAsks } from "@/components/jobflow/PartAsks";
import { canTakeJobs } from "@/lib/staff";
import { isPartAsk, workDoneBlocked } from "@/lib/jobflow";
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
  const tr = useT();
  const { id } = use(params);
  const router = useRouter(); const qc = useQueryClient(); const can = useCan(); const sees = useSeesCustomers(); const me = useMe().data;
  // RBAC: ask the server for nothing until the role is known to be allowed on this page (the guard further down shows NoAccess)
  const allowed = can(["jobs.view_all", "jobs.view_own"]);
  const q = useQuery({ queryKey: ["job", id], queryFn: () => api.job(id), enabled: allowed });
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
  // a part the customer has seen comes off only with a reason: the server asks, then the card shows the box
  const [asking, setAsking] = useState<string | null>(null);
  const del = useMutation({
    mutationFn: async (v: { l: string; lab?: string; reason?: string }) => {
      await api.deleteLine(id, v.l, v.reason);
      if (v.lab) await api.deleteLine(id, v.lab, v.reason);
    },
    onSuccess: () => { setAsking(null); refresh(); void qc.invalidateQueries({ queryKey: ["parts"] }); },
    onError: (e, v) => { if (e instanceof ApiError && e.code === "REASON_NEEDED") setAsking(v.l); },
  });
  const [line, setLine] = useState({ kind: "part" as "labour" | "part", name: "", qty: "1", price: "", labour: "", gst: "18", partId: "" });
  const [addErr, setAddErr] = useState("");
  const add = useMutation({
    mutationFn: async () => {
      const unitPaise = line.price.trim() ? rupeesToPaise(line.price) : null;
      if (unitPaise === null) throw new Error(tr("Enter a valid price in rupees."));
      // a part can carry its own labour charge, saved as a separate labour line so bill and GST stay correct
      const labourPaise = line.kind === "part" && line.labour.trim() ? rupeesToPaise(line.labour) : 0;
      if (labourPaise === null) throw new Error(tr("Enter a valid labour charge in rupees."));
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

  const stepsQ = useQuery({ queryKey: ["job-steps", id], queryFn: () => steps.steps(id), retry: false, enabled: allowed });
  const sd = stepsQ.data;
  const estQ = useQuery({ queryKey: ["estimate", id], queryFn: () => steps.estimate(id), retry: false, enabled: allowed });
  const discountPaise: number = estQ.data?.estimate?.discountPaise ?? 0;
  const photos = useQuery({ queryKey: ["job-photos", id], queryFn: () => steps.photos(id, "job"), enabled: allowed });
  const checkinPhotos = useQuery({ queryKey: ["job-photos-ci", id], queryFn: () => steps.photos(id, "checkin"), enabled: allowed });
  const tick = useMutation({ mutationFn: (v: { l: string; d: boolean }) => steps.tick(id, v.l, v.d), onSuccess: refresh });
  const addPhoto = useMutation({ mutationFn: (dataUrl: string) => steps.addPhoto(id, { area: "job", label: "Job photo", dataUrl }), onSuccess: () => void qc.invalidateQueries({ queryKey: ["job-photos", id] }) });
  if (!can(["jobs.view_all", "jobs.view_own"])) return <Page><NoAccess need={tr("See all jobs")} phone={can("jobs.edit") ? tr("Job work is for mechanics and the counter. Ask the owner if you need it. Roles are set in Staff and roles.") : tr("Job cards with prices are for the counter and mechanics. Accounts see bills instead. Roles are set by the owner in Staff and roles.")} /></Page>;
  if (q.isLoading) return <Loading />;
  const j = q.data;
  if (!j) return <ErrorNote error={q.error ?? new Error(tr("Job not found"))} />;

  const isMech = !can("jobs.view_all") && can("jobs.view_own");
  // the server strips every *Paise field without jobs.prices; the screen also refuses to show one it was handed anyway
  const showMoney = can("jobs.prices") && (j.lines?.some((l) => l.totalPaise !== undefined) || j.estimatePaise !== undefined);
  const lines = j.lines ?? [];
  const canBill = can("bills.create");
  const assignee = j.assignedTo?.name ?? (j.assignedToId ? tr("Assigned") : null);
  const regular = me?.garage.gstType === "regular";
  const tot = billTotals(lines, discountPaise, regular);
  const waiting = lines.filter((l) => approvalOf(l) === "pending");
  // a part and its labour are one row on screen (two lines underneath, so bill and GST stay correct)
  const estRows = pairLabour(waiting.filter((l) => !isPartAsk(l)));
  const wa = callablePhone(j.customer?.phone);

  const billable = lines.filter((l) => isBillable(approvalOf(l)));
  // waiting lines sit in the Estimate box until the customer says yes or no
  const mainLines = lines.filter((l) => approvalOf(l) !== "pending");
  // before work starts the box is the estimate; anything added after that is extra work
  const started = ["in_progress", "qc", "ready"].includes(j.status);
  const waitingPaise = waiting.reduce((n, l) => n + (l.totalPaise ?? 0), 0);
  const estimatePaise = lines.filter((l) => approvalOf(l) !== "declined").reduce((n, l) => n + (l.totalPaise ?? 0), 0);
  // the server locks a billed, delivered or cancelled job, so its edit controls are not offered
  const remove = (l: { id: string; name: string }, lab?: { id: string }) => { if (window.confirm(tr("Remove \"{a}\" from this job?", { a: l.name }))) del.mutate({ l: l.id, lab: lab?.id }); };
  const reasonBox = (l: { id: string; name: string }, lab?: { id: string }) => (asking === l.id ? <RemoveReason name={l.name} busy={del.isPending} onKeep={() => { setAsking(null); del.reset(); }} onSave={(reason) => del.mutate({ l: l.id, lab: lab?.id, reason })} /> : undefined);
  const taken = (l: { takenAt?: string | null; takenBy?: string | null }) => (l.takenAt ? <span className="text-[13px] font-semibold text-[#135c32]">{tr("Taken from stock")}{l.takenBy ? ` · ${l.takenBy}` : ""}</span> : undefined);
  const locked = !!j.bill || j.status === "delivered" || j.status === "cancelled";
  // a ₹0 line has no price for the customer to say yes to
  const priced = waiting.filter((l) => (l.totalPaise ?? 0) > 0);
  // a mechanic's part request (no price yet) has its own box: the counter prices it, then approves or rejects
  const asks = waiting.filter(isPartAsk);
  const toSend = waiting.filter((l) => !isPartAsk(l));
  const tasks = pairLabour(billable);
  const doneCount = tasks.filter((t) => t.l.done).length;
  const nextText = j.status === "cancelled" ? tr("This job was cancelled.")
    : j.status === "delivered" ? tr("The car has been delivered.")
    : j.bill ? tr("Bill made. Hand the car over.")
    : j.status === "ready" ? tr("Work is done. Make the bill.")
    : !lines.length ? tr("Add the work and prices.")
    : !billable.length ? tr("Get the customer's yes.")
    : tr("{a} of {b} tasks done", { a: doneCount, b: tasks.length }) + (waiting.length ? tr(" · {a} waiting for the customer", { a: waiting.length }) : "");

  // one discount box, right under whichever table has the lines
  const discountBox = !locked && can("jobs.prices") && (
    <form className="ml-auto flex w-full max-w-sm flex-col gap-2 border-t border-line pt-3 text-[15px]" onSubmit={(e) => { e.preventDefault(); const p = rupeesToPaise((disc ?? "").trim() || "0"); if (p !== null) discount.mutate(p); }}>
      <div className="flex justify-between gap-3"><span>{tr("Items")}</span><span className="tabular-nums">{formatPaise(estimatePaise)}</span></div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="disc">{tr("Discount (₹)")}</label>
        <span className="flex items-center gap-2">
          <input id="disc" inputMode="decimal" className={`${FIELD_INPUT} !w-28 text-right`} placeholder="0" value={disc ?? (discountPaise ? String(discountPaise / 100) : "")} onChange={(e) => setDisc(e.target.value)} />
          <Btn type="submit" kind="secondary" disabled={discount.isPending || disc === null || rupeesToPaise(disc.trim() || "0") === null}>{discount.isPending ? tr("Applying…") : tr("Apply")}</Btn>
        </span>
      </div>
      {discount.error && <ErrorNote error={discount.error} />}
      <div className="flex justify-between gap-3 border-t border-line pt-2 text-[19px] font-bold"><span>{tr("Total")}</span><span className="tabular-nums">{formatPaise(Math.max(0, estimatePaise - discountPaise))}</span></div>
      <span className="text-right text-xs text-muted">{tr("before GST")}</span>
    </form>
  );

  return (
    <Page>
      <StepHeader job={j} active="work" chip={<Chip status={j.status} />} actions={!can("jobs.edit") && <Chip tone="received">{tr("View only")}</Chip>}
        sub={[j.vehicle?.fuel, j.odometerKm ? `${j.odometerKm.toLocaleString("en-IN")} km` : null, j.createdAt ? tr("came in {a}", { a: hhmm(j.createdAt) }) : null, j.promisedAt ? tr("promised by {a}", { a: new Date(j.promisedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) }) : null].filter(Boolean).join(" · ")} />
      <ErrorNote error={workDone.error ?? assign.error ?? del.error ?? add.error ?? yesOnCall.error ?? discount.error ?? tick.error ?? addPhoto.error} />
      {!isMech && <RefundAdvance jobId={id} unappliedPaise={j.advanceUnappliedPaise} />}
      {saveWarn && <p role="alert" className="rounded-xl bg-bad-soft p-3 text-sm text-bad-ink">{saveWarn}</p>}

      <JobColumns rail={<>
          <RailCard next={nextText}>
            {showMoney && !isMech && (
              <div className="flex flex-col gap-2 border-b border-line pb-3">
              {([[tr("Labour"), tot.labour], [tr("Parts"), tot.parts], [tr("Discount"), -tot.discount], ...(regular ? [[tr("Taxable value"), tot.taxable], ["CGST", tot.cgst], ["SGST", tot.sgst]] : [])] as [string, number][]).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 text-[15px]"><span>{k}</span><span className="tabular-nums">{v < 0 ? "−" + formatPaise(-v) : formatPaise(v)}</span></div>
              ))}
              <div className="flex justify-between gap-3 border-t border-line pt-2.5 text-[15px] font-bold"><span>{tr("Approved total")}</span><span className="tabular-nums">{formatPaise(tot.total)}</span></div>
              <span className="text-[13px] leading-[1.45] text-muted">{regular ? tr("Tax invoice, because this garage is GST Regular. ") : ""}{tr("Only approved lines are billed.")}</span>
              {sd?.discountLimit && <span className="rounded-lg bg-[#fdf0c8] px-2.5 py-1.5 text-[13px] font-semibold text-[#7a4b05]">{tr("Your discount limit is")} {sd.discountLimit.pct}%{sd.discountLimit.capPaise != null ? tr(" (up to {a} on this bill)", { a: formatPaise(sd.discountLimit.capPaise) }) : ""}{tr(". More needs the owner.")}</span>}
              </div>
            )}
          {j.status === "delivered" || j.bill ? (
            <>
              {j.bill && !isMech && can("bills.view") && <ALink href={`/app/bills/${j.bill.id}`}>{tr("Open bill")}</ALink>}
              {j.bill && j.status !== "delivered" && canBill && <ALink kind="primary" href={`/app/jobs/${id}/handover`}>{tr("Go to handover")}</ALink>}
            </>
          ) : j.status === "ready" ? (
            canBill && <ALink kind="primary" href={`/app/jobs/${id}/bill`}>{tr("Make the bill")}</ALink>
          ) : (
            j.status !== "cancelled" && can("jobs.edit") && <WorkDoneActions blocked={workDoneBlocked(j.status, lines) ? tr("Nothing is approved yet. Get the customer's yes first.") : undefined} canBill={canBill} isMech={isMech} busy={workDone.isPending} onWorkDone={() => workDone.mutate(isMech ? null : `/app/jobs/${id}/bill`)} waHref={wa ? `https://wa.me/${wa.length === 10 ? "91" + wa : wa}` : undefined} />
          )}
          {!isMech && j.status === "delivered" && !j.bill && !!j.cancelledBills?.length && canBill && <ALink kind="primary" href={`/app/jobs/${id}/bill`}>{tr("Make the bill again")}</ALink>}
          {!isMech && can("bills.view") && (j.cancelledBills ?? []).map((c) => <Link key={c.id} href={`/app/bills/${c.id}`} className="text-[13px] text-bad">{tr("Bill #")}{c.number} {tr("was cancelled")}{c.cancelReason ? `: ${c.cancelReason}` : ""}</Link>)}
              <ALink href={`/app/jobs/${id}/print`}>{tr("Print job card")}</ALink>
          </RailCard>
          <Section id="cust-h" title={tr("Customer and mechanic")} className="gap-2.5">
            {j.customer && sees && <Link href={`/app/customers/${j.customer.id}`} className="text-sm font-semibold">{tr("Open customer page")}</Link>}
            {sd?.earlierVisits?.count > 0 && <span className="text-[13px] text-ink-2">{sd.earlierVisits.count} {tr("earlier visit")}{sd.earlierVisits.count > 1 ? "s" : ""} {tr("· last on")} {new Date(sd.earlierVisits.lastAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>}
            {isMech && !wa && <span className="text-[13px] text-muted">{tr("Customer number is kept with the counter.")}</span>}
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-ink-2">{tr("Assigned mechanic")}</span>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[15px] font-[650]">{assignee ?? tr("Not given")}</span>
                {can("jobs.assign") && !changing && <button type="button" onClick={() => setChanging(true)} className="min-h-9 cursor-pointer rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold">{tr("Change")}</button>}
              </div>
              {changing && (
                <select aria-label={tr("Mechanic")} defaultValue="" onChange={(e) => e.target.value && assign.mutate(e.target.value)} className={FIELD_INPUT}>
                  <option value="">{tr("Pick a mechanic")}</option>
                  {(staff.data ?? []).filter(canTakeJobs).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              )}
              <span className="text-[13px] text-muted">{tr("Owner and manager can give the job to someone else. The new mechanic sees it on their list.")}</span>
            </div>
          </Section>
      </>}>
          {isMech && !locked && j.status !== "ready" && <AskPart jobId={id} onSent={refresh} />}
          <TimeNeeded jobId={id} value={j.estHours} canEdit={!locked && can("jobs.edit") && can("jobs.view_all")} />
          {!locked && showMoney && !isMech && can(["jobs.prices", "jobs.edit"]) && (
            <section aria-labelledby="est-h" className={`${started ? "order-last " : ""}flex flex-col gap-3.5 rounded-2xl border-2 border-[#c2410c] bg-white p-5`}>
              <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex flex-col gap-0.5"><h2 id="est-h" className="m-0 font-sans text-[19px] font-bold tracking-normal text-[#c2410c]">{started ? tr("Extra work") : tr("Estimate")}</h2><span className="text-[13px] text-muted">{started ? tr("Found something more? Add it here. It is billed only after the customer says yes.") : tr("Add each job or part and its price, then get the customer’s yes. Only approved lines are billed.")}</span></div><div className="flex flex-col items-end"><b className="text-[19px] tabular-nums">{formatPaise(started ? waitingPaise : estimatePaise)}</b><span className="text-xs text-muted">{started ? tr("Waiting for the customer") : tr("Estimate total")}{tr(", before GST and discount")}</span></div></div>
              {showMoney && can("jobs.prices") && <PartAsks jobId={id} asks={asks} onDone={refresh} />}
              {toSend.length > 0 && (
                <ul aria-label={tr("Waiting for the customer")} className="m-0 flex list-none flex-col gap-2.5 p-0">
                  {estRows.map(({ l, lab }) => (
                    <ItemCard key={l.id} line={l} labour={lab} stock={taken(l)} ask={reasonBox(l, lab)} status={<Chip tone="estimate">{tr("Waiting for customer")}</Chip>}
                      onRemove={!locked && can("jobs.prices") ? () => remove(l, lab) : undefined} />
                  ))}
                </ul>
              )}
                  <div className="flex flex-wrap gap-2">
                    {can("jobs.edit") && <SendEstimate jobId={id} hasNew={toSend.length > 0} label={started ? tr("Send new lines for approval") : tr("Send estimate on WhatsApp")} phone={j.customer?.phone}
                      text={`Namaste ${(j.customer?.name ?? "").split(" ")[0]} ji, ${started ? "more work is needed on" : "here is the estimate for"} your ${carName(j.vehicle)}: ${toSend.map((l) => `${l.name} ${formatPaise(l.totalPaise)}`).join(", ")}.`} onSent={refresh} />}
                    {can("jobs.edit") && toSend.length > 0 && <Btn kind="secondary" type="button" disabled={yesOnCall.isPending || priced.length === 0} onClick={() => { if (window.confirm(tr("Did {a} say yes to {b} on the phone?", { a: j.customer?.name ?? tr("the customer"), b: priced.length === 1 ? tr("1 line") : tr("{n} lines", { n: priced.length }) }))) yesOnCall.mutate(priced.map((l) => l.id)); }}><Ico d={ICON.check} />{tr("Customer said yes on call")}</Btn>}
                  </div>
              {toSend.length > priced.length && <span className="text-[13px] font-semibold text-[#7a4b05]">{tr("A line at ₹0 cannot be approved on call. Remove it and add it again with a price.")}</span>}
              {can("jobs.prices") && (
                <form className="flex flex-col gap-3 rounded-xl border border-line p-3.5" noValidate onSubmit={(e) => {
                  e.preventDefault();
                  const bad = !line.name.trim() ? tr("Enter the item name.") : !(Number(line.qty) > 0) ? tr("Quantity must be more than 0.") : rupeesToPaise(line.price) === null ? tr("Enter a price of 0 or more.") : "";
                  setAddErr(bad); if (!bad) add.mutate();
                }}>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-[minmax(0,2fr)_1fr_80px_1fr_1fr]">
                    {can("stock.view") && <StockPicker onService={(s) => setLine({ ...line, kind: "labour", name: s.name, qty: "1", price: String(s.pricePaise / 100), labour: "", gst: String(s.gstRate ?? 18), partId: "" })} onPick={(p) => setLine({ kind: "part", name: p.name, qty: line.qty || "1", price: String(p.sellPaise / 100), labour: line.labour, gst: String(p.gstRate ?? 18), partId: p.id })} />}
                    <label className="col-span-2 flex flex-col gap-1.5 md:col-span-1"><span className="text-[13px] font-semibold text-ink-2">{tr("Item")}</span><input aria-label={tr("Name")} required placeholder={tr("e.g. Rear brake pads")} value={line.name} onChange={(e) => setLine({ ...line, name: e.target.value })} className={FIELD_INPUT} /></label>
                    <label className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">{tr("Type")}</span><select aria-label={tr("Kind")} className={FIELD_INPUT} value={line.kind} onChange={(e) => setLine({ ...line, kind: e.target.value as "labour" | "part", partId: e.target.value === "part" ? line.partId : "" })}><option value="part">{tr("Part")}</option><option value="labour">{tr("Labour")}</option></select></label>
                    <label className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">{tr("Qty")}</span><input aria-label={tr("Quantity")} type="number" step="any" min="0" value={line.qty} onChange={(e) => setLine({ ...line, qty: e.target.value })} className={FIELD_INPUT} /></label>
                    <label className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">{tr("Price (₹)")}</span><input aria-label={tr("Price in rupees")} required inputMode="decimal" placeholder="0" value={line.price} onChange={(e) => setLine({ ...line, price: e.target.value })} className={FIELD_INPUT} /></label>
                    {line.kind === "part" && <label className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">{tr("Labour cost (₹)")}</span><input aria-label={tr("Labour charge in rupees")} inputMode="decimal" placeholder="0" value={line.labour} onChange={(e) => setLine({ ...line, labour: e.target.value })} className={FIELD_INPUT} /></label>}
                  </div>
                  {addErr && <span role="alert" className="text-[13px] text-bad">{addErr}</span>}
                  <div className="flex flex-wrap items-center gap-3"><Btn type="submit" kind="secondary" disabled={add.isPending}><Ico d={ICON.plus} />{tr("Add line")}</Btn><span className="text-[13px] text-muted">{tr("New lines show as Waiting. Work on them starts only after the customer says yes.")}</span></div>
                </form>
              )}
              {!mainLines.length && discountBox}
            </section>
          )}
          {showMoney && !isMech && (
            <section className={`flex flex-col ${SEC_GAP} rounded-2xl border border-line bg-white p-5`}>
              <div className="flex flex-col gap-0.5"><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Work and prices")}</h2><span className="text-[13px] text-muted">{tr("Tick each item when it is done.")}</span></div>
              <ul aria-label={tr("Work and prices")} className="m-0 flex list-none flex-col gap-2.5 p-0">
                {pairLabour(mainLines).map(({ l, lab }) => { const ap = approvalOf(l); return (
                  <ItemCard key={l.id} line={l} labour={lab}
                    tick={!locked && can("jobs.edit") && isBillable(ap) ? <input type="checkbox" className="size-6 flex-none" aria-label={tr("Done: {a}", { a: l.name })} checked={!!l.done} disabled={tick.isPending} onChange={(e) => { tick.mutate({ l: l.id, d: e.target.checked }); if (lab) tick.mutate({ l: lab.id, d: e.target.checked }); }} /> : undefined}
                    extra={l.partId && can("stock.view") ? <Link href={`/app/parts/${l.partId}`} className="text-xs font-medium underline">{tr("Stock")}</Link> : undefined}
                    status={<><Chip tone={isBillable(ap) ? "work" : ap === "declined" ? "bad" : "estimate"}>{APPROVAL_TEXT[ap]}</Chip>{ap !== "pending" && l.approvedBy && <span className="text-xs text-muted">{tr("by")} {l.approvedBy}{l.approvedAt ? ` · ${hhmm(l.approvedAt)}` : ""}</span>}</>}
                    stock={taken(l)} ask={reasonBox(l, lab)}
                    onRemove={!locked && can("jobs.prices") ? () => remove(l, lab) : undefined} />
                ); })}
                {mainLines.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-2">{tr("Nothing approved yet.")}</li>}
              </ul>
              {mainLines.length > 0 && discountBox}
            </section>
          )}
          {(isMech || (!showMoney && can("jobs.edit"))) && (
            <Section id="work-h" title={tr("Work to do")} aside={<span className="font-normal text-ink-2">{tr("Tick each line as you finish it")}</span>}>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {pairLabour(lines).map(({ l, lab }) => approvalOf(l) === "declined" ? (
                  <li key={l.id} className="flex min-h-[52px] items-center gap-3 rounded-xl bg-[#fde0dc] px-3.5 text-[15px] font-semibold text-[#9b1c1c]"><Ico d={ICON.x} s={20} />{l.name}{tr(": customer said no. Do not change.")}</li>
                ) : isBillable(approvalOf(l)) ? (
                  <li key={l.id} className="flex min-h-[52px] flex-wrap items-center gap-3 rounded-xl border border-line px-3.5 py-1.5">
                    <input type="checkbox" className="size-6 rounded-[7px]" aria-label={tr("Done: {a}", { a: l.name })} checked={!!l.done} disabled={tick.isPending || locked} onChange={(e) => { tick.mutate({ l: l.id, d: e.target.checked }); if (lab) tick.mutate({ l: lab.id, d: e.target.checked }); }} />
                    <span className={`flex-1 text-base font-semibold ${l.done ? "line-through opacity-60" : ""}`}>{l.name}{l.qty !== 1 ? ` × ${l.qty}` : ""}</span>
                    {taken(l)}
                  </li>
                ) : (
                  <li key={l.id} className="flex min-h-[52px] items-center gap-3 rounded-xl bg-[#fdf0c8] px-3.5 text-[15px] font-semibold text-[#7a4b05]"><Ico d={ICON.clock} s={20} />{l.name}{tr(": waiting for the customer to say yes. Do not start it.")}</li>
                ))}
                {lines.length === 0 && <li className="text-sm text-ink-2">{tr("No work lines yet.")}</li>}
              </ul>
            </Section>
          )}
          <Section id="photos-h" title={tr("Photos and notes")} aside={<span className="font-normal text-ink-2">{(photos.data?.photos?.length ?? 0) + (checkinPhotos.data?.photos?.length ?? 0)} {tr("photos")}</span>}>
            <div className="flex flex-wrap gap-3">
              {[...(checkinPhotos.data?.photos ?? []), ...(photos.data?.photos ?? [])].map((p: { id: string; slot?: string; label?: string; dataUrl: string }) => (
                <JobPhoto key={p.id} src={p.dataUrl} alt={p.label ?? p.slot ?? tr("Job photo")} className="h-28 w-[148px] rounded-xl border border-line bg-[#f2efe8] object-cover" />
              ))}
              
            </div>
            {can("jobs.edit") && <JobPhotos saved={(photos.data?.photos ?? []).length} onSave={(d) => addPhoto.mutateAsync(d)} />}
            {j.notes && <div className="flex items-start gap-3 rounded-xl bg-[#f2efe8] px-3.5 py-2.5"><Ico d={ICON.mic} s={20} /><span className="flex flex-col"><span className="text-[15px] font-semibold">{tr("Voice note")}</span><span className="text-[13px] text-ink-2">“{j.notes}”</span></span></div>}
          </Section>
          <details className="rounded-2xl border border-line bg-white p-5">
            <summary className="cursor-pointer text-[17px] font-[650]">{tr("History ({a})", { a: (j.events ?? []).length })}</summary>
            <ol className="m-0 flex list-none flex-col p-0">
              {(j.events ?? []).map((e) => (
                <li key={e.id} className="flex gap-4 border-t border-[#f0ece4] py-2.5 text-[15px]"><span className="w-[72px] flex-none pt-0.5 font-mono text-[13px] text-ink-2">{hhmm(e.createdAt)}</span><span>{logText(e, tr)}</span></li>
              ))}
              {(j.events ?? []).length === 0 && <li className="text-sm text-ink-2">{tr("Nothing logged yet.")}</li>}
            </ol>
          </details>
      </JobColumns>
    </Page>
  );
}

/** Plain words for a job event, using its payload when there is one. */
const STATUS_WORDS: Record<string, string> = { received: tk("Received"), inspecting: tk("Inspecting"), estimate_sent: tk("Estimate sent"), approved: tk("Approved"), in_progress: tk("In work"), qc: tk("Quality check"), ready: tk("Ready"), delivered: tk("Delivered"), cancelled: tk("Cancelled") };
function logText(e: { type: string; payload?: unknown }, tr: (s: string, v?: Record<string, string | number | null | undefined>) => string): string {
  const p = (e.payload ?? {}) as Record<string, unknown>;
  switch (e.type) {
    case "created": return tr("Job created");
    case "status_changed": return tr("Status: {a} → {b}", { a: tr(STATUS_WORDS[String(p.from)] ?? String(p.from ?? "?")), b: tr(STATUS_WORDS[String(p.to)] ?? String(p.to ?? "?")) });
    case "line_added": return p.name ? tr("Added “{a}”", { a: String(p.name) }) : tr("Line added");
    case "line_updated": return tr("Line changed");
    case "line_removed": return tr("Line removed");
    case "assigned": return tr("Mechanic changed");
    case "billed": return p.number ? tr("Bill #{a} made", { a: String(p.number) }) : tr("Bill made");
    default: return e.type.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
  }
}
