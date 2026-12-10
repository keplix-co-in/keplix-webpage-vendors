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

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-60 shrink-0 flex-col bg-night p-4 text-white md:flex">
        <div className="mb-6"><div className="font-heading text-xl font-bold text-accent">Garage OS</div><div className="truncate text-xs text-white/60">{me.garage.name}</div></div>
        <nav aria-label="Main" className="flex flex-1 flex-col overflow-y-auto">
          {groupedNav(me.permissions).map((g) => (
            <div key={g.group} role="group" aria-label={g.group} className="mb-2 flex flex-col gap-1">
              <div className="px-3 pt-2 text-[11px] font-semibold uppercase tracking-wider text-white/40">{g.group}</div>
              {g.items.map((n) => (
                <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
                  className={`rounded-lg px-3 py-2 text-sm ${active(n.href) ? "bg-accent text-white" : "text-white/80 hover:bg-night-2"}`}>{n.label}</Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="text-xs text-white/60">{me.user.name} · {me.role.name}</div>
        <button onClick={logout} className="mt-2 rounded-lg px-3 py-2 text-left text-sm text-white/80 hover:bg-night-2">Log out</button>
      </aside>
      <main className="min-w-0 flex-1 p-4 pb-24 md:p-8 md:pb-8">{children}</main>
      <nav aria-label="Tabs" className="fixed inset-x-0 bottom-0 z-10 grid grid-flow-col auto-cols-fr bg-night text-white md:hidden">
        {tabs.map((n) => (
          <Link key={n.href} href={n.href} className={`py-3 text-center text-xs ${active(n.href) ? "text-accent" : "text-white/80"}`}>{n.label}</Link>
        ))}
        <Link href="/app/more" className={`py-3 text-center text-xs ${active("/app/more") ? "text-accent" : "text-white/80"}`}>More</Link>
      </nav>
    </div>
  );
}
