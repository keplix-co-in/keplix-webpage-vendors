"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { callablePhone, showPhone } from "@/lib/phone";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC, apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { useLocked } from "@/hooks/useLocked";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, FIELD_INPUT, FIELD_TEXTAREA, LField, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TitleBlock } from "@/components/work";
import { Back, Card } from "@/components/work/crm";

type Status = "Open" | "In progress" | "Resolved";
type Row = { id: string; no: string; customerId: string; customer: string; phone: string; text: string; workType?: string; status: Status; ownerId: string; owner: string; jobLabel: string; createdAt: string };
const TABS: [Status, string][] = [["Open", tk("Open")], ["In progress", tk("In progress")], ["Resolved", tk("Solved")]];
const GRID = "grid-cols-[70px_minmax(0,1.3fr)_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]";
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const chip = (on: boolean) => `min-h-9 rounded-full border px-3.5 text-sm font-semibold ${on ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`;

/** Complaints: every complaint is tied to a customer, given to someone, followed up and marked solved. Owner and Manager. */
export default function ComplaintsPage() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("appointments.manage");
  const locked = useLocked("grow");
  const q = useQuery({ queryKey: ["crm", "complaints"], queryFn: apiC.complaints, enabled: allowed });
  const [cat, setCat] = useState("All"); const [tab, setTab] = useState<Status>("Open"); const [sel, setSel] = useState(""); const [edits, setEdits] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false); const [term, setTerm] = useState(""); const [f, setF] = useState({ customerId: "", jobId: "", text: "", via: "Phone call", ownerId: "", workType: "Other" });
  const found = useQuery({ queryKey: ["customers", "pick", term], queryFn: () => apiE.customerList({ q: term }), enabled: allowed && term.length >= 2 });
  const refresh = () => qc.invalidateQueries({ queryKey: ["crm"] });
  const add = useMutation({ mutationFn: () => apiC.addComplaint({ ...f, jobId: f.jobId || null, ownerId: f.ownerId || (q.data?.staff?.[0]?.id ?? "") }), onSuccess: () => { setF({ ...f, text: "", jobId: "" }); setTerm(""); void refresh(); } });
  const upd = useMutation({ mutationFn: (b: { status?: Status; ownerId?: string }) => apiC.updateComplaint(sel, b), onSuccess: refresh });
  if (!allowed) return <Page><NoAccess need={tr("Manage complaints")} role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const all = d.rows as Row[]; const staff = d.staff as { id: string; name: string }[]; const types = ["All", ...(d.workTypes as string[])];
  const inCat = all.filter((r) => cat === "All" || (r.workType ?? "Other") === cat); const rows = inCat.filter((r) => r.status === tab);
  const cur = all.find((r) => r.id === sel); const first = cur?.customer.split(" ")[0] ?? "";
  const msg = cur ? edits[cur.id] ?? `Namaste ${first} ji, we are sorry about the trouble with ${cur.text.charAt(0).toLowerCase() + cur.text.slice(1).replace(/\.$/, "")}. ${cur.owner ? `${cur.owner} is looking at it` : "We are looking at it"} and will call you today. ${me?.garage.name ?? ""}` : "";
  const ph = cur?.phone.replace(/\D/g, "").slice(-10) ?? ""; const jobs = (d.jobs as { id: string; label: string; customerId: string }[]).filter((j) => !f.customerId || j.customerId === f.customerId);
  return (
    <Page>
      <Back href="/app/customers">{tr("Customers")}</Back>
      <TitleBlock title={tr("Complaints")} subtitle={tr("Every complaint is tied to a customer and a job. Give it to someone, follow up, mark it solved.")}>{!locked && <Btn kind="secondary" onClick={() => setAdding(!adding)}>{tr("Add a complaint")}</Btn>}</TitleBlock>
      <div className="flex flex-wrap gap-2" aria-label={tr("Complaints by type of work")}>{types.map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={chip(cat === c)}>{tr(c)} <span className="tabular-nums">{c === "All" ? all.length : all.filter((r) => (r.workType ?? "Other") === c).length}</span></button>)}</div>
      {adding && (
        <Card title={tr("Add a complaint")}>
          <LField id="cc" label={tr("Customer")} hint={tr("Start typing a name or number plate.")}><input id="cc" value={term} onChange={(e) => setTerm(e.target.value)} className={FIELD_INPUT} />
            {term.length >= 2 && !f.customerId && <div className="flex flex-col gap-1">{(found.data?.customers ?? []).slice(0, 5).map((c) => <button key={c.id} type="button" onClick={() => { setF({ ...f, customerId: c.id }); setTerm(c.name); }} className="cursor-pointer rounded-lg border border-line bg-white p-2 text-left font-[inherit]">{c.name}</button>)}</div>}
          </LField>
          <LField id="cj" label={tr("Linked job")}><select id="cj" value={f.jobId} onChange={(e) => setF({ ...f, jobId: e.target.value })} className={FIELD_INPUT}><option value="">{tr("No job")}</option>{jobs.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}</select></LField>
          <LField id="ct" label={tr("What did the customer say?")} hint={tr("Write a short note. This box cannot be empty.")}><textarea id="ct" rows={3} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} className={FIELD_TEXTAREA} /></LField>
          <LField id="cw" label={tr("Type of work")}><select id="cw" value={f.workType} onChange={(e) => setF({ ...f, workType: e.target.value })} className={FIELD_INPUT}>{(d.workTypes as string[]).map((v) => <option key={v} value={v}>{tr(v)}</option>)}</select></LField>
          <LField id="co" label={tr("Who will handle it?")}><select id="co" value={f.ownerId || staff[0]?.id} onChange={(e) => setF({ ...f, ownerId: e.target.value })} className={FIELD_INPUT}>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></LField>
          <ErrorNote error={add.error} />
          <div><Btn disabled={add.isPending || !f.customerId || f.text.trim().length < 3} onClick={() => add.mutate()}>{tr("Save complaint")}</Btn></div>
        </Card>
      )}
      <div className="flex flex-wrap items-start gap-5">
        <Card className="flex-[999_1_620px]">
          <div role="tablist" aria-label={tr("Status")} className="flex flex-wrap gap-1 border-b border-line">{TABS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-10 border-b-2 px-3.5 text-sm font-semibold ${tab === k ? "border-accent text-ink" : "border-transparent text-ink-2"}`}>{tr(l)} <span className="text-muted">{inCat.filter((r) => r.status === k).length}</span></button>)}</div>
          <div role="table" aria-label={tr("Complaints")} className="overflow-x-auto"><div className="min-w-[640px]">
            <div role="row" className={`${TABLE_HEAD} ${GRID}`}>{[tr("Opened"), tr("Customer and job"), tr("What happened"), tr("Type"), tr("Assigned to")].map((h) => <span role="columnheader" key={h}>{h}</span>)}</div>
            {rows.map((r) => (
              <button key={r.id} type="button" role="row" onClick={() => setSel(r.id)} className={`${TABLE_ROW} ${GRID} w-full cursor-pointer text-left font-[inherit] ${sel === r.id ? "bg-[#faf0e8]" : "bg-white"}`}>
                <span role="cell">{day(r.createdAt)}</span><span role="cell" className="flex flex-col"><span className="font-semibold">{r.customer}</span><span className="text-[13px] text-muted">{r.jobLabel || tr("No job")}</span></span>
                <span role="cell">{r.text}</span><span role="cell">{tr(r.workType ?? "Other")}</span><span role="cell" className={r.owner ? "" : "font-semibold text-bad"}>{r.owner || tr("Not assigned")}</span>
              </button>
            ))}
            {rows.length === 0 && <div className="px-4 py-8 text-center text-sm text-ink-2">{tr("Nothing here. No complaints match this type and status.")}</div>}
          </div></div>
        </Card>
        <Card className="flex-[1_1_320px]">
          {cur ? <>
            <span className="text-xs font-[650] uppercase tracking-wide text-ink-2">{tr(cur.workType ?? "Other")} {tr("· opened")} {day(cur.createdAt)}</span>
            <h2 className="m-0 text-[17px] font-[650]">{cur.customer}</h2><span className="text-sm text-ink-2">{showPhone(cur.phone)}</span>
            <p className="m-0 text-[15px] leading-relaxed">{cur.text}</p>
            <div className="flex flex-wrap gap-3 text-sm font-semibold">{cur.jobLabel && <span>{cur.jobLabel}</span>}<Link href={`/app/customers/${cur.customerId}`}>{tr("Open customer")}</Link></div>
            <span className="text-xs font-[650] uppercase tracking-wide text-ink-2">{tr("Status")}</span>
            <div className="flex flex-wrap gap-2">{TABS.map(([k, l]) => <button key={k} type="button" aria-pressed={cur.status === k} disabled={upd.isPending || locked} onClick={() => upd.mutate({ status: k })} className={chip(cur.status === k)}>{tr(l)}</button>)}</div>
            <span className="text-xs font-[650] uppercase tracking-wide text-ink-2">{tr("Assign to")}</span>
            <div className="flex flex-wrap gap-2">{staff.map((s) => <button key={s.id} type="button" aria-pressed={cur.ownerId === s.id} disabled={upd.isPending || locked} onClick={() => upd.mutate({ ownerId: s.id })} className={chip(cur.ownerId === s.id)}>{s.name}</button>)}</div>
            <ErrorNote error={upd.error} />
            <h3 className="m-0 text-[15px] font-[650]">{tr("Message preview")}</h3>
            <label htmlFor="cmsg" className="text-sm font-semibold">{tr("Follow-up message")}</label>
            <textarea id="cmsg" rows={5} value={msg} onChange={(e) => setEdits({ ...edits, [cur.id]: e.target.value })} className={FIELD_TEXTAREA} />
            <span className="text-[13px] text-muted">{tr("Change the words if you like. WhatsApp opens with this message ready. You press send there.")}</span>
            {ph.length === 10 && !!callablePhone(cur.phone) && <a href={`https://wa.me/91${ph}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 font-semibold text-white no-underline">{tr("Send on WhatsApp")}</a>}
          </> : <><h2 className="m-0 text-[17px] font-[650]">{tr("Complaint")}</h2><p className="m-0 text-sm text-ink-2">{tr("Pick a complaint from the list to see it, give it to someone and send a follow-up.")}</p></>}
        </Card>
      </div>
    </Page>
  );
}
