"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/hooks/useMe";
import { visibleNav } from "@/lib/permissions";
import { signOut } from "@/lib/session";
import { NAV_ICONS } from "@/components/AppShell";

/** One-line helper under each destination (static copy from the Ph-More board; no numbers). */
const SUB: Record<string, string> = {
  "/app/appointments": "Calendar and bookings", "/app/customers": "People and their cars", "/app/bills": "GST invoices",
  "/app/payments": "UPI and cash to confirm", "/app/udhaar": "Who owes you", "/app/expenses": "Add and check", "/app/cash": "Count cash, close the day",
  "/app/daybook": "Everything that moved today", "/app/parts": "Parts, racks, minimum stock", "/app/purchases": "Supplier bills and stock in",
  "/app/suppliers": "Who you buy from", "/app/valuation": "What the shelf is worth", "/app/reports": "Sales, parts, expenses, udhaar ageing",
  "/app/staff": "Who can see what", "/app/attendance": "Present, absent, leave", "/app/settings/garage": "Name, GST, UPI", "/app/settings/roles": "What each role can do", "/app/audit": "Who changed what",
};

export default function More() {
  const { data } = useMe();
  const router = useRouter();
  const qc = useQueryClient();
  const items = visibleNav(data?.permissions, data?.modules).filter((n) => n.href !== "/app/today" && n.href !== "/app/jobs");
  const name = data?.user.name ?? "";
  const initials = name.split(/\s+/).filter(Boolean).map((s) => s[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-[26px] font-bold leading-[1.15] tracking-[-0.025em]">More</h1>
        <p className="text-sm text-ink-2">Everything else in KEPLIX. You only see what your role allows.</p>
      </div>
      <div className="flex min-h-11 items-center gap-3 rounded-2xl border border-line bg-card px-3.5 py-3">
        <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent-soft font-bold text-accent-dark">{initials || "?"}</span>
        <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-base font-[650]">{name}</span><span className="truncate text-[13px] text-ink-2">{data?.role.name} at {data?.garage.name}</span></span>
      </div>
      <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-card">
        {items.map((n, i) => (
          <Link key={n.href} href={n.href} className={`flex min-h-[52px] items-center gap-3 px-3.5 py-1 ${i ? "border-t border-line-soft" : ""}`}>
            <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-sunken"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={NAV_ICONS[n.href]} /></svg></span>
            <span className="flex min-w-0 flex-1 flex-col"><span className="text-[15px] font-semibold">{n.label}</span><span className="text-[13px] text-muted">{SUB[n.href] ?? n.group}</span></span>
          </Link>
        ))}
      </div>
      {!data?.permissions.includes("jobs.prices") && (
        <p className="px-1 text-[13px] leading-normal text-ink-2">Prices, bills and customer phone numbers are only shown to roles that have them. Ask the owner if you need access.</p>
      )}
      <button type="button" onClick={async () => { await signOut(); qc.clear(); router.replace("/login"); }}
        className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#f0b8b0] bg-card text-[15px] font-semibold text-bad-ink">Sign out</button>
    </div>
  );
}
