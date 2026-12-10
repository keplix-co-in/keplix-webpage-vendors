"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { fmtDate, fmtTime, monthIST, shiftMonth, todayIST } from "@/lib/dates";
import { rupeesToPaise } from "@/lib/money";
import { Button, Card, Empty, ErrorNote, Field, Input, Loading, Money, PageHeader } from "@/components/ui";

export default function Cash() {
  const can = useCan(); const qc = useQueryClient();
  const [date, setDate] = useState(todayIST()); const [month, setMonth] = useState(monthIST());
  const day = useQuery({ queryKey: ["cash", "day", date], queryFn: () => api.cashDay(date) });
  const book = useQuery({ queryKey: ["cash", "book", month], queryFn: () => api.cashBook(month) });
  const [counted, setCounted] = useState(""); const [note, setNote] = useState("");
  const close = useMutation({ mutationFn: () => api.closeCash({ date, countedPaise: rupeesToPaise(counted) ?? 0, ...(note ? { note } : {}) }), onSuccess: () => { setCounted(""); setNote(""); void qc.invalidateQueries({ queryKey: ["cash"] }); } });
  const d = day.data;
  return (
    <>
      <PageHeader title="Cash"><Link href={`/app/daybook?date=${date}`} className="inline-flex min-h-10 items-center rounded-lg border border-line bg-card px-4 text-sm font-semibold">Day book</Link></PageHeader>
      <div className="mb-3 max-w-xs"><Field label="Day"><Input type="date" max={todayIST()} value={date} onChange={(e) => setDate(e.target.value)} /></Field></div>
      {day.isLoading && <Loading />}<ErrorNote error={day.error}/>
      {d && (
        <Card className="mb-4">
          <dl className="grid gap-2 text-sm md:grid-cols-4">
            <div><dt className="text-xs text-muted">Opening</dt><dd><Money paise={d.openingPaise} /></dd></div>
            <div><dt className="text-xs text-muted">Cash in</dt><dd><Money paise={d.cashInPaise} className="text-ok" /></dd></div>
            <div><dt className="text-xs text-muted">Cash out</dt><dd><Money paise={d.cashOutPaise} className="text-bad" /></dd></div>
            <div><dt className="text-xs text-muted">Expected</dt><dd><Money paise={d.expectedPaise} className="font-bold" /></dd></div>
          </dl>
          <ul className="mt-3 divide-y divide-line text-sm">
            {d.movements.map((m) => (
              <li key={`${m.type}-${m.id}`} className="flex gap-3 py-2"><span className="w-14 text-xs text-muted">{fmtTime(m.at)}</span>
                <span className="flex-1">{m.label}{m.type === "expense" && <Link href="/app/expenses" className="ml-2 text-xs underline">Expenses</Link>}{m.type === "supplier_payment" && <Link href="/app/suppliers" className="ml-2 text-xs underline">Suppliers</Link>}</span>
                <Money paise={m.amountPaise} className={m.amountPaise < 0 ? "text-bad" : "text-ok"} /></li>
            ))}
          </ul>
          {d.closing ? (
            <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm" role="status">Closed: counted <Money paise={d.closing.countedPaise} /> · difference <Money paise={d.closing.differencePaise} className={d.closing.differencePaise === 0 ? "" : "font-bold text-bad"} />{d.closing.note ? ` · ${d.closing.note}` : ""}</p>
          ) : can("cash.close") ? (
            <form className="mt-3 grid gap-2 border-t border-line pt-3 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); close.mutate(); }}>
              <Field label="Cash counted (₹)"><Input required inputMode="decimal" value={counted} onChange={(e) => setCounted(e.target.value)} /></Field>
              <div className="md:col-span-2"><Field label="Note"><Input value={note} onChange={(e) => setNote(e.target.value)} /></Field></div>
              <div className="flex items-end"><Button type="submit" disabled={close.isPending}>Close day</Button></div>
              <div className="md:col-span-4"><ErrorNote error={close.error} /></div>
            </form>
          ) : <p className="mt-3 text-sm text-muted">Not closed yet.</p>}
        </Card>
      )}
      <h2 className="mb-2 mt-6 flex items-center gap-2 font-bold">Cash book
        <Button variant="ghost" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>‹</Button><span className="font-mono text-sm">{month}</span>
        <Button variant="ghost" aria-label="Next month" disabled={month >= monthIST()} onClick={() => setMonth(shiftMonth(month, 1))}>›</Button></h2>
      {book.data?.closings.length === 0 && <Empty>No closings this month.</Empty>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card text-sm">
        {book.data?.closings.map((c) => (
          <li key={c.date} className="flex flex-wrap items-center gap-3 p-3"><button className="w-28 text-left underline" onClick={() => setDate(c.date.slice(0, 10))}>{fmtDate(c.date)}</button>
            <span className="text-xs text-muted">expected</span><Money paise={c.expectedPaise} /><span className="text-xs text-muted">counted</span><Money paise={c.countedPaise} />
            <Money paise={c.differencePaise} className={c.differencePaise === 0 ? "ml-auto" : "ml-auto font-bold text-bad"} /></li>
        ))}
      </ul>
    </>
  );
}
