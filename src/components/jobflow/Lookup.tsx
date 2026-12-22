"use client";
import { useT } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { steps } from "@/lib/steps";
import { useCan, useMe } from "@/hooks/useMe";
import { lookupKind, lookupQuery, lookupReady } from "@/lib/jobflow";
import { formatPlate } from "@/lib/plate";
import { ALink, Btn, FIELD_INPUT, FIELD_LABEL, carName } from "@/components/work";
import { FoundActions, type LookupContext, type LookupExtras, type OpenJob } from "./FoundActions";

export interface LCustomer { id: string; name: string; phone?: string | null; visits?: number; lastVisit?: string | null; lastKm?: number | null }
export interface LVehicle extends LookupExtras { id: string; plate: string; make?: string | null; model?: string | null; year?: number | null; fuel?: string | null; lastVisit?: string | null }
export interface LookupState { q: string; customer: LCustomer | null; vehicle: LVehicle | null; /** nothing found: add customer and car here */ isNew: boolean; /** known customer, but a car we have not seen */ addCar: boolean;
  /** counter chose "Start a separate job" although the car has an open job: send allowSeparate */ separate?: boolean;
  /** the open job (or an unanswered "same owner or sold?") must be dealt with before a new job can be saved */ blocked?: boolean }

const shortDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "");

/** Board "1. Find the car and customer": one box for a plate or a phone number. Known cars fill in; a phone with several cars shows a car picker. */
export interface LookupActions {
  /** add a service or declined work to the problem box */ onAddText: (t: string) => void;
  /** "Start job for this car": go to the problem box */ onStart: () => void;
  quickHref?: string;
  /** show the "customer phone, if different" box (needs customers.phone) */ phoneCheck?: boolean;
}

