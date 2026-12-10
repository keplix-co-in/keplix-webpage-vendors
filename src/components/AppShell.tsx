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
                  <NavIcon group={g.group} />{n.label}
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

/** 18px stroke icon per nav group (decorative). */
function NavIcon({ group }: { group: string }) {
  const d: Record<string, string> = {
    Work: "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.2-.7-.7-2.2z",
    Money: "M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
    Stock: "M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8",
    Reports: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    Team: "M16 20v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
    Garage: "M3 11l9-7 9 7v9H3zM9 20v-6h6v6",
  };
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0"><path d={d[group] ?? d.Work} /></svg>;
}
