"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/hooks/useMe";
import { groupedNav, visibleNav } from "@/lib/permissions";
import { getToken, signOut } from "@/lib/session";
import { ApiError, NO_GARAGE } from "@/lib/api";
import { Loading } from "@/components/ui";

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const qc = useQueryClient();
  const { data: me, error, isLoading } = useMe();
  const [checked, setChecked] = useState(false);
  const [hasToken, setHasToken] = useState(false);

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

  if (!checked || !hasToken || isLoading) return <Loading />;
  if (!me) return <div className="p-6"><p role="alert" className="text-bad">Could not load your garage. {error instanceof Error ? error.message : ""}</p></div>;

  const nav = visibleNav(me.permissions);
  const tabs = nav.filter((n) => n.tab);
  const active = (href: string) => path === href || path.startsWith(href + "/");
  const logout = async () => { await signOut(); qc.clear(); router.replace("/login"); };

  const initial = (me.user.name || "?").trim().charAt(0).toUpperCase();
  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-[248px] shrink-0 flex-col bg-night p-4 text-night-text md:flex">
        <div className="mb-6 flex items-center gap-3 border-b border-night-line pb-4">
          <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent font-heading text-lg font-bold text-white">{(me.garage.name || "G").charAt(0).toUpperCase()}</span>
          <div className="min-w-0"><div className="truncate font-heading text-base font-bold">{me.garage.name}</div><div className="text-xs text-night-muted">Garage OS</div></div>
        </div>
        <nav aria-label="Main" className="flex flex-1 flex-col overflow-y-auto">
          {groupedNav(me.permissions).map((g) => (
            <div key={g.group} role="group" aria-label={g.group} className="mb-2 flex flex-col gap-1">
              <div className="px-3 pt-2 text-[11px] font-semibold uppercase tracking-wider text-night-muted">{g.group}</div>
              {g.items.map((n) => (
                <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
                  className={`flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm ${active(n.href) ? "bg-night-text font-semibold text-ink" : "text-night-text hover:bg-night-2"}`}>
                  <NavIcon href={n.href} />{n.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="mt-2 flex items-center gap-3 border-t border-night-line pt-3">
          <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-night-2 text-sm font-semibold">{initial}</span>
          <div className="min-w-0 text-xs"><div className="truncate font-semibold">{me.user.name}</div><div className="truncate text-night-muted">{me.role.name}</div></div>
        </div>
        <button onClick={logout} className="mt-2 min-h-10 rounded-xl px-3 text-left text-sm text-night-text hover:bg-night-2">Log out</button>
      </aside>
      <main className="min-w-0 flex-1 p-4 pb-24 md:p-8 md:pb-8">{children}</main>
      <nav aria-label="Tabs" className="fixed inset-x-0 bottom-0 z-10 grid grid-flow-col auto-cols-fr bg-night text-night-text md:hidden">
        {tabs.map((n) => (
          <Link key={n.href} href={n.href} className={`py-3 text-center text-xs ${active(n.href) ? "font-bold text-white underline underline-offset-4" : "text-night-muted"}`}>{n.label}</Link>
        ))}
        <Link href="/app/more" className={`py-3 text-center text-xs ${active("/app/more") ? "font-bold text-white underline underline-offset-4" : "text-night-muted"}`}>More</Link>
      </nav>
    </div>
  );
}

/** 18px stroke icon per nav item, paths copied from the design canvas side menu (decorative). */
const ICONS: Record<string, string> = {
  "/app/today": "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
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
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0"><path d={ICONS[href] ?? ICONS["/app/today"]} /></svg>;
}
