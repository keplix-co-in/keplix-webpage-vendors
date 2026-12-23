"use client";
import { useT, tk } from "@/lib/i18n";
import { useMemo, useState } from "react";
import Link from "next/link";
import qrcode from "qrcode-generator";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiE, type BookingSettings } from "@/lib/groupE";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, FIELD_INPUT, NoAccess, Page, TitleBlock } from "@/components/work";
import { Toggle } from "@/components/work/Toggle";

const DAYS = [tk("Mon"), tk("Tue"), tk("Wed"), tk("Thu"), tk("Fri"), tk("Sat"), tk("Sun")];
const Card = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section aria-labelledby={id} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5"><h2 id={id} className="m-0 font-sans text-[17px] font-[650] tracking-normal">{title}</h2>{children}</section>
);
const hint = "text-[13px] text-muted";

function Num({ id, label, note, value, min, onSave, disabled }: { id: string; label: string; note: string; value: number; min: number; onSave: (n: number) => void; disabled: boolean }) {
  const [v, setV] = useState(String(value));
  return (
    <div className="flex flex-col gap-1.5"><label htmlFor={id} className="text-[13px] font-semibold text-ink-2">{label}</label>
      <input id={id} inputMode="numeric" disabled={disabled} value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ""))} onBlur={() => { const n = Number(v); if (v && n >= min && n !== value) onSave(n); else setV(String(value)); }} className={FIELD_INPUT} />
      <span className={hint}>{note}</span></div>
  );
}
function Time({ label, value, onSave, disabled }: { label: string; value: string; onSave: (t: string) => void; disabled: boolean }) {
  const [v, setV] = useState(value);
  return <input aria-label={label} type="time" disabled={disabled} value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v && v !== value && onSave(v)} className="order-3 h-11 w-full min-w-0 box-border rounded-[10px] border sm:order-none border-line-strong bg-white px-3 text-[15px] disabled:opacity-60" />;
}

