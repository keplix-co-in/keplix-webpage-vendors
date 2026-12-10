"use client";
import { useState } from "react";
import Link from "next/link";
import { useCan, useMe } from "@/hooks/useMe";
import { can as hasPerm, type Permission } from "@/lib/permissions";
import { Crumb, NoAccess, PageHeader } from "@/components/ui";

interface Card { key: string; href: string; name: string; desc: string; need: Permission[]; who: string[] }
const GROUPS: { name: string; blurb: string; cards: Card[] }[] = [
  { name: "Sales and customers", blurb: "How much work came in and who it came from.", cards: [
    { key: "sales", href: "/app/reports/sales", name: "Sales report", desc: "Billed, collected, jobs and average bill for any dates. By labour and parts, UPI and cash.", need: ["reports.view"], who: ["Owner", "Accountant"] },
    { key: "parts", href: "/app/reports/parts", name: "Parts sales", desc: "Which parts you sold, how many, and at what margin.", need: ["reports.view"], who: ["Owner", "Accountant"] },
  ] },
  { name: "Money", blurb: "Where cash went and who still owes you.", cards: [
    { key: "daybook", href: "/app/daybook", name: "Day book", desc: "Everything that happened on a day: bills, payments, expenses, purchases and stock changes.", need: ["expenses.view", "cash.close", "reports.view"], who: ["Owner", "Manager", "Accountant"] },
    { key: "udhaar", href: "/app/reports/udhaar", name: "Udhaar ageing", desc: "Who owes you, grouped by how many days old the udhaar is. Start with the oldest.", need: ["reports.view"], who: ["Owner", "Manager", "Accountant"] },
    { key: "expenses", href: "/app/reports/expenses", name: "Expense report", desc: "Spending by kind against the last 3 months, and expenses as a share of sales.", need: ["reports.view"], who: ["Owner", "Accountant"] },
  ] },
  { name: "Stock", blurb: "What is on your shelves and what is moving.", cards: [
    { key: "value", href: "/app/valuation", name: "Stock value", desc: "Value of the shelf at what you paid for it.", need: ["stock.costs"], who: ["Owner", "Accountant"] },
  ] },
];
const FAV = "gos-fav-reports";

/** Reports home. Favourites are saved in this browser only. */
export default function Reports() {
  const can = useCan(); const me = useMe();
  const [favs, setFavs] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(FAV) ?? "[]"); } catch { return []; } });
  if (!can("reports.view")) return <NoAccess need="Reports" person={me.data?.user.name} role={me.data?.role.name} />;
  const toggle = (k: string) => { const n = favs.includes(k) ? favs.filter((x) => x !== k) : [...favs, k]; setFavs(n); localStorage.setItem(FAV, JSON.stringify(n)); };
  const all = GROUPS.flatMap((g) => g.cards);
  const open = (c: Card) => hasPerm(me.data?.permissions, c.need);
  const favCards = all.filter((c) => favs.includes(c.key) && open(c));
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3.5">
        <Crumb href="/app/today" label="Back to Today" />
        <PageHeader title="Reports" subtitle="Every report in one place. Pick one to see your numbers, or star the ones you open every day." />
      </div>
      <p className="rounded-xl bg-sunken px-4 py-2.5 text-sm text-ink-2">Reports are built from your bills, payments and expenses. Money figures are hidden by the server for roles without money access.</p>
      <section aria-labelledby="fv-h" className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]">
        <h2 id="fv-h" className="font-sans text-[17px] font-[650]">Your favourites</h2>
        {favCards.length === 0 ? <p className="text-sm text-ink-2">No favourites yet.</p> : <div className="flex flex-wrap gap-2.5">{favCards.map((c) => <Link key={c.key} href={c.href} className="min-h-11 rounded-xl border border-line-strong bg-white px-4 py-2.5 text-[15px] font-semibold">{c.name}</Link>)}</div>}
        <span className="text-[13px] text-muted">Tap the star on any card below to add or remove it here. Favourites are saved on this device only.</span>
      </section>
      {GROUPS.map((g) => (
        <section key={g.name} aria-label={g.name} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline gap-3"><h2 className="font-sans text-[17px] font-[650]">{g.name}</h2><span className="text-[13px] text-ink-2">{g.blurb}</span></div>
          <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))]">
            {g.cards.map((c) => (
              <div key={c.key} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-card p-[18px]">
                <div className="flex items-start justify-between gap-2"><h3 className="font-sans text-base font-[650]">{c.name}</h3>
                  <button type="button" aria-pressed={favs.includes(c.key)} aria-label={`${favs.includes(c.key) ? "Remove" : "Add"} ${c.name} ${favs.includes(c.key) ? "from" : "to"} favourites`} onClick={() => toggle(c.key)} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-ink-2">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill={favs.includes(c.key) ? "#c2410c" : "none"} stroke={favs.includes(c.key) ? "#c2410c" : "currentColor"} strokeWidth="1.8" strokeLinejoin="round" aria-hidden><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" /></svg></button></div>
                <p className="text-sm leading-normal text-ink-2">{c.desc}</p>
                {open(c) ? <Link href={c.href} className="mt-auto inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-[18px] text-[15px] font-semibold text-white hover:bg-accent-dark">Open report</Link> : <span className="mt-auto text-[13px] text-muted">Not available for your role</span>}
              </div>
            ))}
          </div>
        </section>
      ))}
      <span className="text-[13px] text-ink-2">The Owner can change who sees what on the Roles page.</span>
    </div>
  );
}
