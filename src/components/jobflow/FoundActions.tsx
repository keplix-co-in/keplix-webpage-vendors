"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { formatPaise } from "@/lib/money";
import { ErrorNote } from "@/components/ui";
import { ALink, Btn, FIELD_INPUT } from "@/components/work";
import { serverText } from "@/lib/serverText";

export interface OpenJob { id: string; number: number; status: string; mechanic?: string | null }
export interface LookupExtras {
  openJob?: OpenJob | null; lastKm?: number | null;
  dueServices?: { name: string; dueText: string }[]; declinedLast?: string[];
}
export interface ApptToday { id: string; serviceNote: string; startsAt: string; vehicleId?: string | null; canCheckIn: boolean }
export interface OwnerMismatch { vehicleId: string; owner: { id: string; name: string }; typedCustomer: { id: string; name: string } | null; canMove: boolean }
export interface LookupContext { appointmentToday?: ApptToday | null; udhaar?: { amountPaise: number; bills: number } | null; ownerMismatch?: OwnerMismatch | null }

const STATUS: Record<string, string> = { received: tk("Received"), inspecting: tk("Being checked"), estimate_sent: tk("Waiting for customer to approve"), approved: tk("Approved"), in_progress: tk("Work in progress"), qc: tk("Final check"), ready: tk("Ready for pick-up") };
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
const box = "flex flex-col gap-2.5 rounded-xl border px-4 py-3.5";

export interface FoundActionsProps {
  /** the start/quick buttons are already shown inside the green card (desktop Lookup) */ hideStart?: boolean;
  vehicle: (LookupExtras & { id: string; plate: string }) | null;
  ctx: LookupContext;
  separate: boolean; onSeparate: (v: boolean) => void;
  ownerSame: boolean; onOwnerSame: () => void;
  /** typed phone next to the plate, needed to move the car to a new owner */
  typedPhone: string;
  onMoved: () => void;
  onAddText: (t: string) => void;
  onStart: () => void;
  quickHref?: string;
}

