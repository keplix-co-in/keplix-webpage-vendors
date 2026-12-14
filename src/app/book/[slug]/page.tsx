"use client";
import { use, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { publicBook } from "@/lib/groupE";
import { ErrorNote } from "@/components/ui";
import { todayIST } from "@/lib/dates";
import { formatPlate } from "@/lib/plate";
import { BookDone } from "@/components/customer/BookDone";
import { btnAccent, callHref, card, LinkFrame, LinkState } from "@/components/customer/LinkFrame";

const addDays = (d: string, n: number) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const dayOf = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", ...o });
const chip = (on: boolean) => `cursor-pointer rounded-xl border-[1.5px] px-3.5 text-sm font-semibold ${on ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`;
const input = "box-border h-12 rounded-[10px] border border-line-strong bg-white px-3 text-base font-normal text-ink";

/** C-Book: pick a service, a day and time, then your details. No login, no payment. Then C-BookDone. */
export default function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const today = todayIST();
  const info = useQuery({ queryKey: ["book", slug], queryFn: () => publicBook.info(slug), retry: false });
  const [svc, setSvc] = useState(""); const [day, setDay] = useState(today); const [slot, setSlot] = useState("");
  const [f, setF] = useState({ name: "", phone: "", plate: "", note: "" });
  const slots = useQuery({ queryKey: ["book-slots", slug, day], queryFn: () => publicBook.slots(slug, day), enabled: !!info.data?.enabled && !!svc });
  const book = useMutation({ mutationFn: () => publicBook.book(slug, { service: svc, name: f.name.trim(), phone: f.phone.replace(/\s/g, ""), plate: f.plate.trim() || undefined, note: f.note.trim() || undefined, startsAt: slot }) });
  if (info.isLoading) return <LinkState loading />;
  if (!info.data) return <LinkState error={info.error} />;
  const g = info.data;
  if (book.data) return <BookDone b={book.data} phone={f.phone} />;
  const days = Array.from({ length: Math.min(g.advanceDays, 7) }, (_, i) => addDays(today, i));
  const plateShort = f.plate.replace(/\s/g, "").length > 0 && f.plate.replace(/\s/g, "").length < 8;
  const ok = !!svc && !!slot && f.name.trim().length > 0 && /^\d{10}$/.test(f.phone.replace(/\s/g, ""));
  return (
    <LinkFrame garage={g.garage}>
      {!g.enabled ? (
        <section className={`${card} items-center text-center`}><h1 className="m-0 font-heading text-xl font-bold">Booking is closed. Please call the garage.</h1>{callHref(g.garage.phone) && <a href={callHref(g.garage.phone)} className="font-semibold">{g.garage.phone}</a>}</section>
      ) : (
        <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (ok) book.mutate(); }}>
          <div><h1 className="m-0 font-heading text-[22px] font-bold">Book a service</h1><p className="mt-1 text-sm text-ink-2">Pick what you need and a time. No login. The garage confirms on WhatsApp.</p></div>
          <section className="flex flex-col gap-2.5"><h2 className="m-0 text-[15px] font-[650]">1. What do you need?</h2>
            <div className="flex flex-col gap-2">{g.services.map((s) => <button key={s.name} type="button" aria-pressed={svc === s.name} onClick={() => { setSvc(s.name); setSlot(""); }} className={`flex min-h-12 items-center justify-between gap-3 rounded-xl border-[1.5px] px-3.5 py-2 text-left ${svc === s.name ? "border-ink bg-[#f2efe8]" : "border-line-strong bg-white"}`}><span className="text-[15px] font-semibold">{s.name}</span><span className="text-[13px] text-muted">{s.time}</span></button>)}</div></section>
          {svc && (
            <section className="flex flex-col gap-2.5"><h2 className="m-0 text-[15px] font-[650]">2. Day and time</h2>
              <div className="flex flex-wrap gap-2">{days.map((d) => <button key={d} type="button" aria-pressed={day === d} onClick={() => { setDay(d); setSlot(""); }} className={`flex min-h-14 min-w-16 flex-col items-center justify-center ${chip(day === d)}`}><span className="text-xs font-medium">{dayOf(d, { weekday: "short" })}</span><span className="text-lg font-bold">{dayOf(d, { day: "numeric" })}</span></button>)}</div>
              {slots.data && slots.data.slots.length === 0 && <p className="m-0 text-sm text-ink-2">{slots.data.open ? "No free time on this day. Try another day." : `${slots.data.reason ?? "Closed"}. Try another day.`}</p>}
              <div className="flex flex-wrap gap-2">{slots.data?.slots.map((s) => <button key={s.time} type="button" aria-pressed={slot === s.startsAt} onClick={() => setSlot(s.startsAt)} className={`min-h-11 ${chip(slot === s.startsAt)}`}>{s.time}</button>)}</div>
              <p className="m-0 text-[13px] text-muted">Only free times are shown.</p></section>
          )}
          {slot && (
            <section className="flex flex-col gap-3"><h2 className="m-0 text-[15px] font-[650]">3. Your details</h2>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">Your name<input required autoComplete="name" value={f.name} maxLength={100} onChange={(e) => setF({ ...f, name: e.target.value })} className={input} /></label>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">Mobile number<input required type="tel" inputMode="numeric" autoComplete="tel" value={f.phone} maxLength={12} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/[^\d ]/g, "") })} className={input} /><span className="font-normal text-muted">We send the confirmation to this WhatsApp number.</span></label>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">Number plate (optional)<input value={f.plate} maxLength={20} onChange={(e) => setF({ ...f, plate: e.target.value.toUpperCase() })} className={`${input} font-mono`} />{plateShort ? <span className="font-normal text-[#7a4b05]">This plate looks short. Example: {formatPlate("HR26EB1092")}.</span> : null}</label>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">Anything we should know? (optional)<textarea rows={2} value={f.note} maxLength={300} onChange={(e) => setF({ ...f, note: e.target.value })} className={`${input} h-auto py-2`} /></label>
              <p className="m-0 text-[13px] text-muted">We use your name and number only to confirm this booking. <a href="/customer-privacy" className="underline">Read more</a></p>
            </section>
          )}
          <ErrorNote error={book.error} />
          <button type="submit" disabled={!ok || book.isPending} className={btnAccent}>{book.isPending ? "Sending…" : "Request booking"}</button>
          <p className="m-0 text-center text-[13px] text-muted">No payment now. You pay the garage after the work.</p>
        </form>
      )}
    </LinkFrame>
  );
}
