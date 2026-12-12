"use client";
import { use } from "react";
import { Field, Input, Select } from "@/components/ui";
import { Row, SEC, H2, SUB, SettingsPage, useSection } from "@/components/settingsKit";
import type { Branch, BranchesV } from "../page";

/** Branch detail: name, phone, address, manager, GST and number series, stock location, close. Owner only. */
export default function BranchDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const s = useSection<BranchesV>("branches"); const { v, set, canEdit } = s;
  const b = v.list.find((x) => x.id === id);
  const up = (patch: Partial<Branch>) => set("list", v.list.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  return (
    <SettingsPage s={s} title={b?.name ?? "Branch"} subtitle="Own bill numbers, stock and manager." need="View branches" foot="Only the owner can edit a branch. Changes go to the audit log.">
      {!b ? <span className="text-sm">This branch was not found.</span> : (<>
        <section className={SEC}><h2 className={H2}>Branch details</h2><p className={SUB}>Printed on bills made at this branch.</p>
          <div className="grid gap-3.5 md:grid-cols-2"><Field label="Branch name"><Input value={b.name} disabled={!canEdit} onChange={(e) => up({ name: e.target.value })} /></Field><Field label="Branch phone" hint="Customers call this number."><Input inputMode="tel" value={b.phone} disabled={!canEdit} onChange={(e) => up({ phone: e.target.value })} /></Field></div>
          <Field label="Address"><Input value={b.address} disabled={!canEdit} onChange={(e) => up({ address: e.target.value })} /></Field>
          <Field label="Branch manager" hint="The manager sees only this branch. Owner sees both."><Input value={b.manager} disabled={!canEdit} onChange={(e) => up({ manager: e.target.value })} /></Field></section>
        <section className={SEC}><h2 className={H2}>GST and invoice series</h2><p className={SUB}>Each branch has its own series so numbers do not clash.</p>
          <div className="grid gap-3.5 md:grid-cols-3"><Field label="GSTIN" hint="Same GSTIN is allowed only if both are the same registration."><Input value={b.gstin} disabled={!canEdit} onChange={(e) => up({ gstin: e.target.value.toUpperCase().slice(0, 15) })} /></Field><Field label="Invoice prefix"><Input value={b.prefix} disabled={!canEdit} onChange={(e) => up({ prefix: e.target.value })} /></Field><Field label="Job number prefix" hint="Example: SR-0231."><Input value={b.jobPrefix} disabled={!canEdit} onChange={(e) => up({ jobPrefix: e.target.value })} /></Field></div></section>
        <section className={SEC}><h2 className={H2}>Stock location</h2><p className={SUB}>Where parts for this branch are counted.</p>
          <div className="grid gap-3.5 md:grid-cols-2"><Field label="Stock location name"><Input value={b.stockLocation} disabled={!canEdit} onChange={(e) => up({ stockLocation: e.target.value })} /></Field><Field label="Low stock alerts go to"><Select value={b.lowStockTo} disabled={!canEdit} onChange={(e) => up({ lowStockTo: e.target.value })}><option value="manager">Branch manager</option><option value="owner">Owner</option><option value="both">Both</option></Select></Field></div>
          <Row title="Allow moving parts between branches" note="Every move is logged." on={b.allowMove} disabled={!canEdit} onChange={(x) => up({ allowMove: x })} /></section>
        {!b.main && <section className={SEC}><h2 className={H2}>Close this branch</h2><p className={SUB}>Hides the branch from the switcher. Bills, jobs and money stay. You can turn it back on.</p><Row title={b.active ? "Branch is open" : "Branch is closed"} on={b.active} disabled={!canEdit} onChange={(x) => up({ active: x })} /></section>}
      </>)}
    </SettingsPage>
  );
}
