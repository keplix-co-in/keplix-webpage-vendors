"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import { showPhone } from "@/lib/phone";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC, type WaSend } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, Tile, TILE_GRID, TitleBlock } from "@/components/work";
import { Card, SendList } from "@/components/work/crm";
import { ReminderRules } from "@/components/work/ReminderRules";
import { serverLine, serverText } from "@/lib/serverText";

type Row = { vehicleId: string; customerId: string; name: string; phone: string; plate: string; car: string; svc: string; rule: string; over: boolean; week: boolean; dueText: string; optedOut: boolean; sentToday: boolean };
const TABS = [tk("Due this week"), tk("Overdue"), tk("Sent")] as const;
const GRID = "grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1.6fr)_130px_150px]";

/** Service reminders: who is due, send each one from your own WhatsApp after checking the message. Owner and Manager. */
export default function RemindersPage() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["crm", "reminders"], queryFn: apiC.reminders, enabled: allowed });
  const [tab, setTab] = useState<(typeof TABS)[number]>("Due this week"); const [send, setSend] = useState<WaSend | null>(null);
  const run = useMutation({ mutationFn: (id: string) => apiC.sendReminders([id]), onSuccess: (r) => { setSend(r); void qc.invalidateQueries({ queryKey: ["crm"] }); } });
  if (!allowed) return <Page><NoAccess need={tr("Manage service reminders")} role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const all = d.rows as Row[]; const t = d.tiles;
  const pick: Record<(typeof TABS)[number], (r: Row) => boolean> = { "Due this week": (r) => r.week && !r.sentToday, Overdue: (r) => r.over && !r.sentToday, Sent: (r) => r.sentToday };
  const rows = all.filter(pick[tab]);
  return (
    <Page>
      <TitleBlock title={tr("Service reminders")} subtitle={tr("Customers whose vehicle is due for a service. Press Send on WhatsApp, check the message, then send it.")} />
      <ErrorNote error={run.error} />
      <div className={TILE_GRID}><Tile label={tr("Overdue")} value={t.overdue} color="#b42318" /><Tile label={tr("Due this week")} value={t.week} color="#7a4b05" /><Tile label={tr("Sent, last 30 days")} value={d.results.sent} /><Tile label={tr("Came in after a reminder")} value={d.results.booked} color="#135c32" /></div>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-5">
          <Card>
            <div role="tablist" aria-label={tr("Reminder lists")} className="flex flex-wrap gap-1 border-b border-line">{TABS.map((x) => <button key={x} type="button" role="tab" aria-selected={tab === x} onClick={() => setTab(x)} className={`min-h-10 border-b-2 px-3.5 text-sm font-semibold ${tab === x ? "border-accent text-ink" : "border-transparent text-ink-2"}`}>{tr(x)} <span className="text-muted">{all.filter(pick[x]).length}</span></button>)}</div>
            <div role="table" aria-label={tab} className="overflow-x-auto"><div className="min-w-[760px]">
              <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">{tr("Customer")}</span><span role="columnheader">{tr("Vehicle")}</span><span role="columnheader">{tr("Service")}</span><span role="columnheader">{tab === "Sent" ? tr("Sent") : tr("Due")}</span><span role="columnheader" className="text-right">{tr("Action")}</span></div>
              {rows.map((r) => (
                <div role="row" key={r.vehicleId} className={`${TABLE_ROW} ${GRID}`}>
                  <span role="cell" className="flex flex-col"><Link href={`/app/customers/${r.customerId}`} className="kx-name font-semibold text-ink no-underline">{r.name}</Link><span className="text-[13px] text-muted">{showPhone(r.phone)}{r.optedOut && tr(" · said STOP")}</span></span>
                  <span role="cell" className="flex flex-col gap-1"><Plate plate={r.plate} size="sm" /><span className="text-[13px] text-muted">{r.car}</span></span>
                  <span role="cell" className="flex flex-col"><span>{serverText(tr, r.svc)}</span><span className="text-[13px] text-muted">{serverLine(tr, r.rule)}</span></span>
                  <span role="cell"><span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${r.sentToday ? "bg-[#d9f2e1] text-[#135c32]" : r.over ? "bg-[#fde0dc] text-[#9b1c1c]" : "bg-[#fdf0c8] text-[#7a4b05]"}`}>{r.sentToday ? tr("Sent today") : serverText(tr, r.dueText)}</span></span>
                  <span role="cell" className="text-right"><Btn kind="secondary" disabled={r.optedOut || run.isPending} onClick={() => run.mutate(r.vehicleId)}>{r.sentToday ? tr("Send again") : tr("Send on WhatsApp")}</Btn></span>
                </div>
              ))}
              {rows.length === 0 && <div className="px-4 py-8 text-center text-sm text-ink-2">{tab === "Sent" ? tr("Nothing sent today.") : tr("No cars are due. Cars appear here 30 days before the service date.")}</div>}
            </div></div>
          </Card>
          <ReminderRules />
        </div>
        <div className="flex min-w-[min(320px,100%)] flex-[1_1_320px] flex-col gap-5">
          {send ? <SendList result={send} onClose={() => setSend(null)} /> : <Card title={tr("Message preview")}><p className="m-0 text-sm text-ink-2">{tr("Press Send on WhatsApp next to a customer. The message shows here first so you can read and change it.")}</p></Card>}
        </div>
      </div>
    </Page>
  );
}
