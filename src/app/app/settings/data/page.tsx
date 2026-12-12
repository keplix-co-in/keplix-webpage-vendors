"use client";
import Link from "next/link";
import { useState } from "react";
import { useMe } from "@/hooks/useMe";
import { Button, Field, Input, NoAccess } from "@/components/ui";
import { Crumb, PageHeader } from "@/components/ui";
import { FOOT, H2, SEC, SUB } from "@/components/settingsKit";

/** Data: import, export, backup note, and the delete-garage request. Owner only. */
export default function DataSettings() {
  const me = useMe(); const [typed, setTyped] = useState(""); const [asked, setAsked] = useState(false);
  if (me.data && me.data.role.key !== "owner") return <NoAccess need="View data settings" person={me.data.user.name} role={me.data.role.name} />;
  const name = me.data?.garage.name ?? "";
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/settings" label="Settings" />
      <PageHeader title="Data" subtitle="Bring your old records in, take everything out, and see that your backup ran." />
      <section className={SEC}><h2 className={H2}>Import your data</h2><p className={SUB}>Move customers, vehicles and udhaar from a notebook, Excel sheet or another app. Nothing is saved until you confirm the preview.</p>
        <div className="flex flex-wrap gap-4 text-sm"><Link href="/app/customers/import" className="font-semibold underline">Customers + vehicles (name, phone, plate, make, model)</Link></div></section>
      <section className={SEC}><h2 className={H2}>Export everything</h2><p className={SUB}>Your data is yours. Download all of it any time, no fee, no waiting for support.</p>
        <div className="flex flex-wrap gap-4 text-sm"><Link href="/app/customers" className="font-semibold underline">Customers + vehicles</Link><Link href="/app/jobs" className="font-semibold underline">Jobs + estimates</Link><Link href="/app/bills" className="font-semibold underline">Bills + payments</Link><Link href="/app/udhaar" className="font-semibold underline">Udhaar + expenses</Link></div>
        <span className={FOOT}>Every list has its own Download button. For your CA, use the GST export under <Link href="/app/reports" className="font-semibold underline">Reports</Link>.</span></section>
      <section className={SEC}><h2 className={H2}>Backup</h2><p className={SUB}>Your garage data is kept in a managed database that is backed up by the host every day.</p><span className="text-sm text-ink-2">A backup history list is not shown here yet. Ask for a restore through Help if you ever need one.</span></section>
      <section className="flex flex-col gap-3.5 rounded-2xl border border-bad bg-card p-[22px]"><h2 className={`${H2} text-bad-ink`}>Danger zone: delete garage</h2>
        <p className="text-sm text-ink-2">This asks us to delete {name} with every customer, vehicle, job, bill and udhaar entry. Staff lose access. You have 30 days to change your mind. Download your data first.</p>
        <Field label="Type the garage name to confirm" error={typed && typed !== name ? `Does not match. Type exactly: ${name}` : null}><Input value={typed} onChange={(e) => setTyped(e.target.value)} /></Field>
        {asked ? <p role="status" className="rounded-xl bg-[#d8f3e1] p-3 text-sm font-semibold text-[#135c32]">Request noted. Contact support from Help to finish it; nothing has been deleted.</p> : <Button variant="danger" disabled={typed !== name || !name} onClick={() => setAsked(true)}>Request garage deletion</Button>}</section>
      <p className={FOOT}>Only the owner can see this page.</p>
    </div>
  );
}
