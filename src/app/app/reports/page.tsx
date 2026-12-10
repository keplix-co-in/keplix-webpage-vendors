"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useMe } from "@/hooks/useMe";
import { can as hasPerm, type Permission } from "@/lib/permissions";
import { formatPaise } from "@/lib/money";
import { monthIST, monthStartIST, todayIST } from "@/lib/dates";
import { pct } from "@/components/reports";
import { Crumb, Loading, NoAccess, PageHeader } from "@/components/ui";

type Who = "Owner" | "Manager" | "Accountant";
interface Card { key: string; href: string | null; name: string; desc: string; need: Permission[]; who: Who[] }
const GROUPS: { name: string; blurb: string; cards: Card[] }[] = [
  { name: "Sales and customers", blurb: "How much work came in and who it came from.", cards: [
    { key: "sales", href: "/app/reports/sales", name: "Sales report", desc: "Billed, collected, jobs and average bill for any dates. By labour and parts, UPI and cash, top services.", need: ["reports.view"], who: ["Owner", "Accountant"] },
    { key: "monthly", href: null, name: "Monthly report", desc: "The one-page month: weeks, labour and parts, UPI and cash, udhaar, GST. Sends to your WhatsApp.", need: ["reports.view"], who: ["Owner", "Accountant"] },
    { key: "parts", href: "/app/reports/parts", name: "Parts sales", desc: "Which parts you sold, how many, at what margin, and by brand.", need: ["reports.view"], who: ["Owner", "Accountant"] },
    { key: "customers", href: null, name: "Customer report", desc: "New and returning customers, who has not come in six months, and your top 10 by spend.", need: ["reports.view"], who: ["Owner", "Accountant"] },
  ] },
  { name: "Money", blurb: "Where cash went and who still owes you.", cards: [
    { key: "daybook", href: "/app/daybook", name: "Day book", desc: "Everything that happened on a day: bills, payments, expenses, purchases and stock changes, with running totals.", need: ["expenses.view", "cash.close", "reports.view"], who: ["Owner", "Manager", "Accountant"] },
    { key: "udhaar", href: "/app/reports/udhaar", name: "Udhaar ageing", desc: "Who owes you, grouped by how many days old the udhaar is. Start with the oldest.", need: ["reports.view", "udhaar.view"], who: ["Owner", "Manager", "Accountant"] },
    { key: "expenses", href: "/app/reports/expenses", name: "Expense report", desc: "Spending by kind against the last 3 months, and expenses as a share of sales.", need: ["reports.view"], who: ["Owner", "Accountant"] },
    { key: "profit", href: null, name: "Profit per job", desc: "What each job really earned after parts cost and mechanic time.", need: ["reports.view"], who: ["Owner"] },
  ] },
  { name: "Stock", blurb: "What is on your shelves and what is moving.", cards: [
    { key: "value", href: "/app/valuation", name: "Stock value", desc: "Value at cost, dead stock, fast movers and stock turnover.", need: ["stock.costs"], who: ["Owner", "Accountant"] },
    { key: "low", href: "/app/parts", name: "Low stock", desc: "Parts at or below the minimum you set, ready to reorder.", need: ["stock.view"], who: ["Owner", "Manager", "Accountant"] },
  ] },
  { name: "Team", blurb: "How your mechanics and staff are doing.", cards: [
    { key: "mechanic", href: null, name: "Mechanic report", desc: "Jobs done, hours, efficiency and comebacks for each mechanic.", need: ["reports.view"], who: ["Owner"] },
    { key: "incentives", href: null, name: "Incentives", desc: "What each mechanic has earned this month under your incentive rules.", need: ["reports.view"], who: ["Owner", "Accountant"] },
  ] },
  { name: "Tax", blurb: "Files and numbers for your CA.", cards: [
    { key: "gst", href: null, name: "GST reports", desc: "GSTR-1 summary, HSN and SAC totals, tax due against input credit.", need: ["reports.view"], who: ["Owner", "Accountant"] },
    { key: "export", href: null, name: "Accountant export", desc: "Download bills, payments and expenses as Excel or Tally files.", need: ["reports.view"], who: ["Owner", "Accountant"] },
  ] },
];
const WHO_CHIP: Record<Who, string> = { Owner: "bg-ink text-paper", Manager: "bg-[#dde8fd] text-[#1d3f99]", Accountant: "bg-[#d8f3e1] text-[#135c32]" };
const FAV = "gos-fav-reports";
const MONTH = new Date(`${monthIST()}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" });

/** Reports home: favourites (saved in this browser), every report grouped, who can open each. Reports not built yet say so. */
export default function Reports() {
  const me = useMe();
  const perms = me.data?.permissions;
  const [favs, setFavs] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(FAV) ?? "[]"); } catch { return []; } });
  const open = (c: Card) => !!c.href && hasPerm(perms, c.need);
  const all = GROUPS.flatMap((g) => g.cards);
  const favCards = all.filter((c) => favs.includes(c.key) && open(c));
  const want = (k: string) => favCards.some((c) => c.key === k);
  const sales = useQuery({ queryKey: ["fav-sales"], queryFn: () => api.salesReport({ from: monthStartIST(), to: todayIST() }), enabled: want("sales") });
  const ageing = useQuery({ queryKey: ["fav-ageing"], queryFn: api.ageingReport, enabled: want("udhaar") });
  const exp = useQuery({ queryKey: ["fav-exp"], queryFn: () => api.expenseReport({ from: monthStartIST(), to: todayIST() }), enabled: want("expenses") });
  const parts = useQuery({ queryKey: ["fav-parts"], queryFn: () => api.partsReport({ from: monthStartIST(), to: todayIST() }), enabled: want("parts") });
  const latest = (k: string): string => {
    if (k === "sales" && sales.data) return `${formatPaise(sales.data.billedPaise)} billed in ${MONTH}`;
    if (k === "udhaar" && ageing.data) return `${formatPaise(ageing.data.totalPaise)} outstanding`;
    if (k === "expenses" && exp.data) return `${formatPaise(exp.data.totalPaise)} in ${MONTH}`;
    if (k === "parts" && parts.data?.marginPaise != null) return `Parts margin ${pct(parts.data.marginPaise, parts.data.revenuePaise)}`;
    return "";
  };
  if (me.isLoading) return <Loading />;
  if (!hasPerm(perms, ["reports.view", "udhaar.view", "expenses.view", "cash.close", "stock.view"])) return <NoAccess need="Reports" person={me.data?.user.name} role={me.data?.role.name} />;
  const toggle = (k: string) => { const n = favs.includes(k) ? favs.filter((x) => x !== k) : [...favs, k]; setFavs(n); localStorage.setItem(FAV, JSON.stringify(n)); };
  const noMoney = !hasPerm(perms, "reports.view");
  const today = new Date(`${todayIST()}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3.5">
        <Crumb href="/app/today" label="Back to Today" />
        <PageHeader title="Reports" subtitle="Every report in one place. Pick one to see your numbers, or star the ones you open every day." />
      </div>
      <p className="rounded-xl bg-sunken px-4 py-2.5 text-sm text-ink-2">{noMoney ? `You are signed in as ${me.data?.role.name}. You can open the daily reports. Monthly and money reports are for the Owner and Accountant.` : `Reports are built from your bills, payments and expenses. Figures are as of ${today}.`}</p>
      <section aria-labelledby="fv-h" className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]">
        <h2 id="fv-h" className="font-sans text-[17px] font-[650]">Your favourites</h2>
        {favCards.length === 0 ? <p className="text-sm text-ink-2">No favourites yet.</p> : <div className="flex flex-wrap gap-3">{favCards.map((c) => (
          <Link key={c.key} href={c.href!} className="flex min-h-[60px] min-w-[200px] flex-col justify-center rounded-xl border border-line-strong bg-white px-4 py-2.5 hover:bg-paper"><span className="text-[15px] font-semibold">{c.name}</span>{latest(c.key) && <span className="text-[13px] text-ink-2">{latest(c.key)}</span>}</Link>))}</div>}
        <span className="text-[13px] text-muted">Tap the star on any card below to add or remove it here. Favourites are saved on this device only.</span>
      </section>
      {GROUPS.map((g) => (
        <section key={g.name} aria-label={g.name} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline gap-3"><h2 className="font-sans text-[17px] font-[650]">{g.name}</h2><span className="text-[13px] text-ink-2">{g.blurb}</span></div>
          <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))]">
            {g.cards.map((c) => {
              const can = hasPerm(perms, c.need); const fav = favs.includes(c.key);
              return (
                <div key={c.key} className={`flex flex-col gap-2.5 rounded-2xl border border-line bg-card p-[18px] ${can ? "" : "opacity-60"}`}>
                  <div className="flex items-start justify-between gap-2"><h3 className="font-sans text-base font-[650]">{c.name}</h3>
                    <button type="button" aria-pressed={fav} aria-label={`${fav ? "Remove" : "Add"} ${c.name} ${fav ? "from" : "to"} favourites`} onClick={() => toggle(c.key)} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-ink-2">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill={fav ? "#c2410c" : "none"} stroke={fav ? "#c2410c" : "currentColor"} strokeWidth="1.8" strokeLinejoin="round" aria-hidden><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" /></svg></button></div>
                  <p className="text-sm leading-normal text-ink-2">{c.desc}</p>
                  <div className="flex flex-wrap items-center gap-1.5"><span className="text-xs font-semibold text-muted">Who can open</span>{c.who.map((w) => <span key={w} className={`rounded-full px-2 py-0.5 text-[11px] font-[650] ${WHO_CHIP[w]}`}>{w}</span>)}</div>
                  {open(c) ? <Link href={c.href!} className="mt-auto inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-[18px] text-[15px] font-semibold text-white hover:bg-accent-dark">Open report</Link>
                    : !can ? <span className="mt-auto inline-flex items-center gap-1.5 text-[13px] text-muted"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" /></svg>Not available for your role</span>
                    : <span className="mt-auto text-[13px] font-semibold text-muted">Coming soon</span>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <span className="text-[13px] text-ink-2">Mechanics do not see reports. The Owner can change who sees what on the Roles page. Money figures are hidden by the server for roles without money access.</span>
    </div>
  );
}
