"use client";
import { useT } from "@/lib/i18n";
import Link from "next/link";
import { showPhone } from "@/lib/phone";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, FIELD_INPUT, LField, NoAccess, Page, TitleBlock } from "@/components/work";
import { Back, Card, Note } from "@/components/work/crm";
import { serverLine, serverText } from "@/lib/serverText";

type G = { key: string; name: string; rule: string; count: number; builtin: boolean };

/** Customer groups: saved filters. Owner makes and deletes them, Manager and Accountant open them. A group never sends anything. */
export default function GroupsPage() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["crm", "segments"], queryFn: apiC.segments, enabled: allowed });
  const [open, setOpen] = useState(""); const [name, setName] = useState(""); const [f, setF] = useState({ type: "any", ud: "any", visit: "any" }); const [msg, setMsg] = useState("");
  const rules = [f.type !== "any" && { field: "type_is", value: f.type }, f.ud !== "any" && { field: "has_udhaar", value: f.ud }, f.visit !== "any" && { field: "last_visit_days", value: String(Number(f.visit) * 30) }].filter(Boolean) as { field: string; value: string }[];
  const live = useQuery({ queryKey: ["crm", "segments", "preview", rules], queryFn: () => apiC.previewSegment(rules), enabled: allowed && rules.length > 0 && !!q.data?.canEdit });
  const save = useMutation({ mutationFn: () => apiC.saveSegment({ name: name.trim(), rules }), onSuccess: (r) => { setMsg(tr("Group saved: {a}. {b} customers.", { a: name.trim(), b: r.count })); setName(""); setF({ type: "any", ud: "any", visit: "any" }); void qc.invalidateQueries({ queryKey: ["crm"] }); } });
  const del = useMutation({ mutationFn: (k: string) => apiC.deleteSegment(k), onSuccess: () => qc.invalidateQueries({ queryKey: ["crm"] }) });
  if (!allowed) return <Page><NoAccess need={tr("View customer groups")} role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const groups = d.groups as G[]; const pick = (id: string, label: string, v: string, set: (x: string) => void, opts: [string, string][]) => <LField id={id} label={label}><select id={id} value={v} onChange={(e) => set(e.target.value)} className={FIELD_INPUT}>{opts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></LField>;
  return (
    <Page>
      <Back href="/app/customers">{tr("Customers")}</Back>
      <TitleBlock title={tr("Customer groups")} subtitle={tr("A group is a saved filter on your customers, such as Company customers or Has Udhaar. Click a group to see who is in it. A group updates itself as customers change.")} />
      {msg && <Note>{msg}</Note>}<ErrorNote error={save.error ?? del.error} />
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
          <h2 className="m-0 text-[17px] font-[650]">{tr("Your groups")} <span className="text-sm font-normal text-muted">{groups.length}</span></h2>
          <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr))]">
            {groups.map((g) => (
              <button key={g.key} type="button" aria-expanded={open === g.key} onClick={() => setOpen(open === g.key ? "" : g.key)} className="flex cursor-pointer flex-col gap-1.5 rounded-2xl border border-line bg-white p-[18px] text-left font-[inherit]">
                <span className="flex items-baseline justify-between gap-3"><span className="text-[15px] font-semibold">{g.builtin ? serverText(tr, g.name) : g.name}</span><span className="font-heading text-2xl font-bold tabular-nums">{g.count}</span></span>
                <span className="text-sm text-ink-2">{serverLine(tr, g.rule)}</span>
                <span className="text-[13px] text-muted">{g.builtin ? tr("Built in") : tr("Saved by owner")} · {open === g.key ? tr("Hide the list") : tr("Open the list")}</span>
              </button>
            ))}
          </div>
          {groups.filter((g) => g.key === open).map((g) => <Card key={g.key} title={g.builtin ? serverText(tr, g.name) : g.name} aside={d.canEdit && !g.builtin ? <button type="button" className="font-semibold text-bad" onClick={() => del.mutate(g.key)}>{tr("Delete group")}</button> : undefined}><GroupMembers gkey={g.key} /></Card>)}
          <p className="m-0 rounded-xl bg-[#f2efe8] p-3.5 text-sm text-ink-2">{tr("Groups only filter the list. They do not send anything. To message one customer, use the Message preview box on their page or in")} <Link href="/app/reminders" className="font-semibold">{tr("Service reminders")}</Link>.</p>
        </div>
        <Card title={d.canEdit ? tr("Make a new group") : tr("View only")} className="flex-[1_1_320px]">
          {d.canEdit ? <>
            <span className="text-sm text-ink-2">{tr("Pick simple filters. All of them must match.")}</span>
            <LField id="sg-name" label={tr("Group name")}><input id="sg-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("For example: Company customers")} className={FIELD_INPUT} /></LField>
            {pick("sg-type", tr("Type"), f.type, (x) => setF({ ...f, type: x }), [["any", tr("Any")], ["person", tr("Person")], ["company", tr("Company")]])}
            {(d.fields as { key: string }[]).some((x) => x.key === "has_udhaar") && pick("sg-ud", tr("Udhaar"), f.ud, (x) => setF({ ...f, ud: x }), [["any", tr("Any")], ["yes", tr("Owes us money")], ["no", tr("No udhaar")]])}
            {pick("sg-visit", tr("Last visit"), f.visit, (x) => setF({ ...f, visit: x }), [["any", tr("Any time")], ["3", tr("Not in 3 months")], ["6", tr("Not in 6 months")], ["12", tr("Not in 12 months")]])}
            <div className="flex items-center justify-between rounded-xl bg-[#f2efe8] p-3 text-sm"><span>{tr("Customers in this group right now")}</span><b className="tabular-nums">{rules.length ? live.data?.count ?? "…" : "All"}</b></div>
            <div><Btn disabled={save.isPending || name.trim().length < 2 || rules.length === 0} onClick={() => save.mutate()}>{tr("Save group")}</Btn></div>
          </> : <span className="text-sm text-ink-2">{tr("Manager can see groups and open the lists. Only the Owner can make, change or delete a group.")}</span>}
        </Card>
      </div>
      <p className="m-0 text-[13px] text-muted">{tr("Owner makes, changes and deletes groups. Manager and Accountant can open groups and lists. Mechanics never see phone numbers in any list.")}</p>
    </Page>
  );
}

function GroupMembers({ gkey }: { gkey: string }) {
  const tr = useT();
  const m = useQuery({ queryKey: ["crm", "segments", gkey, "members"], queryFn: () => apiC.segmentMembers(gkey) });
  if (m.isLoading) return <Loading />;
  if (!m.data) return <ErrorNote error={m.error} />;
  return (
    <ul className="m-0 flex max-h-64 list-none flex-col gap-1.5 overflow-auto p-0 text-sm">
      {m.data.members.map((c) => <li key={c.id} className="flex justify-between gap-3 border-t border-[#f0ece4] pt-1.5"><Link href={`/app/customers/${c.id}`} className="font-semibold">{c.name}</Link><span className="text-muted">{tr("{a} · {b} car{c}", { a: showPhone(c.phone), b: c.vehicles, c: c.vehicles === 1 ? "" : "s" })}</span></li>)}
      {m.data.members.length === 0 && <li className="text-ink-2">{tr("Nobody yet.")}</li>}
    </ul>
  );
}
