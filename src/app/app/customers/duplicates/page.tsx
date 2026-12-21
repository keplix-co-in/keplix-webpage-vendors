"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, NoAccess, Page, TitleBlock } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { Back, Card, Note } from "@/components/work/crm";

const ROWS: [string, string][] = [["name", tk("Name")], ["phone", tk("Phone")], ["language", tk("Language")], ["area", tk("Area")], ["notes", tk("Notes")]];
const COMPANY: [string, string][] = [["companyName", tk("Company name")], ["gstin", tk("GSTIN")], ["contactName", tk("Contact person")], ["contactPhone", tk("Contact number")]];
const saved = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/** Duplicate customers: compare two records, choose what to keep, merge. Owner only (a merge removes one record). */
export default function DuplicatesPage() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("roles.manage");
  const list = useQuery({ queryKey: ["crm", "dups"], queryFn: apiC.duplicates, enabled: allowed });
  const [sel, setSel] = useState<{ a: string; b: string } | null>(null); const [picks, setPicks] = useState<Record<string, "a" | "b">>({}); const [msg, setMsg] = useState("");
  const cmp = useQuery({ queryKey: ["crm", "cmp", sel?.a, sel?.b], queryFn: () => apiC.compare(sel!.a, sel!.b), enabled: !!sel });
  const done = (m: string) => { setMsg(m); setSel(null); setPicks({}); void qc.invalidateQueries({ queryKey: ["crm"] }); void qc.invalidateQueries({ queryKey: ["customers"] }); };
  const merge = useMutation({ mutationFn: () => apiC.merge({ keepId: sel!.a, mergeId: sel!.b, picks }), onSuccess: () => done("Merged. Jobs, bills and vehicles are now on one customer.") });
  const keep = useMutation({ mutationFn: () => apiC.notSame(sel!.a, sel!.b), onSuccess: () => done("Marked as two different people. We will not suggest them again.") });
  if (!allowed) return <Page><NoAccess need={tr("Merge customers")} role={me?.role.name} person={me?.user.name} /></Page>;
  if (list.isLoading) return <Page><Loading /></Page>;
  const groups = list.data?.groups ?? []; const c = cmp.data;
  return (
    <Page>
      <Back href="/app/customers">{tr("Customers")}</Back>
      <TitleBlock title={tr("Duplicate customers")} subtitle={tr("The same person saved twice? Join them so udhaar, jobs and reminders stay in one place.")} />
      {msg && <Note>{msg}</Note>}<ErrorNote error={list.error ?? merge.error ?? keep.error ?? cmp.error} />
      <div className="flex flex-wrap items-start gap-5">
        <Card title={tr("Possible duplicates")} className="flex-[1_1_300px]">
          <span className="text-sm text-ink-2">{tr("{a} pairs found. We match by phone number or a similar name. Same phone is almost always the same person.", { a: groups.length })}</span>
          {groups.map((g) => <button key={g.a + g.b} type="button" aria-pressed={sel?.a === g.a && sel?.b === g.b} onClick={() => { setSel({ a: g.a, b: g.b }); setPicks({}); setMsg(""); }} className="flex cursor-pointer flex-col items-start rounded-xl border border-line bg-white p-3 text-left font-[inherit]"><span className="font-semibold">{g.title}</span><span className="text-[13px] text-muted">{g.why}</span></button>)}
          {groups.length === 0 && <span className="text-sm">{tr("No duplicates found. Nice.")}</span>}
          <span className="text-sm text-ink-2">{tr("Adding many at once?")} <Link href="/app/customers/import" className="font-semibold">{tr("Import customers")}</Link>.</span>
        </Card>
        <Card title={tr("Compare and choose")} aside={<span className="text-[13px] text-muted">{tr("Pick the one you trust for each detail. Record A is kept and Record B is merged into it.")}</span>} className="flex-[999_1_560px]">
          {!c && <span className="text-sm text-ink-2">{tr("Pick a pair on the left.")}</span>}
          {c && (<>
            <div role="table" aria-label={tr("Compare two records")} className="flex flex-col text-sm">
              <div role="row" className="grid grid-cols-[110px_1fr_1fr] gap-3 py-2 text-xs font-[650] uppercase tracking-wide text-ink-2"><span>{tr("Field")}</span><span>{tr("Record A. Saved {a}", { a: saved(c.a.savedAt) })}</span><span>{tr("Record B. Saved {a}", { a: saved(c.b.savedAt) })}</span></div>
              {[...ROWS, ...(c.a.companyName || c.b.companyName ? COMPANY : [])].map(([k, l]) => <div role="row" key={k} className="grid grid-cols-[110px_1fr_1fr] gap-3 border-t border-[#f0ece4] py-2"><span className="text-muted">{tr(l)}</span>{(["a", "b"] as const).map((s) => <label key={s} className="flex items-center gap-2"><input type="radio" name={`m-${k}`} checked={(picks[k] ?? "a") === s} onChange={() => setPicks({ ...picks, [k]: s })} /><span>{c[s][k] || "(empty)"}</span></label>)}</div>)}
              <div className="grid grid-cols-[110px_1fr_1fr] gap-3 border-t border-[#f0ece4] py-2"><span className="text-muted">{tr("Vehicles")}</span>{(["a", "b"] as const).map((s) => <span key={s}>{c[s].vehicles.map((v: { plate: string; car: string }) => `${v.plate} ${v.car}`).join(", ") || tr("None")}</span>)}</div>
              <div className="grid grid-cols-[110px_1fr_1fr] gap-3 border-t border-[#f0ece4] py-2"><span className="text-muted">{tr("Jobs and bills")}</span>{(["a", "b"] as const).map((s) => <span key={s}>{c[s].jobs} {tr("jobs")}{c[s].billedPaise !== undefined && tr(" · {a} billed", { a: formatPaise(c[s].billedPaise) })}</span>)}</div>
              {c.a.owedPaise !== undefined && <div className="grid grid-cols-[110px_1fr_1fr] gap-3 border-t border-[#f0ece4] py-2"><span className="text-muted">{tr("Udhaar")}</span>{(["a", "b"] as const).map((s) => <span key={s}>{formatPaise(c[s].owedPaise)}</span>)}</div>}
            </div>
            <p className="m-0 text-sm text-ink-2">{tr("After merging there is one customer with all vehicles, jobs, bills, payments and udhaar of both. You only choose the details above. This cannot be undone.")}</p>
            <div className="flex flex-wrap gap-3"><Btn disabled={merge.isPending} onClick={() => merge.mutate()}>{tr("Merge into one customer")}</Btn><Btn kind="secondary" disabled={keep.isPending} onClick={() => keep.mutate()}>{tr("These are two different people")}</Btn><Link href={`/app/customers/${c.a.id}`} className="inline-flex min-h-11 items-center px-3 font-semibold">{tr("Open Record A")}</Link></div>
          </>)}
        </Card>
      </div>
      <p className="m-0 text-[13px] text-muted">{tr("Only the Owner can merge customers. It changes money records, so every merge is written to the Audit log.")}</p>
    </Page>
  );
}
