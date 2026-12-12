"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, ASIDE_CARD, FIELD_INPUT, FIELD_LABEL, FORM_ASIDE, FORM_COLS, FORM_MAIN, FOOT_NOTE, FormSection, HINT, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, btnClass } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDay, waLink } from "@/lib/moneyUi";

const GRID = "grid-cols-[28px_minmax(0,1.3fr)_minmax(0,.8fr)_minmax(0,.7fr)_minmax(0,1.2fr)]";
const ago = (iso: string | null) => { if (!iso) return "Not reminded yet"; const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000); return d <= 0 ? "Last reminder today" : d < 14 ? `Last reminder ${d} day${d === 1 ? "" : "s"} ago` : `Last reminder ${new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`; };

export default function UdhaarReminders() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("udhaar.view"); const manage = can("udhaar.manage");
  const list = useQuery({ queryKey: ["udhaar", "page"], queryFn: () => api.udhaarPage(), enabled: allowed });
  const hist = useQuery({ queryKey: ["udhaar", "reminders"], queryFn: () => api.reminderHistory(), enabled: allowed });
  const [picked, setPicked] = useState<Record<string, boolean>>({}); const [when, setWhen] = useState<"now" | "later">("now");
  const [sent, setSent] = useState<{ id: string; name: string; link: string }[] | null>(null);
  const rows = list.data?.customers ?? [];
  const sel = (id: string, age: number) => picked[id] ?? age >= 7;
  const chosen = useMemo(() => rows.filter((r) => sel(r.customer.id, r.ageDays)), [rows, picked]); // eslint-disable-line react-hooks/exhaustive-deps
  const owedChosen = chosen.reduce((s, r) => s + r.balancePaise, 0);
  const first = chosen[0] ?? rows[0];
  const send = useMutation({
    mutationFn: async () => { await api.remindMany(chosen.map((c) => c.customer.id)); return chosen.map((c) => ({ id: c.customer.id, name: c.customer.name, link: waLink(c.customer.phone, `Hello ${c.customer.name} ji, this is ${me?.garage.name ?? "the garage"}. ${formatPaise(c.balancePaise)} is pending${c.vehicleNote ? ` for your ${c.vehicleNote} bill` : ""} (${c.ageDays} days). Thank you.`) })); },
    onSuccess: (r) => { setSent(r); void qc.invalidateQueries({ queryKey: ["udhaar"] }); },
  });
  if (!allowed) return <Page><NoAccess need="Send udhaar reminders" role={me?.role.name} person={me?.user.name} /></Page>;
  const used = (hist.data ?? []).length;
  const nm = first?.customer.name.split(" ")[0] ?? "Sanjay";
  return (
    <Page>
      <TitleBlock title="Send reminders" subtitle="Pick who to remind, check the message, and send it on WhatsApp. Polite words, with a link to pay."><ALink href="/app/udhaar">Back to udhaar</ALink></TitleBlock>
      {sent && <div role="status" className="flex flex-col gap-2 rounded-xl bg-[#d8f3e1] px-4 py-3 text-[#135c32]"><b>Sent to {sent.length} customer{sent.length === 1 ? "" : "s"} on WhatsApp.</b><span className="text-sm">{used} reminders logged. Next auto reminder: Monday 10 am.</span><span className="flex flex-wrap gap-2">{sent.map((s) => <a key={s.id} href={s.link} target="_blank" rel="noreferrer" className="font-semibold">Open WhatsApp for {s.name}</a>)}</span></div>}
      <div className={FORM_COLS}>
        <div className={FORM_MAIN}>
          <FormSection title="1. Who to remind">
            <div className="flex items-center justify-between"><span className="text-sm font-semibold">{chosen.length} selected · {formatPaise(owedChosen)}</span></div>
            {list.isLoading && <Loading />}<ErrorNote error={list.error ?? send.error} />
            <TableShell label="Customers who owe money" minW={640}>
              <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span /><span role="columnheader">Customer</span><span role="columnheader" className="text-right">Owes</span><span role="columnheader">Since</span><span role="columnheader">History</span></div>
              {rows.map((r) => <label key={r.customer.id} role="row" className={`${TABLE_ROW} ${GRID} cursor-pointer`}>
                <input type="checkbox" className="size-5" checked={sel(r.customer.id, r.ageDays)} onChange={(e) => setPicked({ ...picked, [r.customer.id]: e.target.checked })} />
                <span role="cell" className="font-semibold">{r.customer.name}</span><span role="cell" className="text-right font-semibold tabular-nums">{formatPaise(r.balancePaise)}</span><span role="cell">{r.ageDays} days</span><span role="cell" className="text-sm text-ink-2">{ago(r.lastReminderAt)}</span>
              </label>)}
              {!list.isLoading && rows.length === 0 && <div className="px-4 py-8 text-center text-ink-2">No udhaar. Nice.</div>}
            </TableShell>
            <p className={FOOT_NOTE}>Total owed is {formatPaise(list.data?.totalPaise ?? 0)} across {rows.length} customers.{rows.filter((r) => !sel(r.customer.id, r.ageDays)).length > 0 ? ` ${rows.filter((r) => !sel(r.customer.id, r.ageDays))[0]!.customer.name} is only ${rows.filter((r) => !sel(r.customer.id, r.ageDays))[0]!.ageDays} days old, so they are left out for now.` : ""}</p>
          </FormSection>
          <FormSection title="2. Message preview">
            <div className="flex flex-col gap-3 text-[15px]">
              <div className="rounded-xl bg-[#f2efe8] px-4 py-3" lang="hi">नमस्ते {nm} जी, {me?.garage.name ?? "गैराज"} से। आपके {first?.vehicleNote ?? "वाहन"} के बिल का {formatPaise(first?.balancePaise ?? 0)} बाकी है ({first?.ageDays ?? 0} दिन)। यहाँ से UPI से चुका सकते हैं: [PAY LINK]। धन्यवाद।</div>
              <div className="rounded-xl bg-[#f2efe8] px-4 py-3">Hello {nm} ji, this is {me?.garage.name ?? "your garage"}. {formatPaise(first?.balancePaise ?? 0)} is pending for your {first?.vehicleNote ?? "vehicle"} bill ({first?.ageDays ?? 0} days). You can pay by UPI here: [PAY LINK]. Thank you.</div>
              <span className={HINT}>Each customer gets their own name and amount. Language follows what the customer prefers.</span>
            </div>
          </FormSection>
          <FormSection title="3. When to send">
            <div className="flex flex-col gap-1.5"><label htmlFor="rm-when" className={FIELD_LABEL}>Time</label>
              <select id="rm-when" value={when} onChange={(e) => setWhen(e.target.value as "now" | "later")} className={FIELD_INPUT}><option value="now">Send now</option><option value="later">Schedule for tomorrow, 10 am</option></select>
              <span className={HINT}>Reminders go out only between 10 am and 7 pm, never on Sunday.</span></div>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" className={btnClass("primary")} disabled={!manage || send.isPending || chosen.length === 0 || when === "later"} onClick={() => send.mutate()}>Send {chosen.length} reminder{chosen.length === 1 ? "" : "s"} now</button>
              <button type="button" className={btnClass("secondary")} disabled title="Scheduled sending needs the WhatsApp service to be connected">Schedule instead</button>
            </div>
            <span className={HINT}>Uses {chosen.length} of your 800 WhatsApp messages this month ({used} used).</span>
          </FormSection>
          <TableShell label="Reminder history" minW={640}>
            <div className="border-b border-line px-4 py-3"><h2 className="m-0 font-sans text-[17px] font-[650]">Reminder history</h2><span className={HINT}>Read and paid after</span></div>
            <div role="row" className={`${TABLE_HEAD} grid-cols-[minmax(0,1.2fr)_minmax(0,.7fr)_minmax(0,.7fr)_minmax(0,1.4fr)]`}><span role="columnheader">Customer</span><span role="columnheader">Sent</span><span role="columnheader">Status</span><span role="columnheader">After the reminder</span></div>
            {(hist.data ?? []).map((h, i) => <div role="row" key={i} className={`${TABLE_ROW} grid-cols-[minmax(0,1.2fr)_minmax(0,.7fr)_minmax(0,.7fr)_minmax(0,1.4fr)]`}><span role="cell" className="font-semibold">{h.name}</span><span role="cell">{fmtDay(h.at.slice(0, 10))}</span><span role="cell">{h.channel === "call" ? "Call" : "Sent"}</span><span role="cell">{h.paidAfter ? `Paid ${formatPaise(h.paidAfter.amountPaise)} on ${fmtDay(h.paidAfter.at.slice(0, 10))} (${h.paidAfter.method})` : "Not paid yet"}</span></div>)}
            {(hist.data ?? []).length === 0 && <div className="px-4 py-6 text-center text-ink-2">No reminders sent yet.</div>}
          </TableShell>
        </div>
        <aside className={FORM_ASIDE}>
          <section className={ASIDE_CARD}>
            <h2 className="m-0 font-sans text-[17px] font-[650]">Auto reminders</h2>
            <b className="text-[#135c32]">{list.data?.settings.schedule.first === false ? "Off" : "On"}</b>
            <span className="text-sm text-ink-2">First reminder 3 days after the bill. Then every 7 days. Stops after 4, then the name shows red for you to call. Sent 10 am to 7 pm, never on Sunday.</span>
            <Link href="/app/udhaar/rules" className="font-semibold">Change the rules</Link>
            {rows[0] && <><span className="text-ink-2">·</span><Link href={`/app/udhaar/${rows[0].customer.id}`} className="font-semibold">Open a ledger</Link></>}
          </section>
          <span className={HINT}>Owner, Manager and Accountant can remind. Mechanics have no access to udhaar.</span>
        </aside>
      </div>
    </Page>
  );
}
