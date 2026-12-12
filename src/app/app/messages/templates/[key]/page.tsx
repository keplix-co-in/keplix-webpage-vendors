"use client";
import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { NoAccess, Page, TitleBlock } from "@/components/work";
import { TemplateEditor, type MsgEvent } from "@/components/work/TemplateEditor";
import { Back, Card, Pill } from "@/components/work/crm";

/** Edit one WhatsApp message on its own page ("Edit template: Estimate ready"). */
export default function TemplatePage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = use(params);
  const can = useCan(); const { data: me } = useMe();
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["crm", "messages"], queryFn: apiC.messages, enabled: allowed });
  if (!allowed) return <Page><NoAccess need="See WhatsApp templates" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const ev = (q.data?.events as MsgEvent[] | undefined)?.find((e) => e.key === key);
  if (!ev) return <Page><Back href="/app/messages">WhatsApp messages</Back><ErrorNote error={q.error ?? new Error("We could not find this message.")} /></Page>;
  return (
    <Page>
      <Back href="/app/messages">WhatsApp messages</Back>
      <TitleBlock title={`Edit template: ${ev.name}`} subtitle="The message customers get. It is saved here and opens in your own WhatsApp when you send it.">{!q.data?.canEdit && <Pill tone="grey">View only</Pill>}</TitleBlock>
      <Card><TemplateEditor ev={ev} canEdit={q.data?.canEdit} /></Card>
      <Card title="Where this is used"><span className="text-sm leading-relaxed text-ink-2">{ev.when}. Reminder messages also use it, see <a href="/app/reminders/rules">reminder rules</a>. Every send is listed in the <a href="/app/messages/log">message log</a>.</span></Card>
    </Page>
  );
}
