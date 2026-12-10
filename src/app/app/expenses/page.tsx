"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PaidFrom } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { fmtDate, monthStartIST, todayIST } from "@/lib/dates";
import { rupeesToPaise } from "@/lib/money";
import { Button, Card, Empty, ErrorNote, Field, Input, Loading, Money, PageHeader, Select } from "@/components/ui";

export default function Expenses() {
  const can = useCan(); const qc = useQueryClient();
  const [from, setFrom] = useState(monthStartIST()); const [to, setTo] = useState(todayIST());
  const cats = useQuery({ queryKey: ["expense-categories"], queryFn: api.expenseCategories });
  const list = useQuery({ queryKey: ["expenses", from, to], queryFn: () => api.expenses({ from, to }) });
  const [f, setF] = useState({ categoryId: "", amount: "", paidFrom: "cash" as PaidFrom, paidTo: "", note: "", date: todayIST(), newCat: "" });
  const refresh = () => { for (const k of ["expenses", "cash", "daybook"]) void qc.invalidateQueries({ queryKey: [k] }); };
  const add = useMutation({
    mutationFn: () => api.addExpense({ categoryId: f.categoryId, amountPaise: rupeesToPaise(f.amount) ?? 0, paidFrom: f.paidFrom, date: f.date, ...(f.paidTo ? { paidTo: f.paidTo } : {}), ...(f.note ? { note: f.note } : {}) }),
    onSuccess: () => { setF({ ...f, amount: "", paidTo: "", note: "" }); refresh(); },
  });
  const addCat = useMutation({ mutationFn: () => api.addExpenseCategory(f.newCat), onSuccess: (c) => { setF({ ...f, newCat: "", categoryId: c.id }); void qc.invalidateQueries({ queryKey: ["expense-categories"] }); } });
  const del = useMutation({ mutationFn: api.deleteExpense, onSuccess: refresh });
  const today = todayIST();
  return (
    <>
      <PageHeader title="Expenses" />
      {can("expenses.create") && (
        <Card className="mb-4">
          <form className="grid gap-2 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
            <Field label="Category"><Select required value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}><option value="">Choose…</option>{cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            <Field label="Amount (₹)"><Input required inputMode="decimal" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
            <Field label="Paid from"><Select value={f.paidFrom} onChange={(e) => setF({ ...f, paidFrom: e.target.value as PaidFrom })}><option value="cash">Cash drawer</option><option value="bank">Bank</option><option value="upi">UPI</option><option value="owner">Owner pocket</option></Select></Field>
            <Field label="Date"><Input type="date" max={today} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Paid to"><Input value={f.paidTo} onChange={(e) => setF({ ...f, paidTo: e.target.value })} /></Field>
            <div className="md:col-span-2"><Field label="Note"><Input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field></div>
            <div className="flex items-end"><Button type="submit" disabled={add.isPending}>Add expense</Button></div>
          </form>
          <form className="mt-3 flex flex-wrap items-end gap-2 border-t border-line pt-3" onSubmit={(e) => { e.preventDefault(); if (f.newCat) addCat.mutate(); }}>
            <Field label="New category"><Input value={f.newCat} onChange={(e) => setF({ ...f, newCat: e.target.value })} /></Field>
            <Button type="submit" variant="ghost" disabled={addCat.isPending || !f.newCat}>Add category</Button>
          </form>
          <ErrorNote error={add.error ?? addCat.error} />
        </Card>
      )}
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <Field label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        <div className="pb-2 text-sm font-bold">Total <Money paise={list.data?.totalPaise} /></div>
      </div>
      {list.isLoading && <Loading />}<ErrorNote error={list.error ?? del.error} />
      {list.data?.expenses.length === 0 && <Empty>No expenses in this range.</Empty>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card text-sm">
        {list.data?.expenses.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center gap-3 p-3">
            <span className="w-24 text-xs text-muted">{fmtDate(e.date)}</span><span className="font-medium">{e.category?.name ?? "—"}</span>
            <span className="flex-1 text-muted">{[e.paidTo, e.note].filter(Boolean).join(" · ")}</span>
            <span className="text-xs uppercase text-muted">{e.paidFrom}</span><Money paise={e.amountPaise} className="font-bold" />
            {can("expenses.create") && e.date.slice(0, 10) === today && <button aria-label={`Delete expense ${e.category?.name ?? ""}`} className="text-bad" onClick={() => { if (window.confirm("Delete this expense?")) del.mutate(e.id); }}>×</button>}
          </li>
        ))}
      </ul>
    </>
  );
}
