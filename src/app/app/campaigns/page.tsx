"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, FIELD_INPUT, FIELD_TEXTAREA, LField, NoAccess, Page, TitleBlock } from "@/components/work";
import { preview } from "@/components/work/TemplateEditor";
import { Card } from "@/components/work/crm";

/** Campaigns: pick a group, write the message, then open each customer in WhatsApp. Owner only. Offers skip STOP, bad numbers and people who owe money. */
export default function CampaignsPage() {
  const can = useCan(); const { data: me } = useMe(); const r = useRouter();
  const allowed = can("roles.manage");
  const q = useQuery({ queryKey: ["crm", "campaigns"], queryFn: apiC.campaigns, enabled: allowed });
  const [aud, setAud] = useState(""); const [name, setName] = useState(""); const [text, setText] = useState("Namaste {name}, aapki {car} ki service ka time ho gaya hai. Is hafte aaiye, 20-point check-up free hai.");
  const go = useMutation({ mutationFn: () => apiC.createCampaign({ name, audience: aud, text }), onSuccess: (c) => r.push(`/app/campaigns/${c.id}`) });
  if (!allowed) return <Page><NoAccess need="Campaigns" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const auds = d.audiences as { key: string; name: string; desc: string; match: number; opted: number; noWa: number; owing: number; receive: number }[];
  const cur = auds.find((a) => a.key === (aud || auds[0]?.key));
  return (
    <Page>
      <TitleBlock title="Campaigns" subtitle="Send WhatsApp offers to customers who agreed to hear from you. Customers who said STOP are always left out." />
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Card title="1. Who should get it?">
            <div role="group" aria-label="Audience" className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))]">{auds.map((a) => <button key={a.key} type="button" aria-pressed={cur?.key === a.key} onClick={() => setAud(a.key)} className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border-2 bg-white p-3 text-left font-[inherit] ${cur?.key === a.key ? "border-accent" : "border-line"}`}><span className="font-semibold">{a.name}</span><span className="text-[13px] text-muted">{a.desc}</span><span className="text-sm font-semibold">{a.match} customers match</span></button>)}</div>
            {cur && <div className="flex flex-wrap gap-5 text-sm"><span>Match <b>{cur.match}</b></span><span>Said STOP <b>-{cur.opted}</b></span><span>No valid number <b>-{cur.noWa}</b></span><span>Owe money <b>-{cur.owing}</b></span><span>Will receive <b className="text-[#135c32]">{cur.receive}</b></span></div>}
            <span className="text-[13px] text-muted">{d.optedOutTotal} customers have opted out in total.</span>
          </Card>
          <Card title="2. The message">
            <div className="flex flex-wrap items-start gap-5">
              <div className="flex min-w-[min(280px,100%)] flex-[1_1_280px] flex-col gap-3"><LField id="cn" label="Campaign name"><input id="cn" value={name} onChange={(e) => setName(e.target.value)} className={FIELD_INPUT} /></LField><LField id="msg" label="Message text" hint="{name} and {car} are filled in for each customer."><textarea id="msg" rows={6} value={text} onChange={(e) => setText(e.target.value)} className={FIELD_TEXTAREA} /></LField></div>
              <div className="flex min-w-[min(260px,100%)] flex-[1_1_260px] flex-col gap-2"><span className="text-[13px] font-semibold text-ink-2">What Neha Gupta will see</span><div className="rounded-2xl bg-[#e9e4d8] p-4"><div className="rounded-xl rounded-tl-sm bg-white p-3 text-sm leading-relaxed shadow-sm">{preview(text)}<div className="mt-1 text-xs text-muted">Reply STOP to stop these messages.</div></div></div></div>
            </div>
          </Card>
          <Card title="3. Send"><span className="text-sm text-ink-2">Pressing the button makes the list. Then you open each customer in your own WhatsApp and tap send. Nothing goes out by itself.</span><ErrorNote error={go.error} /><div><Btn disabled={go.isPending || !cur || cur.receive === 0 || name.trim().length < 2 || text.trim().length < 5} onClick={() => { if (!aud && cur) setAud(cur.key); go.mutate(); }}>Make the send list ({cur?.receive ?? 0})</Btn></div></Card>
        </div>
        <Card title="Past campaigns" className="flex-[1_1_300px]">
          {(d.past as { id: string; name: string; at: string; sent: number; opened: number }[]).map((p) => <Link key={p.id} href={`/app/campaigns/${p.id}`} className="flex flex-col gap-0.5 border-t border-[#f0ece4] pt-2.5 text-ink no-underline"><span className="font-semibold">{p.name}</span><span className="text-[13px] text-muted">{new Date(p.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })} · {p.sent} customers · {p.opened} opened</span></Link>)}
          {d.past.length === 0 && <span className="text-sm text-ink-2">No campaigns yet.</span>}
        </Card>
      </div>
    </Page>
  );
}
