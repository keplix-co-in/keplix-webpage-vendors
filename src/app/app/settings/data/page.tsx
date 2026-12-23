"use client";
import { useT, tk } from "@/lib/i18n";
import { serverText } from "@/lib/serverText";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { team2 } from "@/lib/team2";
import { useMe } from "@/hooks/useMe";
import { Button, ErrorNote, Field, Input, NoAccess } from "@/components/ui";
import { Crumb, PageHeader } from "@/components/ui";
import { FOOT, H2, SEC, SUB } from "@/components/settingsKit";

const BASIS: [string, string][] = [["ownCustomers", tk("Own customers (service and billing)")], ["customerAgreed", tk("Customer agreed")], ["legalDuty", tk("Legal duty")], ["noBasisRecorded", tk("Not recorded")]];

/** DPDP Act 2023: a customer's data copy, erasure, the reason you hold their details, and how long each record is kept. */
function PrivacySection() {
  const tr = useT();
  const qc = useQueryClient();
  const info = useQuery({ queryKey: ["privacy"], queryFn: team2.privacy });
  const [q, setQ] = useState(""); const [done, setDone] = useState("");
  const found = useQuery({ queryKey: ["privacy-find", q], queryFn: () => api.customers(q), enabled: q.trim().length >= 2 });
  const [sure, setSure] = useState<string | null>(null);
  const copy = useMutation({ mutationFn: (id: string) => team2.exportCustomer(id), onSuccess: (r) => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: "application/json" })); const a = document.createElement("a"); a.href = url; a.download = `customer-data-${r.exportedOn}.json`; a.click(); URL.revokeObjectURL(url); setDone(tr("Data copy downloaded. This was saved in the audit log."));
  } });
  const erase = useMutation({ mutationFn: (id: string) => team2.eraseCustomer(id), onSuccess: (r) => { setSure(null); setDone(`${tr("Details erased.")} ${tr(r.kept)}`); void qc.invalidateQueries({ queryKey: ["privacy-find"] }); void qc.invalidateQueries({ queryKey: ["privacy"] }); } });
  const c = info.data?.customers;
  return (
    <section className={SEC}><h2 className={H2}>{tr("Customer privacy")}</h2>
      <p className={SUB}>{tr("Customers can ask for a copy of what you hold, or ask you to erase it. Both are done here and saved in the audit log.")}</p>
      {c && <div className="flex flex-col gap-1 text-sm"><b>{tr("Why you hold the details of {a} customers", { a: c.total })}</b>{BASIS.map(([k, l]) => <span key={k} className="text-ink-2">{tr(l)}: {c[k as keyof typeof c]}</span>)}{c.noBasisRecorded > 0 && <span className={FOOT}>{tr("Customers added by hand have no reason recorded. Importing a list asks for the reason.")}</span>}</div>}
      <Field label={tr("Find a customer")} hint={tr("Type a name or phone number.")}><Input value={q} onChange={(e) => { setQ(e.target.value); setDone(""); }} /></Field>
      {(found.data ?? []).slice(0, 6).map((x) => (
        <div key={x.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3 text-sm"><span><b>{x.name}</b> <span className="text-ink-2">{x.phone ?? ""}</span></span>
          <span className="flex gap-2"><Button variant="ghost" size="sm" disabled={copy.isPending} onClick={() => copy.mutate(x.id)}>{tr("Download their data")}</Button>
            {sure === x.id ? <><Button variant="danger" size="sm" disabled={erase.isPending} onClick={() => erase.mutate(x.id)}>{tr("Yes, erase")}</Button><Button variant="ghost" size="sm" onClick={() => setSure(null)}>{tr("No")}</Button></> : <Button variant="danger" size="sm" onClick={() => setSure(x.id)}>{tr("Erase details")}</Button>}</span></div>))}
      {sure && <span className={FOOT}>{tr("Erasing removes the name, phone, address and notes. Bills and jobs stay for tax, without the name. This cannot be undone.")}</span>}
      {done && <p role="status" className="rounded-xl bg-[#d8f3e1] p-3 text-sm font-semibold text-[#135c32]">{done}</p>}
      {(copy.error || erase.error) && <ErrorNote error={copy.error ?? erase.error} />}
      <h3 className="text-[15px] font-semibold">{tr("How long we keep things")}</h3>
      {(info.data?.retention ?? []).map((r) => <div key={r.what} className="flex flex-col border-t border-line-soft pt-2 text-sm first:border-0"><span><b>{serverText(tr, r.what)}</b>: {serverText(tr, r.keep)}</span><span className="text-[13px] text-ink-2">{serverText(tr, r.why)}</span></div>)}
    </section>
  );
}

