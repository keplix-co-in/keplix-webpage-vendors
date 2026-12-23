"use client";
import { useState } from "react";
import { ARTICLES, TOPICS, VIDEOS } from "@/components/help/articles";
import { whatsappHref } from "@/components/marketing/shared";

/** HelpCentre board body: search, topics, popular articles, "Cannot find it?" and video guides. Clicking a topic filters the articles. */
const H2 = "m-0 font-heading text-[32px] font-bold leading-[1.08] tracking-[-0.03em]";
export function HelpCentre() {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const s = q.trim().toLowerCase();
  const filtered = ARTICLES.filter((a) => !a.forMechanic).filter((a) => (!topic || a.topic === topic) && (!s || `${a.t} ${a.body} ${a.topic}`.toLowerCase().includes(s)));
  const wa = whatsappHref();
  const list = s || topic ? filtered : filtered.slice(0, 6);
  return (
    <>
      <section className="border-b border-line" style={{ backgroundImage: "radial-gradient(rgba(23,20,15,.09) 1px,transparent 1px)", backgroundSize: "22px 22px" }}>
        <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-[22px] px-6 py-20 text-center">
          <span className="text-[13px] font-[650] uppercase tracking-[.08em] text-[#9a3412]">Help Centre</span>
          <h1 className="m-0 max-w-[760px] font-heading text-[40px] font-bold leading-[1.04] tracking-[-0.035em] text-balance md:text-[56px]">How can we help your garage?</h1>
          <div className="w-full max-w-[640px]">
            <div className="relative">
              <label htmlFor="help-search" className="sr-only">Search</label>
              <span aria-hidden className="absolute left-3.5 top-3.5 text-muted"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5" /></svg></span>
              <input id="help-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search, for example PIN, dues or GST bill" className="box-border h-[52px] w-full rounded-[14px] border border-line-strong bg-white pl-12 pr-4 text-base text-ink" />
            </div>
          </div>
          <span className="text-sm text-ink-2">Popular: staff PIN, UTR, discount, export data</span>
        </div>
      </section>
      <section>
        <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-6 pb-14 pt-[72px]">
          <h2 className={H2}>Browse by topic</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(250px,100%),1fr))] gap-4">
            {TOPICS.map((t) => (
              <button key={t.title} type="button" aria-pressed={topic === t.title} onClick={() => { setTopic(topic === t.title ? null : t.title); setOpen(null); document.getElementById("articles")?.scrollIntoView({ behavior: "smooth" }); }} className={`flex cursor-pointer flex-col gap-3 rounded-2xl border bg-white p-[22px] text-left text-ink ${topic === t.title ? "border-accent" : "border-line"}`}>
                <span aria-hidden className="grid size-11 place-items-center rounded-xl bg-[#fff0e6] text-[#9a3412]"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={t.icon} /></svg></span>
                <span className="font-heading text-xl font-bold">{t.title}</span>
                <span className="text-[15px] leading-normal text-ink-2">{t.body}</span>
                <span className="text-[13px] font-semibold text-muted">{ARTICLES.filter((a) => !a.forMechanic && a.topic === t.title).length} articles</span>
              </button>
            ))}
          </div>
        </div>
      </section>
      <section id="articles" className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(min(420px,100%),1fr))] items-start gap-12 px-6 py-20">
          <div className="flex flex-col gap-2">
            <h2 className={H2}>{topic ?? "Popular articles"}</h2>
            <ul className="m-0 mt-3 flex list-none flex-col p-0">
              {list.map((a) => (
                <li key={a.t} className="border-b border-line">
                  <button type="button" aria-expanded={open === a.t} onClick={() => setOpen(open === a.t ? null : a.t)} className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent text-left text-[17px] font-medium text-ink">{a.t}<span className="flex-none text-[13px] text-muted">{a.topic}</span></button>
                  {open === a.t && <p className="m-0 pb-4 text-[15px] leading-relaxed text-ink-2">{a.body}</p>}
                </li>
              ))}
              {list.length === 0 && <li className="py-6 text-ink-2">No article matches. Try another word, or message us.</li>}
            </ul>
          </div>
          <div className="flex flex-col gap-3.5 rounded-[20px] bg-[#f2efe8] p-8">
            <h2 className="m-0 font-heading text-[28px] font-bold leading-[1.08] tracking-[-0.03em]">Cannot find it?</h2>
            <p className="m-0 text-base leading-relaxed text-ink-2">Message us{wa ? " on WhatsApp" : ""} or write to <a href="mailto:support@keplix.co.in" className="inline-flex min-h-11 items-center font-semibold">support@keplix.co.in</a>.</p>
            <div className="flex flex-wrap gap-3">
              {wa && <a href={wa} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-[15px] font-semibold text-white no-underline">WhatsApp us</a>}
              <a href="mailto:support@keplix.co.in" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-semibold no-underline ${wa ? "border border-line-strong bg-white text-ink" : "bg-accent text-white"}`}>Email us</a>
              <a href="https://keplix.co.in/faq" target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-line-strong bg-white px-5 text-[15px] font-semibold text-ink no-underline">Read the FAQ</a>
            </div>
          </div>
        </div>
      </section>
      <section>
        <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-6 pb-24 pt-14">
          <h2 className={H2}>Video guides</h2>
          <p className="m-0 -mt-6 text-[15px] text-ink-2">Short videos are being recorded. They will appear here.</p>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-5">
            {VIDEOS.map((v) => (
              <div key={v.t} className="flex flex-col gap-3">
                <div role="img" aria-label={`Video thumbnail: ${v.t}`} className="relative grid aspect-video place-items-center overflow-hidden rounded-2xl" style={{ backgroundColor: "#16130e", backgroundImage: "radial-gradient(rgba(237,232,223,.08) 1px,transparent 1px)", backgroundSize: "22px 22px" }}>
                  <span className="relative px-5 text-center font-heading text-xl font-bold text-[#ede8df]">{v.t}</span>
                  <span className="absolute bottom-3 left-3 grid size-9 place-items-center rounded-full bg-accent text-white"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M7 4l13 8-13 8z" /></svg></span>
                  <span className="absolute bottom-3 right-3 rounded-md bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">{v.len}</span>
                </div>
                <span className="text-base font-semibold">{v.t}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
