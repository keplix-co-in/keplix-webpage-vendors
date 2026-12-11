"use client";
import { use, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { publicBook } from "@/lib/groupE";
import { ErrorNote, Loading } from "@/components/ui";
import { todayIST } from "@/lib/dates";

const addDays = (d: string, n: number) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const dayOf = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", ...o });
const chip = (on: boolean) => `rounded-xl border-[1.5px] px-3.5 text-sm font-semibold ${on ? "border-accent bg-[#fff0e6] text-[#9a3412]" : "border-line-strong bg-white text-ink"}`;

/** Customer booking page: pick a service, a day and time, then name and phone. No login. */
export default function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const today = todayIST();
  const info = useQuery({ queryKey: ["book", slug], queryFn: () => publicBook.info(slug), retry: false });
  const [svc, setSvc] = useState(""); const [day, setDay] = useState(today); const [slot, setSlot] = useState("");
  const [f, setF] = useState({ name: "", phone: "", plate: "" }); const [step, setStep] = useState(1);
  const slots = useQuery({ queryKey: ["book-slots", slug, day], queryFn: () => publicBook.slots(slug, day), enabled: !!info.data?.enabled && step >= 2 });
  const book = useMutation({ mutationFn: () => publicBook.book(slug, { service: svc, name: f.name, phone: f.phone, plate: f.plate || undefined, startsAt: slot }) });
  if (info.isLoading) return <main className="grid min-h-screen place-items-center"><Loading /></main>;
  if (!info.data) return <main className="mx-auto max-w-md p-8 text-center"><h1 className="font-heading text-2xl font-bold">We could not find this garage</h1><p className="text-ink-2">Check the link or call the garage.</p></main>;
  const g = info.data;
  const days = Array.from({ length: Math.min(g.advanceDays, 7) }, (_, i) => addDays(today, i));
  const sel = slots.data?.slots.find((s) => s.startsAt === slot);
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col gap-5 px-4 py-8">
      <header className="flex items-center gap-3"><span aria-hidden className="grid size-11 place-items-center rounded-xl bg-accent text-lg font-bold text-white">{g.garage.name.slice(0, 1)}</span><div className="flex flex-col"><span className="text-lg font-[650]">{g.garage.name}</span><span className="text-[13px] text-muted">{g.garage.city}</span></div></header>
      {!g.enabled ? (
        <section className="rounded-2xl border border-line bg-white p-6 text-center"><h1 className="m-0 font-heading text-xl font-bold">Booking is closed. Please call the garage.</h1>{g.garage.phone && <a href={`tel:${g.garage.phone}`} className="mt-3 inline-block font-semibold">{g.garage.phone}</a>}</section>
      ) : book.data ? (
        <section role="status" className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-6"><h1 className="m-0 font-heading text-xl font-bold">{book.data.confirmed ? "You are booked" : "Request sent"}</h1><p className="m-0 text-[15px] text-ink-2">{svc}, {dayOf(day, { weekday: "short", day: "numeric", month: "short" })} at {sel?.time}. {book.data.confirmed ? "We will see you then." : "The garage will confirm soon."}</p></section>
      ) : (
        <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (step < 3) setStep(step + 1); else book.mutate(); }}>
          <h1 className="m-0 font-heading text-2xl font-bold">Book a service</h1>
          <section className="flex flex-col gap-2.5"><h2 className="m-0 text-[15px] font-[650]">1. Pick a service</h2>
            <div className="flex flex-wrap gap-2.5">{g.services.map((s) => <button key={s.name} type="button" aria-pressed={svc === s.name} onClick={() => { setSvc(s.name); if (step < 2) setStep(2); }} className={`min-h-11 ${chip(svc === s.name)}`}>{s.name}</button>)}</div></section>
          {step >= 2 && (
            <section className="flex flex-col gap-2.5"><h2 className="m-0 text-[15px] font-[650]">2. Pick a day and time</h2>
              <div className="flex flex-wrap gap-2">{days.map((d) => <button key={d} type="button" aria-pressed={day === d} onClick={() => { setDay(d); setSlot(""); }} className={`flex min-h-14 min-w-16 flex-col items-center justify-center ${chip(day === d)}`}><span className="text-xs font-medium">{dayOf(d, { weekday: "short" })}</span><span className="text-lg font-bold">{dayOf(d, { day: "numeric" })}</span></button>)}</div>
              {slots.data && slots.data.slots.length === 0 && <p className="m-0 text-sm text-ink-2">{slots.data.open ? "No free time on this day. Try another day." : `${slots.data.reason ?? "Closed"}. Try another day.`}</p>}
              <div className="flex flex-wrap gap-2">{slots.data?.slots.map((s) => <button key={s.time} type="button" aria-pressed={slot === s.startsAt} onClick={() => setSlot(s.startsAt)} className={`min-h-11 ${chip(slot === s.startsAt)}`}>{s.time}</button>)}</div></section>
          )}
          {step >= 3 && (
            <section className="flex flex-col gap-3"><h2 className="m-0 text-[15px] font-[650]">3. Your details</h2>
              {([["name", "Your name", "text"], ["phone", "Mobile number", "tel"], ["plate", "Vehicle number (optional)", "text"]] as const).map(([k, l, t]) => <label key={k} className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">{l}<input required={k !== "plate"} type={t} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="h-11 rounded-[10px] border border-line-strong bg-white px-3 text-base font-normal text-ink" /></label>)}</section>
          )}
          <ErrorNote error={book.error} />
          <button type="submit" disabled={!svc || (step >= 2 && !slot) || book.isPending} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-5 text-[15px] font-semibold text-white disabled:opacity-50">{step < 3 ? "Continue" : book.isPending ? "Booking…" : "Book now"}</button>
        </form>
      )}
    </main>
  );
}
