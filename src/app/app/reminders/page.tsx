"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC, type WaSend } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, Tile, TILE_GRID, TitleBlock } from "@/components/work";
import { Card, Note, Pill, SendList } from "@/components/work/crm";

type Filter = "All" | "Overdue" | "Due this week";
const GRID = "grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1.6fr)_130px_130px]";

/** Service reminders: cars due for service, click-to-send WhatsApp (own phone), results of the last 30 days. */
export default function RemindersPage() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["crm", "reminders"], queryFn: apiC.reminders, enabled: allowed });
  const [f, setF] = useState<Filter>("All"); const [send, setSend] = useState<WaSend | null>(null);
  const run = useMutation({ mutationFn: (ids: string[]) => apiC.sendReminders(ids), onSuccess: (r) => { setSend(r); void qc.invalidateQueries({ queryKey: ["crm"] }); } });
  if (!allowed) return <Page><NoAccess need="Manage service reminders" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const rows = (d.rows as any[]).filter((r) => f === "All" || (f === "Overdue" ? r.over : r.week));  
  const t = d.tiles; const res = d.results;
  const tiles = [{ k: "Overdue", v: t.overdue, n: "Past the service date", c: "#b42318" }, { k: "Due this week", v: t.week, n: "Next 7 days", c: "#7a4b05" }, { k: "Not reminded yet", v: t.notReminded, n: "Tap send to remind", c: "#17140f" }, { k: "Booked after reminder", v: t.booked, n: "Last 30 days", c: "#135c32" }];
  return (
    <Page>
      <TitleBlock title="Service reminders" subtitle="Customers whose car is due for a service, by kilometres or months. Send each one a WhatsApp reminder.">
        <Link href="/app/reminders/rules" className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-white px-4 font-semibold text-ink no-underline">Reminder rules</Link>
        <Btn disabled={run.isPending || rows.length === 0} onClick={() => run.mutate(rows.filter((r) => !r.sentToday).map((r) => r.vehicleId))}>Send all due reminders</Btn>
      </TitleBlock>
      <ErrorNote error={run.error} />
      {send && <SendList result={send} onClose={() => setSend(null)} />}
      <div className={TILE_GRID}>{tiles.map((x) => <Tile key={x.k} label={x.k} value={x.v} note={x.n} color={x.c} />)}</div>
      <div className="flex flex-wrap items-start gap-5">
        <Card title="Due list" className="flex-[999_1_600px]" aside={<div role="group" aria-label="Filter" className="flex gap-1 rounded-xl bg-[#efece5] p-1">{(["All", "Overdue", "Due this week"] as Filter[]).map((x) => <button key={x} type="button" aria-pressed={f === x} onClick={() => setF(x)} className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${f === x ? "bg-white text-ink" : "text-ink-2"}`}>{x}</button>)}</div>}>
          <div role="table" aria-label="Service due" className="overflow-x-auto"><div className="min-w-[760px]">
            <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Customer</span><span role="columnheader">Vehicle</span><span role="columnheader">Service and rule</span><span role="columnheader">Due</span><span role="columnheader" className="text-right">Action</span></div>
            {rows.map((r) => (
              <div role="row" key={r.vehicleId} className={`${TABLE_ROW} ${GRID}`}>
                <span role="cell" className="flex flex-col"><Link href={`/app/customers/${r.customerId}`} className="font-semibold text-ink no-underline">{r.name}</Link><span className="text-[13px] text-muted">{r.phone}{r.optedOut && " · said STOP"}</span></span>
                <span role="cell" className="flex flex-col gap-1"><Plate plate={r.plate} size="sm" /><span className="text-[13px] text-muted">{r.car}</span></span>
                <span role="cell" className="flex flex-col"><span>{r.svc}</span><span className="text-[13px] text-muted">{r.rule}</span></span>
                <span role="cell"><Pill tone={r.over ? "red" : "amber"}>{r.dueText}</Pill></span>
                <span role="cell" className="text-right"><Btn kind="secondary" disabled={r.optedOut || r.sentToday || run.isPending} onClick={() => run.mutate([r.vehicleId])}>{r.sentToday ? "Sent today" : "Send now"}</Btn></span>
              </div>
            ))}
            {rows.length === 0 && <div className="px-4 py-8 text-center text-sm text-ink-2">No cars are due. Cars appear here 30 days before the service date.</div>}
          </div></div>
        </Card>
        <div className="flex min-w-[min(320px,100%)] flex-[1_1_320px] flex-col gap-5">
          <Card title="Automatic WhatsApp" aside={<Pill tone="grey">Off</Pill>}>
            <p className="m-0 text-sm text-ink-2">Automatic sending needs the paid WhatsApp sending service, which is not switched on. For now you tap send and WhatsApp opens on your phone. This costs nothing.</p>
            <div className="flex flex-col gap-1.5 text-sm"><span><b>{d.rules.daysBefore} days before</b> · first reminder with BOOK reply</span><span><b>On the due day</b> · short nudge</span><span><b>7 days after</b> · overdue message, then stop</span></div>
            <p className="m-0 text-[13px] text-muted">Customers who said STOP are always skipped.</p>
          </Card>
          <Card title="What the customer sees"><div className="rounded-xl bg-[#e7f3df] p-3 text-sm leading-relaxed">Namaste, your car is due for its service. Reply BOOK and {me?.garage.name ?? "your garage"} will give you a slot.</div><span className="text-[13px] text-muted">Name, car and date fill in on their own. Hindi goes to customers marked Hindi. You can change the words in <Link href="/app/messages">WhatsApp messages</Link>.</span></Card>
        </div>
      </div>
      <Card title="Results, last 30 days" aside={<span className="text-[13px] text-muted">From this garage</span>}>
        <div className={TILE_GRID}>
          <Tile label="Reminders opened in WhatsApp" value={res.sent} note={`${res.people} customers`} />
          <Tile label="Booked a slot" value={res.booked} note="Booked after a reminder" color="#135c32" />
          <Tile label="Customers replied" value="Not tracked" note="Needs the WhatsApp sending service" />
        </div>
      </Card>
      {!d.canEdit && <Note tone="warn">Only the Owner can change reminder rules. You can send reminders.</Note>}
    </Page>
  );
}
