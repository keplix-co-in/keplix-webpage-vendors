"use client";
import { useT } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC, type WaSend } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { useLocked } from "@/hooks/useLocked";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, NoAccess, Page, TitleBlock } from "@/components/work";
import { Bar, Card, Pill, SendList, Stars } from "@/components/work/crm";
import { serverText } from "@/lib/serverText";

type Review = { id: string; name: string; car: string; at: string; rating: number; text: string; googleOpened?: boolean; followedUp?: boolean };
const when = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const chip = (on: boolean) => `min-h-9 rounded-full border px-3.5 text-sm font-semibold ${on ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`;

/** Reviews: rating summary, ask after delivery (message checked first), all reviews by stars, call back the unhappy ones. Owner and Manager. */
export default function ReviewsPage() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const locked = useLocked("grow");
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["crm", "reviews"], queryFn: apiC.reviews, enabled: allowed });
  const [send, setSend] = useState<WaSend | null>(null); const [tpl, setTpl] = useState(0); const [stars, setStars] = useState(0);
  const ask = useMutation({ mutationFn: (ids: string[]) => apiC.requestReviews(ids), onSuccess: (r) => { setSend(r); void qc.invalidateQueries({ queryKey: ["crm"] }); } });
  const fu = useMutation({ mutationFn: (id: string) => apiC.followUp(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["crm"] }) });
  if (!allowed) return <Page><NoAccess need={tr("Manage reviews")} role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const t = d.tiles; const toAsk = d.toAsk as { jobId: string; name: string; car: string }[]; const low = d.low as Review[]; const recent = d.recent as Review[];
  const maxC = Math.max(1, ...(d.dist as { c: number }[]).map((x) => x.c));
  const templates = d.templates as { label: string; text: string }[];
  const shown = recent.filter((r) => !stars || r.rating === stars);
  return (
    <Page>
      <TitleBlock title={tr("Reviews")} subtitle={tr("What customers say after a job. Ask every happy customer to put it on Google. Last 30 days.")} />
      <ErrorNote error={ask.error ?? fu.error} />
      <div className="flex flex-wrap items-start gap-5">
        <Card title={tr("Rating summary")} className="flex-[1_1_320px]">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex flex-col"><span className="font-heading text-5xl font-bold tabular-nums">{t.avg ?? "-"}</span>{t.avg !== null && <Stars n={Math.round(t.avg)} />}<span className="text-[13px] text-muted">{tr("{a} review{b}", { a: t.received, b: t.received === 1 ? "" : "s" })}</span></div>
            <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">{(d.dist as { n: number; c: number }[]).map((x) => <div key={x.n} className="flex items-center gap-3 text-sm"><span className="w-8">{x.n} ★</span><Bar pct={x.c ? (x.c / maxC) * 100 : 0} color={x.n >= 4 ? "#15803d" : x.n === 3 ? "#c2810a" : "#b42318"} /><span className="w-6 text-right tabular-nums">{x.c}</span></div>)}</div>
          </div>
        </Card>
        <Card title={tr("Message preview")} className="flex-[1_1_320px]">
          {send ? <SendList result={send} onClose={() => setSend(null)} /> : <p className="m-0 text-sm text-ink-2">{tr("Press Ask next to a customer. The message shows here first so you can read and change it. WhatsApp opens on your phone and you press send.")}</p>}
        </Card>
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <Card title={tr("Ask for review")} aside={<span className="text-[13px] text-muted">{tr("Delivered jobs with no review yet")}</span>}>
            {toAsk.map((a) => <div key={a.jobId} className="flex items-center justify-between gap-3 border-t border-[#f0ece4] pt-2.5 text-sm"><span className="flex flex-col"><span className="font-semibold">{a.name}</span><span className="text-[13px] text-muted">{a.car}</span></span>{!locked && <Btn kind="secondary" disabled={ask.isPending} onClick={() => ask.mutate([a.jobId])}>{tr("Ask on WhatsApp")}</Btn>}</div>)}
            {toAsk.length === 0 && <span className="text-sm text-ink-2">{tr("Nobody to ask right now. Customers show here after delivery.")}</span>}
          </Card>
          <Card title={tr("All reviews")}>
            <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-[650] uppercase tracking-wide text-ink-2">{tr("Stars")}</span>{[0, 5, 4, 3, 2, 1].map((n) => <button key={n} type="button" aria-pressed={stars === n} onClick={() => setStars(n)} className={chip(stars === n)}>{n === 0 ? tr("All") : `${n} ★`}</button>)}</div>
            {shown.map((r) => <article key={r.id} className="flex flex-col gap-1 border-t border-[#f0ece4] pt-2.5 text-sm"><div className="flex items-center justify-between gap-3"><span><b>{r.name}</b> <span className="text-muted">· {r.car} · {when(r.at)}</span></span><Stars n={r.rating} /></div><p className="m-0 text-ink-2">{r.text}</p><span className="text-xs text-muted">{r.googleOpened ? tr("Opened Google link") : tr("Google link not opened")}</span></article>)}
            {shown.length === 0 && <span className="text-sm text-ink-2">{recent.length ? tr("No review matches these filters.") : tr("No reviews yet. Ask after a car is delivered.")}</span>}
          </Card>
        </div>
        <div className="flex min-w-[min(320px,100%)] flex-[1_1_320px] flex-col gap-5">
          <Card title={tr("Needs a call back")} aside={<Pill tone={t.needsFollowUp ? "amber" : "green"}>{t.needsFollowUp ?? 0}</Pill>}>
            <span className="text-sm text-ink-2">{tr("Three stars or less. A quick call often fixes it before it goes on Google.")}</span>
            {low.map((l) => <div key={l.id} className="flex flex-col gap-1 border-t border-[#f0ece4] pt-2.5 text-sm"><span className="flex items-center justify-between"><b>{tr("{a} · {b} of 5", { a: l.name, b: l.rating })}</b><Pill tone={l.followedUp ? "green" : "amber"}>{l.followedUp ? tr("Followed up") : tr("Call back")}</Pill></span><span className="text-ink-2">{l.text}</span>{!l.followedUp && !locked && <span><Btn kind="secondary" disabled={fu.isPending} onClick={() => fu.mutate(l.id)}>{tr("Mark followed up")}</Btn></span>}</div>)}
            {low.every((l) => l.followedUp) && <span className="text-sm">{tr("All low ratings followed up. Nice.")}</span>}
          </Card>
          <Card title={tr("Reply templates")}>
            <div className="flex flex-wrap gap-2">{templates.map((m, i) => <button key={m.label} type="button" aria-pressed={tpl === i} onClick={() => setTpl(i)} className={chip(tpl === i)}>{serverText(tr, m.label)}</button>)}</div>
            <div className="rounded-xl bg-[#e7f3df] p-3 text-sm leading-relaxed">{templates[tpl]?.text}</div>
            <span className="text-[13px] text-muted">{tr("Name and car fill in when you reply.")}</span>
          </Card>
        </div>
      </div>
    </Page>
  );
}
