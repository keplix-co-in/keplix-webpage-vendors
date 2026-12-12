"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/hooks/useMe";
import { can, groupedNav, visibleNav } from "@/lib/permissions";
import { getToken, signOut } from "@/lib/session";
import { ApiError, NO_GARAGE } from "@/lib/api";
import { Avatar, ErrorState, Loading } from "@/components/ui";
import { Topbar } from "@/components/shell/Topbar";

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const qc = useQueryClient();
  const { data: me, error, isLoading } = useMe();
  const [checked, setChecked] = useState(false);
  const [hasToken, setHasToken] = useState(false);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    getToken().then((t) => {
      setHasToken(!!t);
      setChecked(true);
      if (!t) router.replace("/login");
    });
  }, [router]);

  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) {
      signOut().then(() => { qc.clear(); router.replace("/login"); });
    } else if (error instanceof ApiError && error.code === NO_GARAGE) router.replace("/signup");
  }, [error, router, qc]);

  if (!checked || !hasToken || isLoading) return <div className="p-6"><Loading /></div>;
  if (!me) return <div className="p-6"><ErrorState what="your garage" error={error} onRetry={() => qc.invalidateQueries({ queryKey: ["me"] })} /></div>;

  const nav = visibleNav(me.permissions, me.modules);
  const active = (href: string) => path === href || path.startsWith(href + "/");
  const logout = async () => { await signOut(); qc.clear(); router.replace("/login"); };
  const mechanicOnly = can(me.permissions, "jobs.view_own") && !can(me.permissions, "jobs.view_all");
  const labelOf = (n: { href: string; label: string }) => (n.href === "/app/jobs" && mechanicOnly ? "My jobs" : n.label);

  // Phone tabs (PhoneTabs board): Today, Jobs, New job (accent), Money, More. Tabs the role cannot open are left out.
  const has = (href: string) => nav.some((n) => n.href === href);
  const money = ["/app/payments", "/app/bills", "/app/udhaar", "/app/expenses"].find(has);
  const tabs: { href: string; label: string; icon: string; mid?: boolean }[] = [
    { href: "/app/today", label: "Today", icon: NAV_ICONS["/app/today"] },
    ...(has("/app/jobs") ? [{ href: "/app/jobs", label: mechanicOnly ? "My jobs" : "Jobs", icon: NAV_ICONS["/app/jobs"] }] : []),
    ...(can(me.permissions, "jobs.create") ? [{ href: "/app/jobs/new", label: "New job", icon: "M12 5v14M5 12h14", mid: true }] : []),
    ...(money ? [{ href: money, label: "Money", icon: NAV_ICONS["/app/cash"] }] : []),
    { href: "/app/more", label: "More", icon: "M4 6h16M4 12h16M4 18h16" },
  ];
  const tabOn = (t: { href: string }) => (t.href === "/app/jobs" ? path === "/app/jobs" || (path.startsWith("/app/jobs/") && path !== "/app/jobs/new") : t.href === money ? [ "/app/payments", "/app/bills", "/app/udhaar", "/app/expenses", "/app/cash", "/app/daybook"].some(active) : active(t.href));

  const trialEnds = me.garage.trialEndsAt ? new Date(me.garage.trialEndsAt).getTime() : 0;
  const daysLeft = Math.ceil((trialEnds - now) / 86_400_000);
  const planName = me.garage.plan ? me.garage.plan.charAt(0).toUpperCase() + me.garage.plan.slice(1) : "";
  const showTrial = me.role.key === "owner" && daysLeft > 0;
  const planLine = [me.garage.city, showTrial && planName ? `${planName} trial` : planName].filter(Boolean).join(" · ");

  return (
    <div className="min-h-screen bg-paper md:flex">
      <aside className="hidden w-[248px] shrink-0 flex-col gap-[18px] bg-night px-3 pb-5 pt-4 text-night-text md:sticky md:top-0 md:flex md:h-screen md:overflow-y-auto">
        <div className="flex items-center gap-2.5 border-b border-night-line px-2 pb-2.5 pt-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element -- static brand logo (white text, for the dark sidebar) */}
          <img src="/keplix-logo-light.png" alt="KEPLIX" width={64} height={19} className="h-5 w-auto shrink-0" />
          <div className="flex min-w-0 flex-col"><span className="truncate font-heading text-[15px] font-bold tracking-[-0.01em]">{me.garage.name}</span><span className="truncate text-xs text-night-muted">{planLine || "KEPLIX"}</span></div>
        </div>
        <nav aria-label="Main" className="flex flex-col gap-4">
          {groupedNav(me.permissions, me.modules).map((g) => (
            <div key={g.group} role="group" aria-label={g.group} className="flex flex-col gap-0.5">
              <span className="px-2.5 pb-1.5 text-[11px] font-[650] uppercase tracking-[0.1em] text-night-muted">{g.group}</span>
              {g.items.map((n) => (
                <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
                  className={`flex min-h-[38px] items-center gap-2.5 rounded-[10px] px-2.5 text-sm ${active(n.href) ? "bg-night-text font-[650] text-night" : "font-medium text-night-text hover:bg-night-2"}`}>
                  <NavIcon href={n.href} /><span className="flex-1">{labelOf(n)}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2.5">
          {showTrial && (
            <div className="flex flex-col gap-1.5 rounded-xl border border-night-line bg-night-2 p-3">
              <span className="text-[13px] font-[650]">{planName} trial · {daysLeft} {daysLeft === 1 ? "day" : "days"} left</span>
              <span className="text-xs text-night-muted">Pick a plan any time. No card needed.</span>
            </div>
          )}
          <div className="flex items-center gap-2.5 rounded-[10px] px-2 py-1.5">
            <Avatar name={me.user.name} size={32} />
            <div className="flex min-w-0 flex-col"><span className="truncate text-sm font-semibold">{me.user.name}</span><span className="truncate text-xs text-night-muted">{me.role.name}</span></div>
          </div>
          <button onClick={logout} className="min-h-10 rounded-[10px] px-2.5 text-left text-sm text-night-text hover:bg-night-2">Log out</button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar canNewJob={can(me.permissions, "jobs.create")}
          placeholder={mechanicOnly ? "Search my jobs by plate" : can(me.permissions, "jobs.view_all") ? "Search plate, phone, name or job no." : "Search bill no., name or phone"} />
        <div id="step-slot" /><main className="w-full min-w-0 max-w-[1360px] flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-12 md:pt-7">{children}</main>
      </div>
      <nav aria-label="Tabs" className="fixed inset-x-0 bottom-0 z-10 grid grid-flow-col auto-cols-fr gap-0.5 border-t border-line bg-white px-2 pb-3.5 pt-1.5 md:hidden">
        {tabs.map((t) => {
          const on = tabOn(t);
          return (
            <Link key={t.label} href={t.href} aria-current={on ? "page" : undefined} className={`flex min-h-[52px] flex-col items-center justify-center gap-[3px] rounded-xl text-[11px] ${on ? "font-[650] text-ink" : "font-medium text-muted"}`}>
              <span className={`grid place-items-center rounded-xl ${t.mid ? "h-10 w-10 bg-accent text-white" : `h-[30px] w-[30px] ${on ? "bg-chip" : ""}`}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={t.icon} /></svg>
              </span>
              <span>{t.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/** 18px stroke icon per nav item, paths copied from the design canvas side menu (decorative). */
export const NAV_ICONS: Record<string, string> = {
  "/app/today": "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  "/app/workload": "M3 5h18M3 12h12M3 19h7",
  "/app/pickup": "M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  "/app/warranty": "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4",
  "/app/voice": "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  "/app/catalogue": "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  "/app/purchases/orders": "M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  "/app/complaints": "M4 5h16v11H9l-5 4zM12 8v4M12 14h.01",
  "/app/reminders": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  "/app/reviews": "M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z",
  "/app/campaigns": "M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1zM17 8a5 5 0 0 1 0 8",
  "/app/fleet": "M3 16v-4l2.2-5.2A2 2 0 0 1 7 5.5h10a2 2 0 0 1 1.8 1.3L21 12v4M3 16h18M6 16v3M18 16v3",
  "/app/insurance": "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  "/app/reports/monthly": "M6 2h9l5 5v15H6zM14 2v6h6",
  "/app/reports/profit": "M3 17l6-6 4 4 8-8M15 7h6v6",
  "/app/export": "M12 3v12M7 10l5 5 5-5M4 21h16",
  "/app/team": "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 12-4.9M16 19l2 2 4-4",
  "/app/payroll": "M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4zM4 7l11-4v4M16 13h.01",
  "/app/messages": "M4 5h16v11H9l-5 4z",
  "/app/settings/modules": "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  "/app/settings/plan": "M3 6h18v12H3zM3 10h18M7 15h4",
  "/app/settings/branches": "M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  "/app/cashbook": "M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zM9 8h6M9 12h6",
  "/app/closing": "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  "/app/settings/booking": "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4",
  "/app/settings/health-checks": "M9 3h6v4H9zM6 5H5v16h14V5h-1M9 13l2 2 4-4",
  "/app/jobs": "M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7V21h3.3l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z",
  "/app/appointments": "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  "/app/customers": "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3",
  "/app/bills": "M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4",
  "/app/payments": "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2",
  "/app/udhaar": "M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3zM4 17a3 3 0 0 1 3-3h11",
  "/app/expenses": "M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4zM4 7l11-4v4M16 13h.01",
  "/app/cash": "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  "/app/daybook": "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  "/app/parts": "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
  "/app/purchases": "M6 2h9l5 5v15H6zM14 2v6h6",
  "/app/suppliers": "M4 21V5l8-3v19M12 9h8v12M2 21h20",
  "/app/valuation": "M3 17l6-6 4 4 8-8M15 7h6v6",
  "/app/reports": "M4 20V10M10 20V4M16 20v-7M22 20H2",
  "/app/staff": "M4 5h16v14H4zM9 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 16a3 3 0 0 1 6 0M14 9h4M14 13h4",
  "/app/attendance": "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 12-4.9M16 19l2 2 4-4",
  "/app/settings/garage": "M3 9l2-5h14l2 5M3 9v11h18V9M3 9h18M9 20v-6h6v6",
  "/app/settings/roles": "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  "/app/audit": "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2",
};
function NavIcon({ href }: { href: string }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0"><path d={NAV_ICONS[href] ?? NAV_ICONS["/app/today"]} /></svg>;
}
