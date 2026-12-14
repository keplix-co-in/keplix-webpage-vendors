"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, FIELD_INPUT, FIELD_TEXTAREA, LField, NoAccess, Page, TABLE_HEAD, TABLE_ROW, Tile, TILE_GRID, TitleBlock } from "@/components/work";
import { Back, Card, Pill } from "@/components/work/crm";

const GRID = "grid-cols-[80px_minmax(0,1fr)_minmax(0,1.6fr)_80px_110px_90px_100px_90px]";
type Flt = "All" | "Open" | "Resolved";

/** Complaints: write each one down, link it to a job, give it an owner, close it with what you did. */
export default function ComplaintsPage() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["crm", "complaints"], queryFn: apiC.complaints, enabled: allowed });
  const [wt, setWt] = useState(""); const [flt, setFlt] = useState<Flt>("All"); const [term, setTerm] = useState(""); const [f, setF] = useState({ customerId: "", jobId: "", text: "", via: "Phone call", ownerId: "", workType: "Other" }); const [res, setRes] = useState<Record<string, string>>({});
  const found = useQuery({ queryKey: ["customers", "pick", term], queryFn: () => apiE.customerList({ q: term }), enabled: allowed && term.length >= 2 });
  const refresh = () => qc.invalidateQueries({ queryKey: ["crm"] });
  const add = useMutation({ mutationFn: () => apiC.addComplaint({ ...f, jobId: f.jobId || null, ownerId: f.ownerId || (q.data?.staff?.[0]?.id ?? "") }), onSuccess: () => { setF({ ...f, text: "", jobId: "" }); setTerm(""); void refresh(); } });
  const close = useMutation({ mutationFn: (id: string) => apiC.resolveComplaint(id, res[id] ?? ""), onSuccess: refresh });
  if (!allowed) return <Page><NoAccess need="See customer complaints" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const rows = (d.rows as any[]).filter((r) => (flt === "All" || r.status === flt) && (!wt || (r.workType ?? "Other") === wt)).sort((a, b) => String(a.workType ?? "Other").localeCompare(String(b.workType ?? "Other")));  
  const t = d.tiles; const jobs = (d.jobs as { id: string; label: string; customerId: string }[]).filter((j) => !f.customerId || j.customerId === f.customerId);
  const lastDone = (d.rows as any[]).find((r) => r.status === "Resolved");  
  return (
    <Page>
      <Back href="/app/customers">Customers</Back>
      <TitleBlock title="Complaints" subtitle="Write down every complaint, link it to the job, give it an owner, and close it with what you did." />
      {(d.byWork as { workType: string; open: number; total: number }[] | undefined)?.length ? <div className="flex flex-wrap gap-2" aria-label="Complaints by type of work">{(d.byWork as { workType: string; open: number; total: number }[]).map((g) => <button key={g.workType} type="button" aria-pressed={wt === g.workType} onClick={() => setWt(wt === g.workType ? "" : g.workType)} className={`min-h-9 rounded-full border px-3.5 text-sm font-semibold ${wt === g.workType ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{g.workType} <span className="tabular-nums">{g.open}/{g.total}</span></button>)}</div> : null}
      <div className={TILE_GRID}><Tile label="Open now" value={t.open} note={t.open ? "Needs an answer today" : "Nothing waiting"} color={t.open ? "#b42318" : "#17140f"} /><Tile label="Resolved this month" value={t.resolvedMonth} note="Closed with a note" color="#135c32" /><Tile label="Average time to resolve" value={t.avgDays === null ? "-" : `${t.avgDays} days`} note="Aim for under 2 days" /><Tile label="Oldest open" value={t.oldestDays === null ? "-" : `${t.oldestDays} days`} note="Still waiting" /></div>
      <div className="flex flex-wrap items-start gap-5">
        <Card title="All complaints" aside={<div role="group" aria-label="Filter" className="flex gap-1 rounded-xl bg-[#efece5] p-1">{(["All", "Open", "Resolved"] as Flt[]).map((x) => <button key={x} type="button" aria-pressed={flt === x} onClick={() => setFlt(x)} className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${flt === x ? "bg-white" : "text-ink-2"}`}>{x}</button>)}</div>} className="flex-[999_1_640px]">
          {rows.length === 0 ? <div className="py-6 text-center"><div className="font-semibold">No complaints. Nice.</div><div className="text-sm text-ink-2">When a customer is not happy, note it here so it does not get forgotten.</div></div> : (
            <div role="table" aria-label="Complaints" className="overflow-x-auto"><div className="min-w-[860px]">
              <div role="row" className={`${TABLE_HEAD} ${GRID}`}>{["No.", "Customer", "Complaint · type of work", "Job", "Came via", "Owner", "Status", "Days open"].map((h) => <span role="columnheader" key={h}>{h}</span>)}</div>
              {rows.map((c) => (
                <div key={c.id} className="border-t border-[#f0ece4]">
                  <div role="row" className={`${TABLE_ROW} !border-0 ${GRID}`}><span role="cell" className="font-mono text-[13px]">{c.no}</span><span role="cell" className="flex flex-col"><Link href={`/app/customers/${c.customerId}`} className="font-semibold text-ink no-underline">{c.customer}</Link><span className="text-[13px] text-muted">{c.phone}</span></span><span role="cell">{c.text}<span className="text-[13px] text-muted"> · {c.workType ?? "Other"}</span></span><span role="cell">{c.jobId ? <Link href={`/app/jobs/${c.jobId}`}>{c.jobLabel}</Link> : "-"}</span><span role="cell">{c.via}</span><span role="cell">{c.owner}</span><span role="cell"><Pill tone={c.status === "Open" ? "amber" : "green"}>{c.status}</Pill></span><span role="cell">{c.status === "Open" ? `${c.days} days` : `Took ${c.days}`}</span></div>
                  {c.status === "Open" && <div className="flex flex-wrap items-center gap-2 px-4 pb-3"><input aria-label={`How ${c.no} was fixed`} value={res[c.id] ?? ""} onChange={(e) => setRes({ ...res, [c.id]: e.target.value })} placeholder="What did you do to fix it?" className={`${FIELD_INPUT} !max-w-md`} /><Btn kind="secondary" disabled={close.isPending || (res[c.id] ?? "").trim().length < 3} onClick={() => close.mutate(c.id)}>Close complaint</Btn></div>}
                </div>
              ))}
            </div></div>
          )}
          {lastDone && <div className="rounded-xl bg-[#f2efe8] p-3 text-sm"><b>How the latest closed one was fixed</b><br />{lastDone.no}, {lastDone.customer}: {lastDone.resolution}</div>}
          <ErrorNote error={close.error} />
        </Card>
        <Card title="Add a complaint" className="flex-[1_1_320px]">
          <LField id="cc" label="Customer" hint="Start typing a name or number plate."><input id="cc" value={term} onChange={(e) => setTerm(e.target.value)} className={FIELD_INPUT} />
            {term.length >= 2 && !f.customerId && <div className="flex flex-col gap-1">{(found.data?.customers ?? []).slice(0, 5).map((c) => <button key={c.id} type="button" onClick={() => { setF({ ...f, customerId: c.id }); setTerm(c.name); }} className="cursor-pointer rounded-lg border border-line bg-white px-3 py-2 text-left text-sm">{c.name}</button>)}</div>}
          </LField>
          <LField id="cj" label="Linked job"><select id="cj" value={f.jobId} onChange={(e) => setF({ ...f, jobId: e.target.value })} className={FIELD_INPUT}><option value="">No job</option>{jobs.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}</select></LField>
          <LField id="ct" label="What did the customer say?" hint="Write a short note. This box cannot be empty."><textarea id="ct" rows={3} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} className={FIELD_TEXTAREA} /></LField>
          <LField id="cw" label="Type of work"><select id="cw" value={f.workType} onChange={(e) => setF({ ...f, workType: e.target.value })} className={FIELD_INPUT}>{((d.workTypes as string[]) ?? ["Other"]).map((v) => <option key={v}>{v}</option>)}</select></LField>
          <LField id="cv" label="Came via"><select id="cv" value={f.via} onChange={(e) => setF({ ...f, via: e.target.value })} className={FIELD_INPUT}>{["Phone call", "WhatsApp", "In person", "Google review"].map((v) => <option key={v}>{v}</option>)}</select></LField>
          <LField id="co" label="Who will handle it?"><select id="co" value={f.ownerId || d.staff[0]?.id} onChange={(e) => setF({ ...f, ownerId: e.target.value })} className={FIELD_INPUT}>{(d.staff as { id: string; name: string }[]).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></LField>
          <ErrorNote error={add.error} />
          <div><Btn disabled={add.isPending || !f.customerId || f.text.trim().length < 3} onClick={() => add.mutate()}>Save complaint</Btn></div>
        </Card>
      </div>
    </Page>
  );
}
