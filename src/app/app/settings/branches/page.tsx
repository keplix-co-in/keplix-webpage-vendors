"use client";
import Link from "next/link";
import { Button } from "@/components/ui";
import { FOOT, H2, SEC, SettingsPage, useSection } from "@/components/settingsKit";

export interface Branch { id: string; name: string; phone: string; address: string; manager: string; gstin: string; prefix: string; nextBill: number; jobPrefix: string; stockLocation: string; lowStockTo: string; allowMove: boolean; active: boolean; main: boolean }
export interface BranchesV { list: Branch[] }

/** Branches: every workshop in one list. Add a branch here, edit it on its own page. Owner only. */
export default function Branches() {
  const s = useSection<BranchesV>("branches"); const { v, set, canEdit } = s;
  const add = () => set("list", [...v.list, { id: `b${Date.now().toString(36)}`, name: `Branch ${v.list.length + 1}`, phone: "", address: "", manager: "", gstin: "", prefix: "", nextBill: 1, jobPrefix: "J-", stockLocation: "Shelf", lowStockTo: "owner", allowMove: true, active: true, main: false }]);
  return (
    <SettingsPage s={s} title="Branches" subtitle="See every workshop in one place, or look at one branch at a time." need="View branches" foot="Only the Owner can switch between branches and change branch settings. Save after adding a branch, then open it to fill in the details.">
      <section className={SEC}><h2 className={H2}>{v.list.length} {v.list.length === 1 ? "branch" : "branches"}</h2>
        {v.list.map((b) => <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3 first:border-0 first:pt-0"><div className="flex flex-col"><span className="font-semibold">{b.name}{b.main ? " (main)" : ""}{!b.active && " · closed"}</span><span className="text-[13px] text-ink-2">{b.address || "No address yet"}</span></div><Link href={`/app/settings/branches/${b.id}`} className="text-sm font-semibold underline">Open</Link></div>)}
        {canEdit && <Button variant="ghost" className="w-fit" onClick={add}>Add a branch</Button>}</section>
      <p className={FOOT}>Each branch keeps its own bill series so invoice numbers do not clash. Two branches can share one GSTIN only if your CA has registered both as one place of business. Moving stock between branches and per-branch job lists are not available yet.</p>
    </SettingsPage>
  );
}