export function Lookup({ onChange, initial = "", actions }: { onChange: (s: LookupState) => void; initial?: string; actions?: LookupActions }) {
  const tr = useT();
  const can = useCan(); const mechanic = useMe().data?.role.key === "mechanic";
  const canQuick = can("bills.create");
  const qc = useQueryClient();
  const [q, setQ] = useState(initial);
  const [pick, setPick] = useState<string | "new" | null>(null);
  const [typed, setTyped] = useState(""); const [separate, setSeparate] = useState(false); const [ownerSame, setOwnerSame] = useState(false);
  const ready = lookupReady(q);
  const key = lookupQuery(q);
  const phoneKey = actions?.phoneCheck && lookupKind(q) === "plate" && lookupQuery(typed).length === 10 ? lookupQuery(typed) : "";
  const res = useQuery({ queryKey: ["lookup", key, phoneKey], queryFn: () => (phoneKey ? steps.lookup(key, phoneKey) : steps.lookup(key)), enabled: ready });
  const ctx: LookupContext = ready ? (res.data ?? {}) : {};
  const customer: LCustomer | null = ready ? res.data?.customer ?? null : null;
  const vehicles: LVehicle[] = ready ? res.data?.vehicles ?? [] : [];
  const kind = lookupKind(q);
  // A plate that matches one car, or a phone with one car, picks it by itself.
  const auto = vehicles.length === 1 ? vehicles[0]! : kind === "plate" ? vehicles.find((v) => lookupQuery(v.plate) === key) ?? null : null;
  const vehicle = pick === "new" ? null : vehicles.find((v) => v.id === pick) ?? auto;
  const done = ready && !res.isLoading;
  const isNew = done && !customer;
  const addCar = done && !!customer && (pick === "new" || (!vehicle && vehicles.length === 0));
  const openJob: OpenJob | null = vehicle?.openJob ?? null;
  const blocked = !!actions && ((!!openJob && !separate) || (!!ctx.ownerMismatch && !ownerSame));
  useEffect(() => { onChange({ q, customer, vehicle, isNew, addCar, separate: !!openJob && separate, blocked }); }, [q, customer?.id, vehicle?.id, isNew, addCar, separate, blocked]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="plate" className={FIELD_LABEL}>{tr("Number plate or phone number")}</label>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex max-w-[380px] flex-[1_1_260px] items-stretch overflow-hidden rounded-lg border-2 border-ink bg-white">
            <span aria-hidden className="flex items-end bg-[#1d3f99] px-2 pb-1 text-[11px] font-semibold text-white">{tr("IND")}</span>
            <input id="plate" value={q} onChange={(e) => { setQ(e.target.value); setPick(null); setSeparate(false); setOwnerSame(false); }} placeholder="HR 26 AB 1234 or 98110 22457" autoComplete="off" className="h-[52px] min-w-0 flex-1 border-0 px-3 font-mono text-2xl font-semibold uppercase tracking-[.08em] text-ink" />
          </span>
          <span className="text-[13px] leading-[1.45] text-muted">{tr("We match the plate however it is typed: MH12AB1234 = mh 12 ab 1234.")}</span>
        </div>
      </div>
      {actions?.phoneCheck && kind === "plate" && ready && (
        <div className="flex max-w-[380px] flex-col gap-1.5">
          <label htmlFor="lk-phone" className={FIELD_LABEL}>{tr("Customer phone, if the car came with a different person")}</label>
          <input id="lk-phone" type="tel" inputMode="numeric" value={typed} onChange={(e) => { setTyped(e.target.value); setOwnerSame(false); }} placeholder={tr("Optional")} className={FIELD_INPUT} />
        </div>
      )}
      {ready && res.isLoading && <span role="status" className="text-sm text-ink-2">{tr("Looking…")}</span>}
      {done && customer && (
        <>
          <div role="status" className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#d8f3e1] px-4 py-3.5">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-[650] uppercase tracking-[.06em] text-ok">{tr("Found in your records")}</span>
              <span className="self-start rounded-full border border-ok bg-white px-2.5 py-[3px] text-xs font-[650] text-ok">{tr("Existing customer")}</span>
              <span className="font-heading text-xl font-bold">{vehicle ? [[carName(vehicle), vehicle.year].filter(Boolean).join(" "), vehicle.fuel && vehicle.fuel[0]!.toUpperCase() + vehicle.fuel.slice(1)].filter(Boolean).join(" · ") : customer.name}</span>
              <span className="text-sm text-ink">{[customer.name, customer.phone, customer.visits ? (customer.visits > 1 ? tr("{n} earlier visits", { n: customer.visits }) : tr("1 earlier visit")) : tr("first visit"), customer.lastVisit ? tr("last: {a}", { a: `${shortDate(customer.lastVisit)}${customer.lastKm ? `, ${customer.lastKm.toLocaleString("en-IN")} km` : ""}` }) : ""].filter(Boolean).join(" · ")}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {actions && vehicle && (!(vehicle as { openJob?: unknown }).openJob || separate) && (
                <>
                  <Btn onClick={actions.onStart} className="min-h-[52px] px-6 text-base">{tr("Start new job for this car")}</Btn>
                  {canQuick && <ALink href={actions.quickHref ?? `/app/jobs/quick?q=${encodeURIComponent(key)}`}>{tr("Quick job")}</ALink>}
                </>
              )}
              {!mechanic && <ALink href={`/app/customers/${customer.id}`}>{tr("View history")}</ALink>}
            </div>
          </div>
          {actions && (
            <FoundActions vehicle={vehicle} ctx={ctx} separate={separate} onSeparate={setSeparate} ownerSame={ownerSame} onOwnerSame={() => setOwnerSame(true)}
              typedPhone={phoneKey} onMoved={() => { setOwnerSame(false); setTyped(""); void qc.invalidateQueries({ queryKey: ["lookup"] }); }}
              onAddText={actions.onAddText} onStart={actions.onStart} quickHref={canQuick ? actions.quickHref ?? `/app/jobs/quick?q=${encodeURIComponent(key)}` : undefined} hideStart />
          )}
          {(vehicles.length > 1 || pick === "new" || vehicles.length === 0) && (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-[650]">{vehicles.length > 1 ? tr("{a} has {b} cars on this number. Pick one:", { a: customer.name, b: vehicles.length }) : tr("{a} has no car saved yet.", { a: customer.name })}</span>
              <div role="group" aria-label={tr("Pick a car")} className="flex flex-wrap gap-2.5">
                {vehicles.map((v) => { const on = vehicle?.id === v.id; return (
                  <button key={v.id} type="button" aria-pressed={on} onClick={() => setPick(v.id)} className={`flex min-h-[52px] flex-[1_1_200px] cursor-pointer flex-col rounded-xl border-[1.5px] px-3.5 py-1.5 text-left text-ink ${on ? "border-accent bg-[#fff0e6]" : "border-line-strong bg-white"}`}>
                    <span className="text-[15px] font-[650]">{carName(v)} · {formatPlate(v.plate)}</span>
                    <span className="text-[13px] text-ink-2">{[v.fuel && v.fuel[0]!.toUpperCase() + v.fuel.slice(1), v.lastVisit ? tr("last visit {a}", { a: shortDate(v.lastVisit) }) : ""].filter(Boolean).join(" · ")}</span>
                  </button>
                ); })}
                <button type="button" aria-pressed={pick === "new"} onClick={() => setPick("new")} className="flex min-h-[52px] flex-[1_1_200px] cursor-pointer items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-[#b8b1a3] bg-white px-3.5 py-1.5 text-[15px] font-semibold text-ink">{tr("+ Add a new car")}</button>
              </div>
              <span className="text-[13px] text-muted">{tr("If you typed a plate, that car is already picked. A phone number with one car picks it by itself.")}</span>
            </div>
          )}
        </>
      )}
      {isNew && <div role="status" className="rounded-xl bg-[#fdf0c8] px-4 py-3 text-sm font-semibold text-[#7a4b05]">{tr("New car, not in your records yet. Add the customer and car here. They are saved when you create the job.")}</div>}
    </>
  );
}