export default function BookingSettingsPage() {
  const tr = useT();
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["booking"], queryFn: apiE.booking, enabled: allowed });
  const save = useMutation({ mutationFn: (b: Partial<BookingSettings>) => apiE.saveBooking(b), onSuccess: () => qc.invalidateQueries({ queryKey: ["booking"] }) });
  // the services come from Services & prices; without any there, the built-in starter names are switched here
  const names = useQuery({ queryKey: ["service-names"], queryFn: api.serviceNames, enabled: allowed });
  const online = useMutation({ mutationFn: ({ id, on }: { id: string; on: boolean }) => api.saveService(id, { showOnBooking: on }), onSuccess: () => qc.invalidateQueries({ queryKey: ["service-names"] }) });
  const [hol, setHol] = useState({ date: "", label: "" });
  const link = q.data ? `${typeof window === "undefined" ? "" : window.location.host}/book/${q.data.garage.slug}` : "";
  const qrSvg = useMemo(() => { if (!link) return ""; const qr = qrcode(0, "M"); qr.addData(`https://${link}`); qr.make(); return qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }, [link]);
  if (!allowed) return <Page><NoAccess need={tr("Change online booking")} role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorNote error={q.error ?? new Error(tr("Could not load"))} />;
  const { settings: s, garage, canEdit } = q.data;
  const dis = !canEdit || !s.enabled;
  const set = (b: Partial<BookingSettings>) => save.mutate(b);
  const fromCatalogue = !!names.data?.fromCatalogue;
  const services = names.data?.services ?? [];
  const toggle = (i: number, id: string | null, on: boolean) => {
    if (fromCatalogue) online.mutate({ id: id!, on });
    else save.mutate({ services: s.services.map((y, j) => (j === i ? { ...y, online: on } : y)) }, { onSuccess: () => void qc.invalidateQueries({ queryKey: ["service-names"] }) });
  };
  const download = () => { const url = URL.createObjectURL(new Blob([qrSvg], { type: "image/svg+xml" })); const a = document.createElement("a"); a.href = url; a.download = `${garage.slug}-booking-qr.svg`; a.click(); URL.revokeObjectURL(url); };
  return (
    <Page>
      <Link href="/app/appointments" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 no-underline"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg>{tr("Appointments")}</Link>
      <TitleBlock title={tr("Online booking")} subtitle={tr("Customers book a slot from a link or QR code. You decide what they can book and when.")}>
        <span className="text-[13px] text-muted" aria-live="polite">{save.isPending ? tr("Saving…") : tr("Changes save as you make them.")}</span>
      </TitleBlock>
      {!canEdit && <div className="rounded-xl bg-[#f2efe8] px-4 py-3 text-sm font-semibold text-ink-2">{tr("View only. Only the Owner can change online booking.")}</div>}
      <ErrorNote error={save.error ?? online.error ?? names.error} />
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Card id="b1" title={tr("Booking link")}>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line-soft bg-paper p-3"><span className="flex flex-col text-sm font-semibold">{tr("Accept online bookings")}<span className="text-[13px] font-normal text-muted">{s.enabled ? tr("Link is live. Customers can pick from the services below.") : tr("Link shows \"Booking is closed. Please call the garage.\"")}</span></span><Toggle on={s.enabled} disabled={!canEdit} onChange={(v) => set({ enabled: v })} label={tr("Accept online bookings")} /></div>
            <div className={`flex flex-wrap items-center gap-5 ${s.enabled ? "" : "opacity-45"}`}>
              <div role="img" aria-label={tr("QR code for the booking link")} className="size-[132px] flex-none rounded-xl border border-line bg-white p-2" dangerouslySetInnerHTML={{ __html: qrSvg }} />
              <div className="flex min-w-[240px] flex-1 flex-col gap-1.5"><label htmlFor="b-link" className="text-[13px] font-semibold text-ink-2">{tr("Your link")}</label><input id="b-link" readOnly value={link} className={FIELD_INPUT} /><span className={hint}>{tr("The customer booking page opens at this address when it goes live.")}</span>
                <div className="flex flex-wrap gap-2"><Btn kind="secondary" onClick={() => void navigator.clipboard?.writeText(`https://${link}`)}>{tr("Copy link")}</Btn><a href={`https://wa.me/?text=${encodeURIComponent(`Book a service at ${garage.name}: https://${link}`)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink no-underline">{tr("Share on WhatsApp")}</a><Btn kind="secondary" onClick={download}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3v12M7 10l5 5 5-5M4 21h16" /></svg>{tr("Download QR")}</Btn></div></div>
            </div>
          </Card>
          <div className={`flex flex-col gap-5 ${s.enabled ? "" : "opacity-45"}`}>
            <Card id="b2" title={tr("What customers can book")}>
              <div role="table" aria-label={tr("Bookable services")} className="flex flex-col">
                <div role="row" className="grid grid-cols-[minmax(0,1.6fr)_90px_90px] gap-3 px-1 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2"><span role="columnheader">{tr("Service")}</span><span role="columnheader">{tr("Time")}</span><span role="columnheader">{tr("Online")}</span></div>
                {services.map((x, i) => (
                  <div key={x.name} role="row" className="grid grid-cols-[minmax(0,1.6fr)_90px_90px] items-center gap-3 border-t border-[#f0ece4] px-1 py-2.5 text-[15px]"><span role="cell" className="font-semibold">{x.name}</span><span role="cell" className="text-ink-2">{x.time}</span><span role="cell"><Toggle on={x.online} disabled={dis || online.isPending || (fromCatalogue && !can("stock.edit"))} onChange={(v) => toggle(i, x.id, v)} label={tr("Allow online booking for {a}", { a: x.name })} /></span></div>
                ))}
              </div>
              <p className="m-0 text-[13px] text-muted">{fromCatalogue ? tr("These come from Services & prices. Customers see the names, never the prices.") : tr("These are starter names. Add your own services and they replace this list.")}</p>
              {can("stock.edit") && <Link href="/app/catalogue?add=1" className="self-start text-sm font-semibold">{tr("Add service")}</Link>}
            </Card>
            <Card id="b3" title={tr("Slots and capacity")}>
              <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))]">
                <div className="flex flex-col gap-1.5"><label htmlFor="b-len" className="text-[13px] font-semibold text-ink-2">{tr("Slot length")}</label>
                  <select id="b-len" disabled={dis} value={s.slotMinutes} onChange={(e) => set({ slotMinutes: Number(e.target.value) })} className={FIELD_INPUT}>{[[30, tr("30 minutes")], [60, tr("1 hour")], [90, tr("90 minutes")], [120, tr("2 hours")]].map(([m, l]) => <option key={m} value={m}>{l}</option>)}</select><span className={hint}>{tr("Time one car is expected to take.")}</span></div>
                <Num id="b-cap" label={tr("Cars per slot")} note={tr("How many cars you can take at the same time.")} value={s.carsPerSlot} min={1} disabled={dis} onSave={(n) => set({ carsPerSlot: n })} />
                <Num id="b-adv" label={tr("Book up to")} note={tr("Days ahead a customer can pick a slot.")} value={s.advanceDays} min={1} disabled={dis} onSave={(n) => set({ advanceDays: n })} />
                <Num id="b-min" label={tr("Shortest notice")} note={tr("Hours before the slot. Stops last-minute bookings.")} value={s.noticeHours} min={0} disabled={dis} onSave={(n) => set({ noticeHours: n })} />
              </div>
              <fieldset className="m-0 flex flex-col gap-2 border-0 p-0"><legend className="pb-1.5 text-[13px] font-semibold text-ink-2">{tr("When a booking comes in")}</legend>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-2.5">
                {[[true, tr("Confirm automatically"), tr("Slot is held and WhatsApp confirmation goes out at once.")], [false, tr("I confirm each one"), tr("You get a notification and press Confirm.")]].map(([v, t, n]) => (
                  <label key={String(v)} className={`flex items-start gap-2.5 rounded-xl p-3 text-sm ${s.autoConfirm === v ? "border-2 border-accent bg-[#fff0e6]" : "border border-line-strong"}`}><input type="radio" name="b-auto" disabled={dis} checked={s.autoConfirm === v} onChange={() => set({ autoConfirm: v as boolean })} /><span><strong>{t as string}</strong><br />{n as string}</span></label>
                ))}
                </div>
              </fieldset>
            </Card>
            <Card id="b4" title={tr("Working hours")}>
              <div className="flex max-w-[520px] flex-col gap-2.5">
                {DAYS.map((d, i) => { const h = s.hours[i]; const upd = (v: { open: string; close: string } | null) => set({ hours: s.hours.map((x, j) => (j === i ? v : x)) }); return (
                  <div key={d} className="grid grid-cols-2 items-center gap-2.5 sm:grid-cols-[56px_1fr_1fr_70px]">
                    <span className="order-1 text-sm font-[650] sm:order-none">{tr(d)}</span>
                    <Time key={`o${h?.open}-${h?.close}`} label={tr("{a} opens", { a: tr(d) })} disabled={dis || !h} value={h?.open ?? ""} onSave={(t) => upd({ open: t, close: h!.close })} />
                    <Time key={`c${h?.open}-${h?.close}`} label={tr("{a} closes", { a: tr(d) })} disabled={dis || !h} value={h?.close ?? ""} onSave={(t) => upd({ open: h!.open, close: t })} />
                    <span className="order-2 text-right sm:order-none sm:text-left"><button type="button" disabled={dis} onClick={() => upd(h ? null : { open: "09:00", close: "19:00" })} className={`rounded-full px-2.5 py-[3px] text-xs font-[650] disabled:opacity-60 ${h ? "bg-[#d8f3e1] text-[#135c32]" : "bg-[#efece5] text-[#4a443b]"}`}>{h ? tr("Open") : tr("Closed")}</button></span>
                  </div>
                ); })}
              </div>
              <p className="m-0 text-[13px] text-muted">{tr("No slots are offered on a closed day.")}</p>
            </Card>
            <Card id="b5" title={tr("Holidays")}>
              <ul className="m-0 flex list-none flex-col p-0">
                {s.holidays.map((h) => (
                  <li key={h.date} className="flex items-center justify-between gap-3 border-t border-[#f0ece4] py-2 text-[15px] first:border-t-0"><span><strong>{new Date(`${h.date}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" })}</strong> · {h.label || tr("Closed")}{tr(", closed")}</span><button type="button" disabled={dis} aria-label={tr("Remove {a}", { a: h.label || h.date })} onClick={() => set({ holidays: s.holidays.filter((x) => x.date !== h.date) })} className="text-sm font-semibold text-bad disabled:opacity-50">{tr("Remove")}</button></li>
                ))}
                {s.holidays.length === 0 && <li className="text-sm text-ink-2">{tr("No closed days added.")}</li>}
              </ul>
              <form className="flex flex-wrap items-end gap-2.5" onSubmit={(e) => { e.preventDefault(); if (hol.date && !s.holidays.some((x) => x.date === hol.date)) { set({ holidays: [...s.holidays, { date: hol.date, label: hol.label }].sort((a, b) => a.date.localeCompare(b.date)) }); setHol({ date: "", label: "" }); } }}>
                <div className="flex min-w-[170px] flex-col gap-1.5"><label htmlFor="b-hol" className="text-[13px] font-semibold text-ink-2">{tr("Add a closed day")}</label><input id="b-hol" type="date" disabled={dis} value={hol.date} onChange={(e) => setHol({ ...hol, date: e.target.value })} className={FIELD_INPUT} /></div>
                <div className="flex min-w-[170px] flex-col gap-1.5"><label htmlFor="b-hol-l" className="text-[13px] font-semibold text-ink-2">{tr("Reason")}</label><input id="b-hol-l" disabled={dis} value={hol.label} onChange={(e) => setHol({ ...hol, label: e.target.value })} placeholder={tr("Diwali")} className={FIELD_INPUT} /></div>
                <Btn type="submit" kind="secondary" disabled={dis || !hol.date}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>{tr("Add day")}</Btn>
              </form>
            </Card>
          </div>
        </div>
        <aside aria-labelledby="pv-h" className="sticky top-4 flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
          <h2 id="pv-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("What the customer sees")}</h2>
          <div className={`flex w-full max-w-[300px] flex-col self-center overflow-hidden rounded-[20px] border border-line-strong bg-paper`}>
            <div className="flex items-center gap-2.5 bg-[#16130e] px-4 py-3.5 text-[#ede8df]"><span aria-hidden className="grid size-[34px] place-items-center rounded-[9px] bg-accent font-heading font-bold text-white">{garage.name.slice(0, 1)}</span><span className="flex flex-col"><span className="text-[15px] font-[650]">{garage.name}</span><span className="text-xs text-[#b3ab9e]">{garage.city}</span></span></div>
            <div className="flex flex-col gap-2.5 px-4 py-3.5">
              {s.enabled ? (<>
                <span className="text-base font-[650]">{tr("Book a service")}</span><span className="text-[13px] text-ink-2">{tr("1. Pick a service")}</span>
                <div className="flex flex-wrap gap-1.5">{services.filter((x) => x.online).slice(0, 3).map((x, i) => <span key={x.name} className={`rounded-full px-2.5 py-1.5 text-[13px] ${i === 0 ? "border border-accent bg-[#fff0e6] font-semibold text-[#9a3412]" : "border border-line-strong bg-white"}`}>{x.name}</span>)}</div>
                <span className="text-[13px] text-ink-2">{tr("2. Pick a day and time")}</span>
                <div className="grid grid-cols-3 gap-1.5">{["09:00", "10:30", "12:00"].map((t, i) => <span key={t} className={`rounded-[10px] px-1 py-2 text-center text-[13px] ${i === 1 ? "border-2 border-accent bg-[#fff0e6] font-semibold" : "border border-line-strong bg-white"}`}>{t}</span>)}</div>
                <span className="flex min-h-11 items-center justify-center rounded-xl bg-accent text-[15px] font-semibold text-white">{tr("Continue")}</span>
              </>) : <span className="text-sm text-ink-2">{tr("Booking is closed. Please call the garage.")}</span>}
            </div>
          </div>
          <a href={`/book/${garage.slug}`} target="_blank" rel="noreferrer" className="self-center text-sm font-semibold">{tr("Open the full customer page")}</a>
        </aside>
      </div>
      <p className="m-0 text-[13px] text-muted">{tr("Owner edits everything here. Manager can read it. Mechanics and Accountants do not open this page. Every change is written to the audit log.")}</p>
    </Page>
  );
}