/** Data: import, export, backup note, and the delete-garage request. Owner only. */
export default function DataSettings() {
  const tr = useT();
  const me = useMe(); const qc = useQueryClient(); const [typed, setTyped] = useState("");
  const priv = useQuery({ queryKey: ["privacy"], queryFn: team2.privacy, enabled: me.data?.role.key === "owner" });
  const ask = useMutation({ mutationFn: () => team2.requestGarageDelete(typed), onSuccess: (r) => qc.setQueryData(["privacy"], r) });
  const undo = useMutation({ mutationFn: () => team2.cancelGarageDelete(), onSuccess: (r) => qc.setQueryData(["privacy"], r) });
  const asked = priv.data?.deleteRequest;
  if (me.data && me.data.role.key !== "owner") return <NoAccess need={tr("View data settings")} person={me.data.user.name} role={me.data.role.name} />;
  const name = me.data?.garage.name ?? "";
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/settings" label={tr("Settings")} />
      <PageHeader title={tr("Data")} subtitle={tr("Bring your old records in, take everything out, and see that your backup ran.")} />
      <section className={SEC}><h2 className={H2}>{tr("Import your data")}</h2><p className={SUB}>{tr("Move customers, vehicles and dues from a notebook, Excel sheet or another app. Nothing is saved until you confirm the preview.")}</p>
        <div className="flex flex-wrap gap-4 text-sm"><Link href="/app/customers/import" className="font-semibold underline">{tr("Customers + vehicles (name, phone, plate, make, model)")}</Link></div></section>
      <section className={SEC}><h2 className={H2}>{tr("Export everything")}</h2><p className={SUB}>{tr("Your data is yours. Download all of it any time, no fee, no waiting for support.")}</p>
        <div className="flex flex-wrap gap-4 text-sm"><Link href="/app/customers" className="font-semibold underline">{tr("Customers + vehicles")}</Link><Link href="/app/jobs" className="font-semibold underline">{tr("Jobs + estimates")}</Link><Link href="/app/bills" className="font-semibold underline">{tr("Bills + payments")}</Link><Link href="/app/udhaar" className="font-semibold underline">{tr("Dues + expenses")}</Link></div>
        <span className={FOOT}>{tr("Every list has its own Download button. For your CA, use the GST export under")} <Link href="/app/reports" className="font-semibold underline">{tr("Reports")}</Link>.</span></section>
      <section className={SEC}><h2 className={H2}>{tr("Backup")}</h2><p className={SUB}>{tr("Your garage data is kept in a managed database that is backed up by the host every day.")}</p><span className="text-sm text-ink-2">{tr("A backup history list is not shown here yet. Ask for a restore through Help if you ever need one.")}</span></section>
      <PrivacySection />
      <section className="flex flex-col gap-3.5 rounded-2xl border border-bad bg-card p-[22px]"><h2 className={`${H2} text-bad-ink`}>{tr("Danger zone: delete garage")}</h2>
        <p className="text-sm text-ink-2">{tr("This deletes {a} with every customer, vehicle, job, bill and dues entry. Staff lose access. You have 30 days to change your mind; after that it cannot be recovered. Download your data first.", { a: name })}</p>
        {asked ? <><p role="status" className="rounded-xl bg-[#fde9d9] p-3 text-sm font-semibold">{tr("Deletion asked on")} {new Date(asked.requestedAt).toLocaleDateString("en-IN")}{tr(". Your garage is removed on")} {asked.finalOn} {tr("unless you cancel.")}</p><Button variant="ghost" disabled={undo.isPending} onClick={() => undo.mutate()}>{tr("Cancel deletion")}</Button></> : <>
        <Field label={tr("Type the garage name to confirm")} error={typed && typed !== name ? tr("Does not match. Type exactly: {a}", { a: name }) : null}><Input value={typed} onChange={(e) => setTyped(e.target.value)} /></Field>
        <Button variant="danger" disabled={typed !== name || !name || ask.isPending} onClick={() => ask.mutate()}>{tr("Delete garage")}</Button>{ask.error && <ErrorNote error={ask.error} />}</>}
      </section>
      <p className={FOOT}>{tr("Only the owner can see this page.")}</p>
    </div>
  );
}
