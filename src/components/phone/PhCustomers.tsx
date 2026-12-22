"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiE } from "@/lib/groupE";
import { useCan } from "@/hooks/useMe";
import { useSeesCustomers } from "@/hooks/useSeesCustomers";
import { Plate, carName } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { PhDenied, PhEmpty, PhFilters, PhSearch } from "./index";

/** Ph-Customers: search, four filters, one card per customer, Add customer. Phone numbers only for roles that may see them. */
const FILTERS: Record<string, string> = { All: "", Owes: "udhaar", Recent: "recent", Companies: "company" };
export function PhCustomers() {
  const tr = useT();
  const can = useCan(); const allowed = useSeesCustomers(); const money = can("money.view");
  const [q, setQ] = useState(""); const [f, setF] = useState("All");
  const list = useQuery({ queryKey: ["customers", "list", q, FILTERS[f]], queryFn: () => apiE.customerList({ q: q || undefined, filter: FILTERS[f] || undefined }), enabled: allowed });
  if (!allowed) return <PhDenied text={tr("Customer details and phone numbers are for the counter and accounts. Roles are set by the owner in Staff and roles.")} />;
  const rows = list.data?.customers ?? [];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <Link href="/app/more" aria-label={tr("Back to More")} className="grid size-11 place-items-center rounded-xl border border-line bg-white text-ink"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg></Link>
        <div className="flex flex-col"><h1 className="m-0 font-heading text-[26px] font-bold leading-[1.15] tracking-[-0.025em]">{tr("Customers")}</h1><p className="m-0 text-sm text-ink-2">{tr("People and their cars. Tap one to open.")}</p></div>
      </div>
      <PhSearch label={tr("Search customers")} placeholder={tr("Name, phone or plate")} value={q} onChange={setQ} />
      <PhFilters label={tr("Filter customers")} options={[tk("All"), tk("Owes"), tk("Recent"), tk("Companies")]} value={f} onChange={setF} />
      <div className="flex flex-col gap-2.5">
        {rows.map((c) => { const v = c.vehicles?.[0]; return (
          <Link key={c.id} href={`/app/customers/${c.id}`} className="flex min-h-11 flex-col gap-2 rounded-2xl border border-line bg-white px-3.5 py-3 text-ink no-underline">
            <div className="flex items-baseline justify-between gap-2"><span className="text-base font-[650]">{c.name}</span>{money && !!c.udhaarPaise && <span className="text-[13px] font-[650] text-[#b42318]">{tr("Owes {a}", { a: formatPaise(c.udhaarPaise) })}</span>}</div>
            {v && <div className="flex items-center gap-2.5"><Plate plate={v.plate} size="sm" /><span className="text-sm text-ink-2">{carName(v)}</span></div>}
            <span className="text-[13px] text-muted">{c.phone ? `${c.phone} ` : ""}{c.type === "company" ? tr("Company") : tr("{a} visit{b}", { a: c.visitCount, b: c.visitCount === 1 ? "" : "s" })}</span>
          </Link>); })}
        {list.isSuccess && rows.length === 0 && <PhEmpty>{tr("No customers match.")}</PhEmpty>}
      </div>
      {can("customers.edit") && <Link href="/app/customers/new" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#d4cec2] bg-white text-[15px] font-semibold text-ink no-underline">{tr("Add customer")}</Link>}
    </div>
  );
}
