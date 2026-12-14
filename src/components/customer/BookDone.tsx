"use client";
import type { PublicBooked } from "@/lib/groupE";
import { Plate } from "@/components/work";
import { btnLine, callHref, card, fmtDay, fmtTimeIST, LinkFrame, mapsHref } from "@/components/customer/LinkFrame";

/** C-BookDone: the booking was sent. Reference, what and when, calendar file, map, how to change it. */
export function ics(b: PublicBooked) {
  const t = new Date(b.when); const end = new Date(+t + 3600_000);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//KEPLIX//Booking//EN", "BEGIN:VEVENT", `UID:${b.id}@keplix`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(t)}`, `DTEND:${f(end)}`, `SUMMARY:${b.service} at ${b.garage.name}`, `LOCATION:${(b.garage.address ?? b.garage.city ?? "").replace(/[,;\n]/g, " ")}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}

export function BookDone({ b, phone }: { b: PublicBooked; phone: string }) {
  const g = b.garage;
  const href = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics(b))}`;
  return (
    <LinkFrame garage={g}>
      <section role="status" className={card}>
        <h1 className="m-0 font-heading text-[22px] font-bold">{b.confirmed ? "You are booked" : "Booking requested"}</h1>
        <p className="m-0 text-[15px] text-ink-2">{b.confirmed ? "We will see you then." : "We will confirm on WhatsApp within 1 hour, in working hours."} Your request number is <b className="font-mono text-ink">{b.ref}</b>.</p>
      </section>
      <section className={card}>
        <div className="flex items-center justify-between gap-2"><span className="text-base font-bold">{b.service}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${b.confirmed ? "bg-[#d8f3e1] text-[#135c32]" : "bg-[#fdf0c8] text-[#7a4b05]"}`}>{b.confirmed ? "Confirmed" : "Waiting for garage"}</span></div>
        <span className="text-[15px]">{fmtDay(b.when, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}, {fmtTimeIST(b.when)}</span>
        <div className="flex flex-wrap items-center gap-2">{b.plate && <Plate plate={b.plate} size="sm" />}<span className="text-sm text-ink-2">{phone}</span></div>
        <a href={href} download={`booking-${b.ref}.ics`} className={btnLine}>Add to my calendar</a>
      </section>
      <section className={card}><h2 className="m-0 text-base font-[650]">Find us</h2><span className="text-sm text-ink-2">{g.address ?? g.city}</span>{mapsHref(g) && <a href={mapsHref(g)} className={btnLine}>Open in Maps</a>}</section>
      {callHref(g.phone) && <section className={card}><span className="text-sm text-ink-2">Need to change the time? Call the garage and quote {b.ref}.</span><a href={callHref(g.phone)} className={btnLine}>Call the garage</a></section>}
    </LinkFrame>
  );
}
