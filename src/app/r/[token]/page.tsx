"use client";
import { use, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { publicCrm } from "@/lib/groupE";
import { ErrorNote } from "@/components/ui";
import { FIELD_TEXTAREA } from "@/components/work";
import { btnAccent, card, LinkFrame, LinkState } from "@/components/customer/LinkFrame";

/** C-Review: stars, four tags, an optional note. One review per visit. No login. */
export default function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const q = useQuery({ queryKey: ["review", token], queryFn: () => publicCrm.review(token), retry: false });
  const [stars, setStars] = useState(0); const [tags, setTags] = useState<string[]>([]); const [note, setNote] = useState("");
  const send = useMutation({ mutationFn: () => publicCrm.sendReview(token, { rating: stars, tags, note }) });
  if (q.isLoading) return <LinkState loading />;
  const d = q.data;
  if (!d) return <LinkState error={q.error} />;
  const car = [d.vehicle?.make, d.vehicle?.model].filter(Boolean).join(" ") || "car";
  const thanks = send.isSuccess || d.done;
  return (
    <LinkFrame garage={d.garage}>
      {thanks ? (
        <section role="status" className={`${card} text-center`}><h1 className="m-0 font-heading text-2xl font-bold">Thanks. {d.garage.name} will read this.</h1>{stars > 0 && stars <= 3
          ? <p className="m-0 text-ink-2">Sorry it did not go well. The garage has your complaint and can call you.</p>
          : <><p className="m-0 text-ink-2">Your review helps other car owners{d.garage.city ? ` in ${d.garage.city}` : ""} find a garage they can trust.</p>{d.googleLink && <a href={d.googleLink} target="_blank" rel="noreferrer" className={btnAccent}>Share it on Google too</a>}</>}</section>
      ) : (
        <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (stars) send.mutate(); }}>
          <div><h1 className="m-0 font-heading text-[22px] font-bold">Thank you, {d.customer}. How was your {car} service?</h1><p className="mt-1 text-sm text-ink-2">{d.work ? `${d.work}. ` : ""}It takes 20 seconds.</p></div>
          <div role="group" aria-label="Rating" className="flex gap-2">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-label={`${n} ${n === 1 ? "star" : "stars"}`} aria-pressed={stars === n} onClick={() => setStars(n)} className={`size-12 cursor-pointer rounded-xl border-[1.5px] text-2xl ${n <= stars ? "border-[#e8c36a] bg-[#fdf0c8] text-[#b45309]" : "border-line-strong bg-white text-muted"}`}>★</button>)}</div>
          <div className="flex flex-col gap-2"><span className="text-[15px] font-semibold">What went well?</span><div className="flex flex-wrap gap-2">{(d.tags as string[]).map((t) => <button key={t} type="button" aria-pressed={tags.includes(t)} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])} className={`min-h-11 cursor-pointer rounded-full border px-4 text-sm font-semibold ${tags.includes(t) ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{t}</button>)}</div></div>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">Anything else? (optional)<textarea rows={3} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Tell the garage in your words" className={FIELD_TEXTAREA} /></label>
          <ErrorNote error={send.error} />
          <button type="submit" disabled={!stars || send.isPending} className={btnAccent}>Send review</button>
          <p className="m-0 text-center text-[13px] text-muted">The garage sees your first name, stars and note.</p>
        </form>
      )}
    </LinkFrame>
  );
}
