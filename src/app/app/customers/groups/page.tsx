"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, FIELD_INPUT, LField, NoAccess, Page, TitleBlock } from "@/components/work";
import { Card, Note, Pill } from "@/components/work/crm";

/** Customer groups: saved lists of customers. Owner makes groups, Manager views. */
export default function GroupsPage() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["crm", "segments"], queryFn: apiC.segments, enabled: allowed });
  const [open, setOpen] = useState(""); const [name, setName] = useState(""); const [rules, setRules] = useState([{ field: "last_visit_days", value: "90" }]); const [count, setCount] = useState<number | null>(null); const [msg, setMsg] = useState("");
  const prev = useMutation({ mutationFn: () => apiC.previewSegment(rules), onSuccess: (r) => setCount(r.count) });
  const save = useMutation({ mutationFn: () => apiC.saveSegment({ name, rules }), onSuccess: (r) => { setMsg(`Group saved: ${name}. ${r.count} customers.`); setName(""); void qc.invalidateQueries({ queryKey: ["crm"] }); } });
  const del = useMutation({ mutationFn: (k: string) => apiC.deleteSegment(k), onSuccess: () => qc.invalidateQueries({ queryKey: ["crm"] }) });
  if (!allowed) return <Page><NoAccess need="View customer groups" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const setRule = (i: number, p: object) => { setCount(null); setRules(rules.map((r, j) => (j === i ? { ...r, ...p } : r))); };
  return (
    <Page>
      <TitleBlock title="Customer groups" subtitle="Saved lists of customers. Open a group to see who is in it." />
      {msg && <Note>{msg}</Note>}<ErrorNote error={save.error ?? prev.error ?? del.error} />
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
          {(d.groups as any[]).map((g) => (  
            <Card key={g.key} title={g.name} aside={<Pill tone="grey">{g.count}</Pill>}>
              <div className="flex flex-col gap-1 text-sm"><span><b>Rule</b> {g.rule}</span><span><b>Good for</b> {g.good}</span></div>
              <div className="flex flex-wrap gap-4 text-sm font-semibold"><button type="button" className="font-semibold text-accent" aria-expanded={open === g.key} onClick={() => setOpen(open === g.key ? "" : g.key)}>{open === g.key ? "Hide list" : "View list"}</button>{d.canEdit && !g.builtin && <button type="button" className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-bad" onClick={() => del.mutate(g.key)}>Delete</button>}</div>
              {open === g.key && <GroupMembers gkey={g.key} />}
            </Card>
          ))}
          <p className="m-0 text-[13px] text-muted">Customers who said STOP to WhatsApp are never messaged, whatever group they are in.</p>
        </div>
        {d.canEdit && (
          <Card title="Make a new group" className="flex-[1_1_340px]">
            <span className="text-sm text-ink-2">Pick simple rules. All of them must be true.</span>
            <LField id="sg-name" label="Group name"><input id="sg-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Diesel owners, not seen in 90 days" className={FIELD_INPUT} /></LField>
            {rules.map((r, i) => <div key={i} className="flex gap-2"><select aria-label={`Rule ${i + 1} field`} value={r.field} onChange={(e) => setRule(i, { field: e.target.value })} className={FIELD_INPUT}>{(d.fields as { key: string; label: string }[]).map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select><input aria-label={`Rule ${i + 1} value`} value={r.value} onChange={(e) => setRule(i, { value: e.target.value })} className={`${FIELD_INPUT} !w-28`} /></div>)}
            <div className="flex gap-2">{rules.length < 5 && <Btn kind="secondary" onClick={() => setRules([...rules, { field: "fuel_is", value: "diesel" }])}>Add rule</Btn>}<Btn kind="secondary" disabled={prev.isPending} onClick={() => prev.mutate()}>Count customers</Btn></div>
            {count !== null && <span className="text-sm font-semibold">{count} customers match.</span>}
            <div><Btn disabled={save.isPending || name.trim().length < 2 || rules.some((r) => !r.value.trim())} onClick={() => save.mutate()}>Save group</Btn></div>
          </Card>
        )}
      </div>
    </Page>
  );
}

function GroupMembers({ gkey }: { gkey: string }) {
  const m = useQuery({ queryKey: ["crm", "segments", gkey, "members"], queryFn: () => apiC.segmentMembers(gkey) });
  if (m.isLoading) return <Loading />;
  if (!m.data) return <ErrorNote error={m.error} />;
  return (
    <ul className="m-0 flex max-h-64 list-none flex-col gap-1.5 overflow-auto p-0 text-sm">
      {m.data.members.map((c) => <li key={c.id} className="flex justify-between gap-3 border-t border-[#f0ece4] pt-1.5"><Link href={`/app/customers/${c.id}`} className="font-semibold">{c.name}</Link><span className="text-muted">{c.phone} · {c.vehicles} car{c.vehicles === 1 ? "" : "s"}</span></li>)}
      {m.data.members.length === 0 && <li className="text-ink-2">Nobody yet.</li>}
    </ul>
  );
}
