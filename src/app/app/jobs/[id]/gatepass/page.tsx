"use client";
import { useT, english } from "@/lib/i18n";
import { use, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useCan, useMe } from "@/hooks/useMe";
import { Btn, NoAccess, Page, carName, jobNo } from "@/components/work";
import { LoadGate } from "@/components/steps";
import { steps, type J } from "@/lib/steps";
import { formatPlate } from "@/lib/plate";
import type { Garage } from "@/lib/api";
import { GarageHead } from "@/components/print/GarageHead";

/** The slip the guard checks at the gate. No phone number or prices on it: the guard only needs to know which car may leave. */
export default function GatePassPage({ params }: { params: Promise<{ id: string }> }) {
  const tr = useT();
  const { id } = use(params); const can = useCan(); const me = useMe().data;
  const allowed = can(["jobs.view_all", "bills.view"]);
  const q = useQuery({ queryKey: ["handover", id], queryFn: () => steps.handover(id), enabled: allowed });
  if (!allowed) return <Page><NoAccess need={tr("Hand over cars")} /></Page>;
  return (
    <Page>
      <style>{tr("@page{size:A5;margin:10mm}@media print{aside,header,nav,.no-print{display:none!important}main{padding:0!important}body{background:#fff!important}}")}</style>
      <LoadGate q={q}>{(d) => <Slip id={id} d={d} garage={me?.garage} />}</LoadGate>
    </Page>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-4 border-b border-line py-2 text-[15px]"><span className="text-ink-2">{k}</span><b className="text-right">{v}</b></div>;

function Slip({ id, d, garage }: { id: string; d: J; garage?: Garage }) {
  const tr = useT();
  const h = d.handover; const b = d.bill;
  // a cancelled bill or a reversed payment takes the pass back
  const valid = !!h.gatePassNo && !!b && b.status === "issued" && (d.closed || !!d.money?.matches);
  const [now] = useState(() => Date.now());
  return (
    <>
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href={`/app/jobs/${id}/handover`} className="text-sm font-semibold">{tr("Back to handover")}</Link>
        {valid && <Btn onClick={() => window.print()}>{tr("Print")}</Btn>}
      </div>
      {!valid ? <p role="alert" className="rounded-xl bg-[#fdf0c8] p-4 text-[15px] font-semibold text-[#7a4b05]">{tr("No gate pass yet. Make the bill, take the payment or mark it pay later, then press Create gate pass on the handover page.")}</p> : (
        <article className="mx-auto flex w-full max-w-[520px] flex-col gap-3 rounded-2xl border-2 border-ink bg-white p-6">
          <div className="flex items-start justify-between gap-3"><div className="flex flex-col gap-2"><GarageHead g={garage} /><h2 className="m-0 font-heading text-xl font-bold">{english("Gate pass")}</h2></div><b className="font-mono text-2xl">{h.gatePassNo}</b></div>
          <div className="rounded-xl border-2 border-ink p-3 text-center font-mono text-3xl font-bold">{formatPlate(d.job.vehicle?.plate)}</div>
          <div>
            <Row k="Car" v={carName(d.job.vehicle)} />
            <Row k={english("Customer")} v={d.job.customer?.name ?? "—"} />
            <Row k="Job" v={jobNo(d.job.number)} />
            <Row k={english("Bill")} v={`#${b.number}`} />
            <Row k={english("Payment")} v={d.money?.udhaarPaise > 0 ? english("Cleared, part pay later") : english("Cleared")} />
            <Row k={english("Delivered by")} v={h.deliveredBy || "—"} />
            <Row k={english("Date")} v={new Date(h.closedAt ?? now).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })} />
          </div>
          <div className="mt-10 flex justify-between gap-6 text-[13px] text-ink-2"><span className="flex-1 border-t border-ink pt-1">{english("Customer signature")}</span><span className="flex-1 border-t border-ink pt-1">{english("Guard signature")}</span></div>
        </article>
      )}
    </>
  );
}
