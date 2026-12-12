"use client";
import { use } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { NoAccess, Page, Tile, TILE_GRID, TitleBlock } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { Back, Card, Pill } from "@/components/work/crm";

/** Campaign result: the send list (click to open WhatsApp), and who booked within 14 days. Delivered/read/replied need the sending service. */
export default function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("roles.manage");
  const q = useQuery({ queryKey: ["crm", "campaign", id], queryFn: () => apiC.campaign(id), enabled: allowed });
  const open = useMutation({ mutationFn: (cid: string) => apiC.campaignOpened(id, cid), onSuccess: () => qc.invalidateQueries({ queryKey: ["crm", "campaign", id] }) });
  if (!allowed) return <Page><NoAccess need="Campaigns" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const list = d.recipients as { id: string; name: string; phone: string; text: string; link: string | null; opened: boolean; booked: boolean }[];
  return (
    <Page>
      <Back href="/app/campaigns">Campaigns</Back>
      <TitleBlock title={d.name} subtitle={`${d.audienceName} · made ${new Date(d.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}. Results count for 14 days.`} />
      <div className={TILE_GRID}><Tile label="On the list" value={d.total} note="Allowed to get offers" /><Tile label="Opened in WhatsApp" value={d.opened} note={`${d.total ? Math.round((d.opened / d.total) * 100) : 0}% of the list`} /><Tile label="Booked a visit" value={d.booked} note="Within 14 days" color="#135c32" />{d.billedPaise !== undefined && <Tile label="Billed from this" value={formatPaise(d.billedPaise)} note="Bills in 14 days" />}<Tile label="Delivered, read, replied" value="Not tracked" note="Needs the WhatsApp sending service" /></div>
      <ErrorNote error={open.error} />
      <Card title="What was sent"><div className="max-w-md rounded-xl bg-[#e7f3df] p-3 text-sm leading-relaxed">{d.text}</div></Card>
      <Card title="Send list" aside={<span className="text-[13px] text-muted">Tap a name. WhatsApp opens with the message ready.</span>}>
        {list.map((p) => <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0ece4] pt-2.5 text-sm"><span className="flex flex-col"><span className="font-semibold">{p.name}</span><span className="text-[13px] text-muted">{p.phone}</span></span><span className="flex items-center gap-2">{p.booked && <Pill tone="green">Booked</Pill>}{p.link ? <a href={p.link} target="_blank" rel="noreferrer" onClick={() => open.mutate(p.id)} className="inline-flex min-h-10 items-center rounded-xl bg-[#15803d] px-4 font-semibold text-white no-underline">{p.opened ? "Opened" : "Open WhatsApp"}</a> : <span className="text-[13px] text-muted">No number access</span>}</span></div>)}
      </Card>
    </Page>
  );
}
