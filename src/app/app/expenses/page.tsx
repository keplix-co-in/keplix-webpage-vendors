"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PaidFrom } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, monthStartIST, todayIST } from "@/lib/dates";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { ErrorNote, Loading, Money } from "@/components/ui";
import { Btn, FIELD_INPUT, FIELD_LABEL, HINT, LField, NoAccess, Page, Section, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock } from "@/components/work";

const GRID = "grid-cols-[minmax(0,.8fr)_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,.8fr)_minmax(0,.9fr)_32px]";
const PAY: [PaidFrom, string][] = [["cash", "Cash drawer"], ["upi", "UPI"], ["bank", "Bank"], ["owner", "Owner’s pocket"]];
const pill = (on: boolean) => `min-h-11 cursor-pointer rounded-full border px-4 text-sm font-semibold ${on ? "border-accent bg-[#fff0e6] text-accent-dark" : "border-line-strong bg-white text-ink"}`;

export default function Expenses() {
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const allowed = can("expenses.view");
  const [from] = useState(monthStartIST()); const to = todayIST();
  const cats = useQuery({ queryKey: ["expense-categories"], queryFn: api.expenseCategories, enabled: allowed });
  const list = useQuery({ queryKey: ["expenses", from, to], queryFn: () => api.expenses({ from, to }), enabled: allowed });
  const [f, setF] = useState({ categoryId: "", amount: "", paidFrom: "cash" as PaidFrom, paidTo: "", note: "", date: todayIST(), newCat: "" });
  const refresh = () => { for (const k of ["expenses", "cash", "daybook"]) void qc.invalidateQueries({ queryKey: [k] }); };
  const add = useMutation({
    mutationFn: () => api.addExpense({ categoryId: f.categoryId, amountPaise: rupeesToPaise(f.amount) ?? 0, paidFrom: f.paidFrom, date: f.date, ...(f.paidTo ? { paidTo: f.paidTo } : {}), ...(f.note ? { note: f.note } : {}) }),
    onSuccess: () => { setF({ ...f, amount: "", paidTo: "", note: "" }); refresh(); },
  });
  const addCat = useMutation({ mutationFn: () => api.addExpenseCategory(f.newCat), onSuccess: (c) => { setF({ ...f, newCat: "", categoryId: c.id }); void qc.invalidateQueries({ queryKey: ["expense-categories"] }); } });
  const del = useMutation({ mutationFn: api.deleteExpense, onSuccess: refresh });
  if (!allowed) return <Page><NoAccess need="Expenses" role={me?.role.name} person={me?.user.name} /></Page>;
  const rows = list.data?.expenses ?? [];
  const byCat = Object.values(rows.reduce<Record<string, { k: string; v: number }>>((m, e) => { const k = e.category?.name ?? "Other"; (m[k] ??= { k, v: 0 }).v += e.amountPaise; return m; }, {})).sort((a, b) => b.v - a.v);
  const max = byCat[0]?.v ?? 1;
  const monthLabel = new Date(`${from}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" });

  return (
    <Page>
      <TitleBlock title="Expenses" subtitle="Write down every rupee that leaves the garage, so the daily hisab always matches." />
      <div className="flex flex-wrap items-start gap-5">
        {can("expenses.create") && (
          <section aria-labelledby="add-h" className="flex min-w-0 flex-[1_1_480px] flex-col gap-4 rounded-2xl border border-line bg-white p-5">
            <h2 id="add-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Add expense</h2>
            <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
              <div role="group" aria-label="What was it for?" className="flex flex-col gap-2"><span className={FIELD_LABEL}>What was it for?</span>
                <div className="flex flex-wrap gap-2">{cats.data?.map((c) => <button key={c.id} type="button" aria-pressed={f.categoryId === c.id} onClick={() => setF({ ...f, categoryId: c.id })} className={pill(f.categoryId === c.id)}>{c.name}</button>)}</div>
                <div className="flex flex-wrap items-end gap-2"><input aria-label="New category" placeholder="New category" value={f.newCat} onChange={(e) => setF({ ...f, newCat: e.target.value })} className={`${FIELD_INPUT} max-w-60`} /><button type="button" className="min-h-11 rounded-[10px] border border-line-strong bg-white px-3.5 text-sm font-semibold disabled:opacity-50" disabled={addCat.isPending || !f.newCat} onClick={() => addCat.mutate()}>Add category</button></div></div>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
                <LField id="exp-amt" label="Amount (₹)" hint="Total paid, with GST if any."><input id="exp-amt" required inputMode="decimal" placeholder="0" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} className={FIELD_INPUT} /></LField>
                <LField id="exp-note" label="Note"><input id="exp-note" placeholder="e.g. Brake cleaner, 6 cans" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} className={FIELD_INPUT} /></LField>
                <LField id="exp-to" label="Paid to"><input id="exp-to" placeholder="Shop or person" value={f.paidTo} onChange={(e) => setF({ ...f, paidTo: e.target.value })} className={FIELD_INPUT} /></LField>
                <LField id="exp-date" label="Date"><input id="exp-date" type="date" max={to} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={FIELD_INPUT} /></LField>
              </div>
              <div role="group" aria-label="Paid by" className="flex flex-col gap-2"><span className={FIELD_LABEL}>Paid by</span>
                <div className="flex flex-wrap gap-2">{PAY.map(([v, l]) => <button key={v} type="button" aria-pressed={f.paidFrom === v} onClick={() => setF({ ...f, paidFrom: v })} className={pill(f.paidFrom === v)}>{l}</button>)}</div>
                <span className={HINT}>Cash comes out of the drawer in the daily hisab. UPI and bank do not.</span></div>
              <ErrorNote error={add.error ?? addCat.error} />
              <div><Btn type="submit" disabled={add.isPending || !f.categoryId}>{add.isPending ? "Saving…" : "Save expense"}</Btn></div>
            </form>
          </section>
        )}
        <Section id="cat-h" title="This month, by category" aside={<span className="font-normal text-muted">{monthLabel} to today</span>} className="flex-[1_1_320px]">
          <span className="font-heading text-[32px] font-bold tabular-nums">{formatPaise(list.data?.totalPaise)}</span>
          {byCat.map((b) => (
            <div key={b.k} className="flex flex-col gap-1"><div className="flex justify-between text-sm"><span>{b.k}</span><span className="tabular-nums">{formatPaise(b.v)}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#f2efe8]"><div className="h-full rounded-full bg-accent" style={{ width: `${(b.v / max) * 100}%` }} /></div></div>
          ))}
          {byCat.length === 0 && !list.isLoading && <p className="m-0 text-sm text-ink-2">No expenses this month.</p>}
        </Section>
      </div>
      {list.isLoading && <Loading />}<ErrorNote error={list.error ?? del.error} />
      <section className="flex flex-col gap-3"><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Recent expenses</h2>
        <TableShell label="Expense list" minW={720}>
          <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Date</span><span role="columnheader">What</span><span role="columnheader">Category</span><span role="columnheader">Paid by</span><span role="columnheader" className="text-right">Amount</span><span role="columnheader"><span className="sr-only">Delete</span></span></div>
          {rows.map((e) => (
            <div role="row" key={e.id} className={`${TABLE_ROW} ${GRID} text-[15px]`}>
              <span role="cell" className="text-ink-2">{fmtDate(e.date)}</span><span role="cell" className="text-ink-2">{[e.paidTo, e.note].filter(Boolean).join(" · ") || "—"}</span>
              <span role="cell" className="font-semibold">{e.category?.name ?? "—"}</span><span role="cell" className="text-sm uppercase">{e.paidFrom}</span>
              <span role="cell" className="text-right font-[650] tabular-nums"><Money paise={e.amountPaise} /></span>
              <span role="cell">{can("expenses.create") && e.date.slice(0, 10) === todayIST() && <button type="button" aria-label={`Delete expense ${e.category?.name ?? ""}`} className="min-h-8 min-w-8 text-bad" onClick={() => { if (window.confirm("Delete this expense?")) del.mutate(e.id); }}>×</button>}</span>
            </div>
          ))}
          {rows.length === 0 && !list.isLoading && <div className="px-4 py-6 text-center text-sm text-ink-2">No expenses this month.</div>}
        </TableShell>
      </section>
    </Page>
  );
}