/** What the counter can do the moment a car is found: continue the open job, check in today's booking, start fast, see unpaid balance, handle a sold car. */
export function FoundActions({ vehicle, ctx, separate, onSeparate, ownerSame, onOwnerSame, typedPhone, onMoved, onAddText, onStart, quickHref, hideStart }: FoundActionsProps) {
  const tr = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<unknown>(null);
  const [newOwner, setNewOwner] = useState(""); const [added, setAdded] = useState<string[]>([]);
  const open = vehicle?.openJob ?? null;
  const appt = ctx.appointmentToday ?? null;
  const mm = ctx.ownerMismatch ?? null;
  const run = async (f: () => Promise<void>) => { setErr(null); setBusy(true); try { await f(); } catch (x) { setErr(x); } finally { setBusy(false); } };
  const add = (t: string) => { onAddText(t); setAdded((a) => [...a, t]); };

  return (
    <>
      {ctx.udhaar && (
        <div role="alert" className={`${box} border-[#e8c26a] bg-[#fdf0c8]`}>
          <span className="text-sm font-[650] text-[#7a4b05]">{tr("Unpaid balance:")} {formatPaise(ctx.udhaar.amountPaise)}{ctx.udhaar.bills > 1 ? tr(" on {a} bills", { a: ctx.udhaar.bills }) : ""}</span>
          <span className="text-[13px] text-[#7a4b05]">{tr("This customer still owes money. You can start the job. Remind them when they pay.")}</span>
        </div>
      )}

      {mm && !ownerSame && (
        <div role="group" aria-label={tr("Car owner")} className={`${box} border-[#e8c26a] bg-[#fff8e6]`}>
          <span className="text-sm font-[650]">{tr("This car is saved under {a}, but you typed a different phone number.", { a: mm.owner.name })}</span>
          <span className="text-[13px] text-ink-2">{tr("Same owner, or was the car sold?")}</span>
          {mm.canMove && !mm.typedCustomer && <input aria-label={tr("New owner name")} value={newOwner} onChange={(e) => setNewOwner(e.target.value)} placeholder={tr("New owner name")} className={FIELD_INPUT} />}
          <div className="flex flex-wrap gap-2.5">
            <Btn kind="secondary" onClick={onOwnerSame}>{tr("Same owner")}</Btn>
            {mm.canMove
              ? <Btn disabled={busy || (!mm.typedCustomer && newOwner.trim() === "")} onClick={() => run(async () => {
                  await api.moveVehicle(mm.vehicleId, mm.typedCustomer ? { customerId: mm.typedCustomer.id } : { customer: { name: newOwner.trim(), phone: typedPhone, type: "person" } });
                  onMoved();
                })}>{tr("Move car to new owner")}{mm.typedCustomer ? ` (${mm.typedCustomer.name})` : ""}</Btn>
              : <span className="self-center text-[13px] text-muted">{tr("Only the owner or manager can move a car to a new owner.")}</span>}
          </div>
          <ErrorNote error={err} />
        </div>
      )}

      {appt && !open && (
        <div className={`${box} border-[#b7cdf6] bg-[#eef3fe]`}>
          <span className="text-sm font-[650] text-[#1d3f99]">{tr("Booked for today at {a}: {b}", { a: time(appt.startsAt), b: appt.serviceNote })}</span>
          {appt.canCheckIn
            ? <div><Btn disabled={busy} onClick={() => run(async () => { const job = await api.arriveAppointment(appt.id, { ...(vehicle ? { vehicleId: vehicle.id } : {}) }); router.push(`/app/jobs/${job.id}`); })}>{tr("Check in this booking")}</Btn></div>
            : <span className="text-[13px] text-ink-2">{tr("Ask the owner or manager to check this booking in.")}</span>}
          {!mm && <ErrorNote error={err} />}
        </div>
      )}

      {open && !separate && (
        <div role="group" aria-label={tr("Open job")} className={`${box} border-[#e8c26a] bg-[#fff8e6]`}>
          <span className="text-sm font-[650]">{tr("This car already has an open job: #{a}", { a: open.number })}</span>
          <span className="text-[13px] text-ink-2">{tr(STATUS[open.status] ?? open.status)}{open.mechanic ? tr(" · with {a}", { a: open.mechanic }) : tr(" · no mechanic yet")}</span>
          <div className="flex flex-wrap items-center gap-2.5">
            <ALink href={`/app/jobs/${open.id}`} kind="primary">{tr("Open that job")}</ALink>
            <ALink href={`/app/jobs/${open.id}#work-h`}>{tr("Add work to that job")}</ALink>
            <button type="button" onClick={() => onSeparate(true)} className="cursor-pointer border-0 bg-transparent px-1 text-[13px] font-semibold text-ink-2 underline">{tr("Start a separate job")}</button>
          </div>
        </div>
      )}
      {open && separate && <span role="status" className="text-[13px] text-ink-2">{tr("Starting a separate job for this car. Job #{a} stays open.", { a: open.number })}</span>}

      {vehicle && (!open || separate) && (
        <div className="flex flex-col gap-3">
          {!hideStart && <div className="flex flex-wrap items-center gap-3">
            <Btn onClick={onStart} className="min-h-[52px] px-6 text-base">{tr("Start new job for this car")}</Btn>
            {quickHref && <ALink href={quickHref}>{tr("Quick job")}</ALink>}
            {vehicle.lastKm ? <span className="text-sm text-ink-2">{tr("Last km:")} {vehicle.lastKm.toLocaleString("en-IN")}</span> : null}
          </div>}
          {hideStart && vehicle.lastKm ? <span className="text-sm text-ink-2">{tr("Last km:")} {vehicle.lastKm.toLocaleString("en-IN")}</span> : null}
          {!!vehicle.dueServices?.length && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-ink-2">{tr("Service due")}</span>
              <div className="flex flex-wrap gap-2">
                {vehicle.dueServices.map((d) => <button key={d.name} type="button" disabled={added.includes(d.name)} onClick={() => add(d.name)} className="min-h-10 cursor-pointer rounded-full border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink disabled:opacity-60">{added.includes(d.name) ? tr("Added") : tr("Add")}: {serverText(tr, d.name)} ({serverText(tr, d.dueText)})</button>)}
              </div>
            </div>
          )}
          {!!vehicle.declinedLast?.length && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-ink-2">{tr("Customer said no to this last time")}</span>
              <div className="flex flex-wrap gap-2">
                {vehicle.declinedLast.map((d) => <button key={d} type="button" disabled={added.includes(d)} onClick={() => add(d)} className="min-h-10 cursor-pointer rounded-full border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink disabled:opacity-60">{added.includes(d) ? tr("Added") : "Add"}: {d}</button>)}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
