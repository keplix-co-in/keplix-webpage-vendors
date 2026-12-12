"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { NoAccess, Page, TitleBlock } from "@/components/work";
import { Toggle } from "@/components/work/Toggle";
import { TemplateEditor, type MsgEvent } from "@/components/work/TemplateEditor";
import { Card, Pill } from "@/components/work/crm";

/** WhatsApp messages: which messages go out, in which language, and what they say. */
export default function MessagesPage() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["crm", "messages"], queryFn: apiC.messages, enabled: allowed });
  const wa = useQuery({ queryKey: ["crm", "whatsapp"], queryFn: apiC.whatsapp, enabled: allowed });
  const [sel, setSel] = useState("estimate_ready");
  const flip = useMutation({ mutationFn: (a: { key: string; on: boolean }) => apiC.saveMessages([{ key: a.key, on: a.on }]), onSuccess: () => qc.invalidateQueries({ queryKey: ["crm"] }) });
  if (!allowed) return <Page><NoAccess need="Send WhatsApp" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading || wa.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const events = d.events as MsgEvent[]; const ev = events.find((e) => e.key === sel) ?? events[0]!; const w = wa.data;
  return (
    <Page>
      <TitleBlock title="WhatsApp messages" subtitle="Choose which messages go out, in which language, and what they say.">
        {!d.canEdit && <Pill tone="grey">View only</Pill>}
        <Link href="/app/messages/log" className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-white px-4 font-semibold text-ink no-underline">Message log</Link>
        <Link href="/app/settings/whatsapp" className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-white px-4 font-semibold text-ink no-underline">WhatsApp setup</Link>
      </TitleBlock>
      <div className="flex flex-wrap gap-4">
        <Card title="Messages this month" className="flex-[1_1_320px]"><div className="flex items-baseline gap-2"><span className="font-heading text-[34px] font-bold tabular-nums">{w?.openedThisMonth ?? 0}</span><span className="text-sm text-ink-2">opened in WhatsApp</span></div><span className="text-[13px] text-muted">Messages sent from your own WhatsApp are free. No monthly limit applies.</span></Card>
        <Card title="WhatsApp connection" aside={<Pill tone="grey">Own WhatsApp</Pill>} className="flex-[1_1_320px]"><span className="text-sm text-ink-2">You tap each message and WhatsApp opens on your phone with the words ready. Automatic sending is off until the sending service is switched on.</span><Link href="/app/settings/whatsapp" className="text-sm font-semibold">Change how messages are sent</Link></Card>
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <Card title="When a message goes out" className="flex-[1_1_340px]">
          {events.map((e) => (
            <div key={e.key} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${sel === e.key ? "border-accent bg-[#fff8f2]" : "border-transparent"}`}>
              <button type="button" aria-pressed={sel === e.key} onClick={() => setSel(e.key)} className="flex min-w-0 flex-1 cursor-pointer flex-col items-start gap-0.5 border-0 bg-transparent p-0 text-left font-[inherit]"><span className="font-semibold text-ink">{e.name}</span><span className="text-[13px] text-muted">{e.when}</span></button>
              <Toggle on={e.on} label={`${e.name} on or off`} disabled={!d.canEdit || flip.isPending} onChange={(v) => flip.mutate({ key: e.key, on: v })} />
            </div>
          ))}
        </Card>
        <Card className="flex-[999_1_560px]"><TemplateEditor key={ev.key + ev.en + ev.hi} ev={ev} canEdit={d.canEdit} /></Card>
      </div>
    </Page>
  );
}
