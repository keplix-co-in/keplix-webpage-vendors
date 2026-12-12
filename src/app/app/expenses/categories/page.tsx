"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type CatRow } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, ASIDE_CARD, FIELD_INPUT, FIELD_LABEL, FORM_ASIDE, FORM_COLS, FORM_MAIN, FormSection, HINT, NoAccess, Page, TitleBlock, btnClass } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";

const ST: Record<CatRow["status"], [string, string, string, string]> = { ok: ["On track", "#d8f3e1", "#135c32", "#15803d"], near: ["Close to the limit", "#fdf0c8", "#7a4b05", "#d97706"], over: ["Over budget", "#fde0dc", "#9b1c1c", "#b42318"], no_budget: ["No budget", "#efece5", "#4a443b", "#b3ab9e"] };

export default function ExpenseCategories() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("expenses.view"); const edit = can("cash.close"); const owner = can("roles.manage");
  const q = useQuery({ queryKey: ["categories", "board"], queryFn: () => api.categoryBoard(), enabled: allowed });
  const [name, setName] = useState(""); const [budget, setBudget] = useState(""); const [hindi, setHindi] = useState(""); const [from, setFrom] = useState(""); const [into, setInto] = useState(""); const [msg, setMsg] = useState("");
  const done = (m: string) => { setMsg(m); void qc.invalidateQueries({ queryKey: ["categories"] }); void qc.invalidateQueries({ queryKey: ["expense-categories"] }); };
  const add = useMutation({ mutationFn: () => api.saveCategory(null, { name, hindi: hindi || undefined, ...(owner && budget ? { budgetPaise: rupeesToPaise(budget) ?? 0 } : {}) }), onSuccess: () => { setName(""); setBudget(""); setHindi(""); done("Category saved."); } });
  const merge = useMutation({ mutationFn: () => api.mergeCategories(from, into), onSuccess: (r) => { setFrom(""); setInto(""); done(`Merged. ${r.moved} expense${r.moved === 1 ? "" : "s"} moved.`); } });
  if (!allowed) return <Page><NoAccess need="Expense categories" role={me?.role.name} person={me?.user.name} /></Page>;
  const d = q.data; const cats = d?.categories ?? [];
  const f = cats.find((c) => c.id === (from || cats[1]?.id)); const t = cats.find((c) => c.id === (into || cats[0]?.id));
  const monthName = d ? new Date(`${d.month}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : "";
  const last = d ? Number(d.to.slice(8)) : 0; const today = new Date().getDate();
  return (
    <Page>
      <TitleBlock title="Expense categories" subtitle={`Give each kind of expense a monthly budget and see how much of it is already spent in ${d ? new Date(`${d.month}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "long" }) : "this month"}.`}>
        {edit && <a href="#add-cat" className={btnClass("primary")}>Add category</a>}
        {can("expenses.create") && <ALink href="/app/expenses/new">Add expense</ALink>}
      </TitleBlock>
      {!edit && <p role="status" className="m-0 rounded-xl bg-[#fdf0c8] px-4 py-3 text-[#7a4b05]">You can see budgets, but only the Owner and Accountant can change categories.</p>}
      {q.isLoading && <Loading />}<ErrorNote error={q.error ?? add.error ?? merge.error} />
      {msg && <p role="status" className="m-0 text-sm font-semibold text-ok">{msg}</p>}
      <div className={FORM_COLS}>
        <div className={FORM_MAIN}>
          <section aria-labelledby="cb-h" className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
            <div><h2 id="cb-h" className="m-0 font-sans text-[17px] font-[650]">{monthName}, spent against budget</h2><span className={HINT}>1 to {Math.min(today, last)} {d ? new Date(`${d.month}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "long" }) : ""}. {cats.some((c) => c.budgetPaise > 0) ? "" : "No budgets are set yet."}</span></div>
            {cats.map((c) => { const s = ST[c.status]; const w = c.budgetPaise > 0 ? Math.min(100, Math.round((c.spentPaise / c.budgetPaise) * 100)) : 0; return (
              <div key={c.id} className="flex flex-col gap-1.5 border-t border-[#f0ece4] pt-3 first:border-t-0 first:pt-0">
                <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2.5"><b className="text-base">{c.name}</b><span className="inline-block rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: s[1], color: s[2] }}>{s[0]}</span></div><span className="tabular-nums"><b>{formatPaise(c.spentPaise)}</b> <span className="text-sm text-ink-2">{c.budgetPaise > 0 ? `of ${formatPaise(c.budgetPaise)}` : "no budget"}</span></span></div>
                <div className="h-2 overflow-hidden rounded-full bg-[#f2efe8]"><div className="h-full rounded-full" style={{ width: `${w}%`, background: s[3] }} /></div>
                <span className={HINT}>{c.count} expense{c.count === 1 ? "" : "s"}{c.budgetPaise > 0 ? ` · ${c.pct}% used` : ""}{c.hindi ? ` · ${c.hindi}` : ""}</span>
              </div>); })}
            <div className="flex flex-col gap-1 border-t border-line pt-3"><span className="text-sm text-ink-2">This month</span><span className="tabular-nums"><b className="font-heading text-[28px]">{formatPaise(d?.totalSpentPaise ?? 0)}</b> <span className="text-sm text-ink-2">spent of {formatPaise(d?.totalBudgetPaise ?? 0)} budgeted ({d?.totalPct ?? 0}%)</span></span></div>
            <span className={HINT}>A bar turns amber at 90% and red when the budget is crossed. Nothing is blocked; it is only a warning on the Expenses page.</span>
          </section>
          {edit && <>
            <FormSection title="Add a category" hint="It shows up as a choice when adding an expense.">
              <form id="add-cat" className="flex flex-col gap-3.5" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
                <div className="flex flex-col gap-1.5"><label htmlFor="ec-name" className={FIELD_LABEL}>Category name</label><input id="ec-name" required value={name} onChange={(e) => setName(e.target.value)} className={FIELD_INPUT} /><span className={HINT}>Keep it short, like Rent or Tools.</span></div>
                <div className="flex flex-col gap-1.5"><label htmlFor="ec-bud" className={FIELD_LABEL}>Monthly budget (₹)</label><input id="ec-bud" inputMode="numeric" disabled={!owner} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="0" className={FIELD_INPUT} /><span className={HINT}>Leave 0 for no budget. Only the Owner can set budgets.</span></div>
                <div className="flex flex-col gap-1.5"><label htmlFor="ec-hi" className={FIELD_LABEL}>Hindi name (optional)</label><input id="ec-hi" lang="hi" value={hindi} onChange={(e) => setHindi(e.target.value)} className={FIELD_INPUT} /><span className={HINT}>Shown to staff who use the app in Hindi.</span></div>
                <div className="flex gap-2.5"><button type="submit" className={btnClass("primary")} disabled={add.isPending || !name.trim()}>Save category</button><button type="button" className={btnClass("secondary")} onClick={() => { setName(""); setBudget(""); setHindi(""); }}>Cancel</button></div>
              </form>
            </FormSection>
            <FormSection title="Merge two categories" hint="Moves every expense from one into the other. Past reports keep adding up.">
              <div className="flex flex-col gap-1.5"><label htmlFor="mg-from" className={FIELD_LABEL}>Merge this category</label><select id="mg-from" value={f?.id ?? ""} onChange={(e) => setFrom(e.target.value)} className={FIELD_INPUT}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><span className={HINT}>It will be removed after the merge.</span></div>
              <div className="flex flex-col gap-1.5"><label htmlFor="mg-into" className={FIELD_LABEL}>Into</label><select id="mg-into" value={t?.id ?? ""} onChange={(e) => setInto(e.target.value)} className={FIELD_INPUT}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><span className={HINT}>Its budget stays. The removed one’s budget is dropped.</span></div>
              {f && <span className="text-sm text-ink-2">{f.count} expense{f.count === 1 ? "" : "s"} ({formatPaise(f.spentPaise)}) and 0 repeating bills will move. This cannot be undone, but each expense keeps a note of its old category.</span>}
              <div className="flex gap-2.5"><button type="button" className={btnClass("primary")} disabled={merge.isPending || !f || !t || f.id === t.id} onClick={() => merge.mutate()}>Merge categories</button><button type="button" className={btnClass("secondary")} onClick={() => { setFrom(""); setInto(""); }}>Cancel</button></div>
            </FormSection>
          </>}
        </div>
        <aside className={FORM_ASIDE}>
          <section className={ASIDE_CARD}>
            <h2 className="m-0 font-sans text-[17px] font-[650]">Who can change this</h2>
            <div className="flex flex-col gap-1.5 text-sm"><span><b>Owner</b> adds, renames, merges and sets budgets.</span><span><b>Accountant</b> adds, renames and merges. Budgets stay with the Owner.</span><span><b>Manager</b> sees budgets and adds expenses.</span><span><b>Mechanic</b> does not see this page.</span>{owner && <Link href="/app/settings/roles" className="font-semibold">Change these rules</Link>}</div>
          </section>
        </aside>
      </div>
    </Page>
  );
}
