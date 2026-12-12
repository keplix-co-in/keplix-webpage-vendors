"use client";
import { use, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { publicCrm } from "@/lib/groupE";
import { ErrorNote, Loading } from "@/components/ui";
import { FIELD_TEXTAREA } from "@/components/work";

/** Customer link: review request. Stars, a few tags, an optional note. One review per visit. No login. */
export default function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const q = useQuery({ queryKey: ["review", token], queryFn: () => publicCrm.review(token), retry: false });
  const [stars, setStars] = useState(0); const [tags, setTags] = useState<string[]>([]); const [note, setNote] = useState("");
  const send = useMutation({ mutationFn: () => publicCrm.sendReview(token, { rating: stars, tags, note }) });
  if (q.isLoading) return <main className="grid min-h-screen place-items-center"><Loading /></main>;
  const d = q.data;
  if (!d) return <main className="mx-auto max-w-md p-8 text-center"><h1 className="font-heading text-2xl font-bold">We could not open this link</h1><ErrorNote error={q.error} /></main>;
  const thanks = send.isSuccess || d.done;
  return (
    <main className="mx-auto flex min-h-screen max-w-[430px] flex-col gap-5 px-4 py-6">
      <header className="flex items-center gap-3"><span aria-hidden className="grid size-11 place-items-center rounded-xl bg-accent text-lg font-bold text-white">{d.garage.name.slice(0, 1)}</span><div className="flex flex-col"><span className="font-semibold">{d.garage.name}</span><span className="text-[13px] text-muted">{d.garage.city}</span></div></header>
      {thanks ? (
        <section role="status" className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-6 text-center"><h1 className="m-0 font-heading text-2xl font-bold">Thanks. {d.garage.name} will read this.</h1><p className="m-0 text-ink-2">Your review helps other car owners find a garage they can trust.</p></section>
      ) : (
        <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (stars) send.mutate(); }}>
          <div><h1 className="m-0 font-heading text-2xl font-bold">Thank you, {d.customer}. How was your service?</h1><p className="mt-1 text-sm text-ink-2">{d.work}. It takes 20 seconds.</p></div>
          <div role="group" aria-label="Rating" className="flex gap-2">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-label={`${n} of 5`} aria-pressed={stars === n} onClick={() => setStars(n)} className={`size-12 cursor-pointer rounded-xl border-[1.5px] text-2xl ${n <= stars ? "border-[#c2810a] bg-[#fdf0c8] text-[#c2810a]" : "border-line-strong bg-white text-[#d4cec2]"}`}>★</button>)}</div>
          <div className="flex flex-col gap-2"><span className="text-[15px] font-semibold">What went well?</span><div className="flex flex-wrap gap-2">{(d.tags as string[]).map((t) => <button key={t} type="button" aria-pressed={tags.includes(t)} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])} className={`min-h-10 rounded-full border px-3.5 text-sm font-semibold ${tags.includes(t) ? "border-accent bg-[#fff0e6] text-[#9a3412]" : "border-line-strong bg-white"}`}>{t}</button>)}</div></div>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">Anything else? (optional)<textarea rows={3} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Tell the garage in your words" className={FIELD_TEXTAREA} /></label>
          <ErrorNote error={send.error} />
          <button type="submit" disabled={!stars || send.isPending} className="min-h-12 cursor-pointer rounded-xl border-0 bg-accent text-base font-semibold text-white disabled:opacity-50">Send review</button>
        </form>
      )}
      <footer className="mt-auto py-3 text-center text-xs text-muted">Made with KEPLIX</footer>
    </main>
  );
}
