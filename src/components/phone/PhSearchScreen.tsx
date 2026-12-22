"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { useSeesCustomers } from "@/hooks/useSeesCustomers";
import { formatPaise } from "@/lib/money";
import { PH_CHIP, PhChip, PhSearch as PhSearchBox } from "./index";

/** Ph-Search: search box, results grouped Cars / Customers / Jobs / Bills, Recent list, and the no-result state. */
const KEY = "gos-recent-searches";
const sub = (cb: () => void) => { window.addEventListener("gos-recent", cb); window.addEventListener("storage", cb); return () => { window.removeEventListener("gos-recent", cb); window.removeEventListener("storage", cb); }; };
const raw = () => { try { return localStorage.getItem(KEY) ?? "[]"; } catch { return "[]"; } };
const JOB: Record<string, [string, keyof typeof PH_CHIP]> = { received: [tk("Received"), "grey"], inspecting: [tk("Received"), "grey"], estimate_sent: [tk("Waiting"), "amber"], approved: [tk("Approved"), "blue"], in_progress: [tk("In work"), "blue"], qc: [tk("In work"), "blue"], ready: [tk("Ready"), "green"], delivered: [tk("Delivered"), "green"] };

type Row = { key: string; main: string; sub: string; href: string | null; chip?: [string, keyof typeof PH_CHIP] };
export function PhSearchScreen() {
  const tr = useT();
  const can = useCan(); const sees = useSeesCustomers();
  const [q, setQ] = useState(""); const [term, setTerm] = useState("");
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  const r = useQuery({ queryKey: ["search", term], queryFn: () => api.search(term), enabled: term.length >= 2 });
  const recent = useSyncExternalStore(sub, raw, () => "[]");
  let recents: { q: string }[] = []; try { recents = JSON.parse(recent); } catch { /* ignore */ }
  const money = can(["jobs.prices", "bills.view"]);
  const d = r.data;
  const groups: { title: string; rows: Row[] }[] = d ? [
    { title: tr("Cars"), rows: d.vehicles.map((v) => ({ key: v.id, main: v.plate, sub: [[v.make, v.model].filter(Boolean).join(" "), v.customerName].filter(Boolean).join(" · "), href: sees ? `/app/customers/${v.customerId}` : null })) },
    { title: tr("Customers"), rows: d.customers.map((c) => ({ key: c.id, main: c.name, sub: `${sees && c.phone ? c.phone + " · " : ""}${tr("{a} car{b}", { a: c.vehicles.length, b: c.vehicles.length === 1 ? "" : "s" })}`, href: sees ? `/app/customers/${c.id}` : null })) },
    { title: tr("Jobs"), rows: d.jobs.map((j) => ({ key: j.id, main: `J-${j.number} ${j.complaint}`, sub: j.vehicle.plate + (money && j.estimatePaise ? ` · ${formatPaise(j.estimatePaise)}` : ""), href: `/app/jobs/${j.id}`, chip: JOB[j.status] ?? [tr("Received"), "grey"] })) },
    { title: tr("Bills"), rows: d.bills.map((b) => ({ key: b.id, main: tr("Bill {a}", { a: b.number }), sub: `${b.customer.name}${b.totalPaise ? ` · ${formatPaise(b.totalPaise)}` : ""}`, href: `/app/bills/${b.id}`, chip: (b.paidPaise ?? 0) >= (b.totalPaise ?? 1) ? [tr("Paid"), "green"] : [tr("Waiting"), "amber"] })) },
  ].filter((g) => g.rows.length) : [];
  const none = !!d && groups.length === 0;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <Link href="/app/more" aria-label={tr("Back to More")} className="grid size-11 place-items-center rounded-xl border border-line bg-white text-ink"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg></Link>
        <div className="flex flex-col"><h1 className="m-0 font-heading text-[26px] font-bold leading-[1.15] tracking-[-0.025em]">{tr("Search")}</h1><p className="m-0 text-sm text-ink-2">{tr("Find a car, customer, job or bill.")}</p></div>
      </div>
      <PhSearchBox label={tr("Search")} placeholder={tr("Plate, phone, job or bill no.")} value={q} onChange={setQ} />
      {groups.map((g) => (
        <div key={g.title} className="flex flex-col gap-1.5"><span className="text-[13px] font-bold uppercase tracking-[.04em] text-ink-2">{g.title}</span>
          <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
            {g.rows.map((x, i) => { const cls = `flex min-h-14 items-center justify-between gap-2 px-3.5 py-2 text-ink no-underline ${i ? "border-t border-line-soft" : ""}`; const inner = <><span className="flex min-w-0 flex-col"><span className="truncate text-[15px] font-semibold">{x.main}</span><span className="truncate text-[13px] text-ink-2">{x.sub}</span></span>{x.chip && <PhChip tone={x.chip[1]}>{x.chip[0]}</PhChip>}</>; return x.href ? <Link key={x.key} href={x.href} className={cls}>{inner}</Link> : <div key={x.key} className={cls}>{inner}</div>; })}
          </div></div>))}
      {!term && (
        <div className="flex flex-col gap-1.5"><span className="text-[13px] font-bold uppercase tracking-[.04em] text-ink-2">{tr("Recent")}</span>
          <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">{recents.slice(0, 5).map((t, i) => <button key={t.q} type="button" onClick={() => setQ(t.q)} className={`min-h-12 cursor-pointer bg-transparent px-3.5 text-left text-[15px] ${i ? "border-t border-line-soft" : ""}`}>{t.q}</button>)}</div>
          <span className="text-[13px] leading-normal text-ink-2">{tr("Tip: type the last 4 digits of a plate, like 1092. Searching a phone number works for owner, manager and accountant only.")}</span></div>)}
      {none && (
        <div className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4"><span className="text-base font-[650]">{tr("Nothing found for \"{a}\"", { a: term })}</span><span className="text-sm leading-normal text-ink-2">{tr("Check the plate or try the last 4 digits. A new car? Make a job and add it there.")}</span>{can("jobs.create") && <Link href="/app/jobs/new" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent text-[15px] font-semibold text-white no-underline">{tr("New job")}</Link>}</div>)}
    </div>
  );
}
