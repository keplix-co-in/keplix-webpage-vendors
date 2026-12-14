"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC, type WaSend } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, NoAccess, Page, Tile, TILE_GRID, TitleBlock } from "@/components/work";
import { Bar, Card, Pill, SendList, Stars } from "@/components/work/crm";

const when = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** Reviews: ask after delivery (click-to-send WhatsApp), see ratings, call back the unhappy ones. Owner and Manager. */
export default function ReviewsPage() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["crm", "reviews"], queryFn: apiC.reviews, enabled: allowed });
  const [send, setSend] = useState<WaSend | null>(null); const [tpl, setTpl] = useState(0);
  const ask = useMutation({ mutationFn: (ids: string[]) => apiC.requestReviews(ids), onSuccess: (r) => { setSend(r); void qc.invalidateQueries({ queryKey: ["crm"] }); } });
  const fu = useMutation({ mutationFn: (id: string) => apiC.followUp(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["crm"] }) });
  if (!allowed) return <Page><NoAccess need="Manage reviews" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const t = d.tiles; const toAsk = d.toAsk as { jobId: string }[]; const low = d.low as any[];  
  const maxC = Math.max(1, ...(d.dist as { c: number }[]).map((x) => x.c));
  const templates = d.templates as { label: string; text: string }[];
  return (
    <Page>
      <TitleBlock title="Reviews" subtitle="Ask every happy customer for a review after delivery, and call back the unhappy ones. Last 30 days.">
        <Btn disabled={ask.isPending || toAsk.length === 0} onClick={() => ask.mutate(toAsk.map((x) => x.jobId))}>Send review requests{toAsk.length ? ` (${toAsk.length})` : ""}</Btn>
      </TitleBlock>
      <ErrorNote error={ask.error ?? fu.error} />
      {send && <SendList result={send} onClose={() => setSend(null)} />}
      <div className={TILE_GRID}><Tile label="Needs a call back" value={t.needsFollowUp ?? 0} note={t.needsFollowUp ? "Low ratings, not followed up" : "All followed up"} color={t.needsFollowUp ? "#b42318" : "#17140f"} /><Tile label="Requests sent" value={t.sent} note="After delivery" /><Tile label="Ratings received" value={t.received} note={t.answeredPct === null ? "No requests yet" : `${t.answeredPct}% answered`} /><Tile label="Average rating" value={t.avg ?? "-"} note="Out of 5" color="#135c32" /><Tile label="Google link clicks" value={t.google} note="Shared to Google" /></div>
      <div className="flex flex-wrap items-start gap-5">
        <Card title="Ratings received" className="flex-[1_1_300px]">
          {(d.dist as { n: number; c: number }[]).map((x) => <div key={x.n} className="flex items-center gap-3 text-sm"><span className="w-4">{x.n}</span><Bar pct={x.c ? (x.c / maxC) * 100 : 0} color={x.n >= 4 ? "#15803d" : x.n === 3 ? "#c2810a" : "#b42318"} /><span className="w-6 text-right tabular-nums">{x.c}</span></div>)}
          <span className="text-[13px] text-muted">Ratings are given inside the customer link.</span>
        </Card>
        <Card title="Recent reviews" className="flex-[999_1_520px]">
          {(d.recent as any[]).map((r) => <div key={r.id} className="flex justify-between gap-3 border-t border-[#f0ece4] pt-2.5 text-sm"><span className="flex flex-col"><span><b>{r.name}</b> <span className="text-muted">· {r.car} · {when(r.at)}</span></span><span className="text-ink-2">{r.text}</span></span><span className="flex flex-col items-end gap-1"><Stars n={r.rating} /><span className="text-xs text-muted">{r.googleOpened ? "Opened Google link" : "Google link not opened"}</span></span></div>)}
          {d.recent.length === 0 && <span className="text-sm text-ink-2">No reviews yet. Send a review request after a car is delivered.</span>}
        </Card>
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <Card title="Follow up: low ratings" className="flex-[1_1_420px]">
          <span className="text-sm text-ink-2">Three stars or less. A quick call often fixes it before it goes on Google.</span>
          {low.map((l) => <div key={l.id} className="flex flex-col gap-1 border-t border-[#f0ece4] pt-2.5 text-sm"><span className="flex items-center justify-between"><b>{l.name} · {l.rating} of 5</b><Pill tone={l.followedUp ? "green" : "amber"}>{l.followedUp ? "Followed up" : "Call back"}</Pill></span><span className="text-ink-2">{l.text}</span>{!l.followedUp && <span><Btn kind="secondary" disabled={fu.isPending} onClick={() => fu.mutate(l.id)}>Mark followed up</Btn></span>}</div>)}
          {low.every((l) => l.followedUp) && <span className="text-sm">All low ratings followed up. Nice.</span>}
        </Card>
        <Card title="Reply templates" className="flex-[1_1_380px]">
          <div className="flex flex-wrap gap-2">{templates.map((m, i) => <button key={m.label} type="button" aria-pressed={tpl === i} onClick={() => setTpl(i)} className={`min-h-9 rounded-full border px-3.5 text-sm font-semibold ${tpl === i ? "border-ink bg-ink text-paper" : "border-line-strong bg-white"}`}>{m.label}</button>)}</div>
          <div className="rounded-xl bg-[#e7f3df] p-3 text-sm leading-relaxed">{templates[tpl]?.text}</div>
          <span className="text-[13px] text-muted">Name and car fill in when you reply.</span>
        </Card>
      </div>
    </Page>
  );
}
