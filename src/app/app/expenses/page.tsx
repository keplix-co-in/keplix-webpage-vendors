"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PaidFrom } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { FIELD_INPUT, FIELD_LABEL, HINT, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, btnClass } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { fmtDate, todayIST } from "@/lib/dates";


const GRID = "grid-cols-[minmax(0,.7fr)_minmax(0,1.6fr)_minmax(0,1.1fr)_minmax(0,.8fr)_minmax(0,.9fr)_70px]";
const card = "flex flex-col gap-4 rounded-2xl border border-line bg-white p-5";
const h2 = "m-0 font-sans text-[17px] font-[650] tracking-normal";
const BY: { v: PaidFrom; label: string }[] = [{ v: "cash", label: "Cash" }, { v: "upi", label: "UPI" }];
const pill = (on: boolean) => `min-h-10 rounded-full border px-4 text-sm font-semibold ${on ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`;

export default function Expenses() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("expenses.view"); const create = can("expenses.create"); const owner = can("roles.manage");
  const [cat, setCat] = useState(""); const [amt, setAmt] = useState(""); const [note, setNote] = useState(""); const [by, setBy] = useState<PaidFrom>("cash"); const [msg, setMsg] = useState("");
  const [photo, setPhoto] = useState("");
  const cats = useQuery({ queryKey: ["expense-categories"], queryFn: () => api.expenseCategories(), enabled: allowed });
  const list = useQuery({ queryKey: ["expenses", "list"], queryFn: () => api.expenses(), enabled: allowed });
  const reqs = useQuery({ queryKey: ["expenses", "requests"], queryFn: () => api.expenseRequests(), enabled: allowed });
  const catId = cat || cats.data?.[0]?.id || "";
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["expenses"] }); void qc.invalidateQueries({ queryKey: ["cash"] }); void qc.invalidateQueries({ queryKey: ["daybook"] }); };
  const add = useMutation({
    mutationFn: () => api.addExpenseFull({ categoryId: catId, amountPaise: rupeesToPaise(amt) ?? 0, paidFrom: by, note: note.trim() || undefined }),
    onSuccess: (r) => { setAmt(""); setNote(""); setMsg(r.pendingApproval ? "Sent to the owner for approval. It counts once they say yes." : "Expense saved."); refresh(); },
  });
  const decide = useMutation({ mutationFn: (a: { id: string; ok: boolean }) => api.decideExpense(a.id, a.ok), onSuccess: refresh });
  if (!allowed) return <Page><NoAccess need="Expenses" role={me?.role.name} person={me?.user.name} /></Page>;
  const d = list.data; const m = d?.month;
  const catName = (id: string) => cats.data?.find((c) => c.id === id)?.name ?? "Other";
  const max = Math.max(1, ...(m?.byCategory ?? []).map((c) => c.amountPaise));
  const today = todayIST();
  const when = (iso: string) => (iso.slice(0, 10) === today ? "Today" : fmtDate(iso).replace(/ \d{4}$/, ""));
  return (
    <Page>
      <TitleBlock title="Expenses" subtitle="Write down every rupee that leaves the garage, so the daily hisab always matches." />
      <div className="flex flex-wrap items-start gap-5">
        {create && (
          <section aria-labelledby="add-h" className={`${card} min-w-[300px] flex-[1_1_520px]`}>
            <h2 id="add-h" className={h2}>Add expense</h2>
            <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); setMsg(""); add.mutate(); }}>
              <div className="flex flex-col gap-2"><span className={FIELD_LABEL}>What was it for?</span><div className="flex flex-wrap gap-2">{(cats.data ?? []).map((c) => <button key={c.id} type="button" aria-pressed={catId === c.id} onClick={() => setCat(c.id)} className={pill(catId === c.id)}>{c.name}</button>)}</div></div>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
                <div className="flex flex-col gap-1.5"><label htmlFor="exp-amt" className={FIELD_LABEL}>Amount (₹)</label><input id="exp-amt" required inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="0" className={FIELD_INPUT} /><span className={HINT}>Total paid, with GST if any.</span></div>
                <div className="flex flex-col gap-1.5"><label htmlFor="exp-note" className={FIELD_LABEL}>Note</label><input id="exp-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Brake cleaner, 6 cans" className={FIELD_INPUT} /></div>
              </div>
              <div className="flex flex-col gap-2"><span className={FIELD_LABEL}>Paid by</span><div className="flex gap-2">{BY.map((p) => <button key={p.v} type="button" aria-pressed={by === p.v} onClick={() => setBy(p.v)} className={pill(by === p.v)}>{p.label}</button>)}</div><span className={HINT}>Cash comes out of the drawer in today’s hisab. UPI does not.</span></div>
              <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Photo of the slip</span>
                <label htmlFor="exp-photo" className="flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-[10px] border border-dashed border-line-strong bg-white px-4 text-sm font-semibold">{photo ? `Slip added, ${photo}` : "Take a photo or choose one"}</label>
                <input id="exp-photo" type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0]?.name ?? "")} />
                <span className={HINT}>Optional, but your accountant will thank you.</span></div>
              <ErrorNote error={add.error} />
              {msg && <p role="status" className="m-0 text-sm font-semibold text-ok">{msg}</p>}
              <div className="flex flex-wrap items-center gap-3"><button type="submit" className={btnClass("primary")} disabled={add.isPending || !catId || !(rupeesToPaise(amt) ?? 0)}>Save expense</button><Link href="/app/expenses/new" className="text-sm font-semibold">More options: date, GST, bank</Link></div>
            </form>
          </section>
        )}
        <section aria-labelledby="mc-h" className={`${card} min-w-[300px] flex-[1_1_380px]`}>
          <div className="flex items-baseline justify-between gap-2"><h2 id="mc-h" className={h2}>This month, by category</h2>{m && <span className="text-[13px] text-muted">{Number(m.from.slice(8))} to {Number(today.slice(8))} {new Date(`${m.from}T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "long" })}</span>}</div>
          <span className="font-heading text-[32px] font-bold tabular-nums">{formatPaise(m?.totalPaise ?? 0)}</span>
          {(m?.byCategory ?? []).map((b) => <div key={b.categoryId} className="flex flex-col gap-1"><div className="flex justify-between text-sm"><span>{b.name}</span><span className="font-semibold tabular-nums">{formatPaise(b.amountPaise)}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[#f2efe8]"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.round((b.amountPaise / max) * 100)}%` }} /></div></div>)}
          {m && m.byCategory.length === 0 && <span className="text-sm text-ink-2">No expenses this month yet.</span>}
        </section>
      </div>
      {owner && (reqs.data ?? []).length > 0 && (
        <section aria-labelledby="rq-h" className={`${card} border-[#fdf0c8] bg-[#fffaf0]`}>
          <h2 id="rq-h" className={h2}>Waiting for your OK</h2>
          {(reqs.data ?? []).map((r) => <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0ece4] pt-3 first:border-t-0 first:pt-0"><span className="flex flex-col"><span className="font-semibold">{r.note || catName(r.categoryId)} · {formatPaise(r.amountPaise)}</span><span className="text-[13px] text-muted">{catName(r.categoryId)} · {r.paidFrom} · added by {r.by ?? "a manager"}</span></span><span className="flex gap-2"><button type="button" className={btnClass("primary")} disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, ok: true })}>Approve</button><button type="button" className={btnClass("secondary")} disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, ok: false })}>Say no</button></span></div>)}
        </section>
      )}
      {list.isLoading && <Loading />}<ErrorNote error={list.error ?? decide.error} />
      <TableShell label="Expense list" minW={720}>
        <div className="border-b border-line px-4 py-3"><h2 className={h2}>Recent expenses</h2></div>
        <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Date</span><span role="columnheader">What</span><span role="columnheader">Category</span><span role="columnheader">Paid by</span><span role="columnheader" className="text-right">Amount</span><span role="columnheader">Slip</span></div>
        {(d?.expenses ?? []).map((x) => (
          <div role="row" key={x.id} className={`${TABLE_ROW} ${GRID} text-[15px]`}>
            <span role="cell" className="text-ink-2">{when(x.date)}</span><span role="cell" className="font-semibold">{x.note || x.category?.name}</span><span role="cell">{x.category?.name}</span>
            <span role="cell">{x.paidFrom === "upi" ? "UPI" : x.paidFrom === "cash" ? "Cash" : x.paidFrom === "bank" ? "Bank" : "Owner"}</span><span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(x.amountPaise)}</span><span role="cell" className="text-muted">—</span>
          </div>
        ))}
        {d && d.expenses.length === 0 && <div className="px-4 py-8 text-center text-ink-2">No expenses yet.</div>}
      </TableShell>
    </Page>
  );
}
