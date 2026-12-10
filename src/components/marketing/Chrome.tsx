import Link from "next/link";
import type { ReactNode } from "react";
import { ICON, Icon, Logo, whatsappHref } from "./shared";

type Active = "home" | "pricing" | "none";
const LINKS: { key: string; label: string; href: string }[] = [
  { key: "features", label: "Features", href: "/#features" },
  { key: "shops", label: "Shop types", href: "/#shops" },
  { key: "pricing", label: "Pricing", href: "/pricing" },
];

/** SiteNav.dc.html: 34px logo mark, text links with a pill on the current page, Log in + Start free on the right. */
export function SiteHeader({ active = "none" }: { active?: Active }) {
  return (
    <header className="relative z-[2] border-b border-line bg-paper/90 text-ink">
      <nav aria-label="Main" className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-7 gap-y-2 px-6 py-3.5">
        <Link href="/" className="inline-flex items-center gap-2.5 text-ink no-underline">
          <Logo />
          <span className="font-heading text-xl font-bold tracking-[-0.02em]">Garage OS</span>
        </Link>
        <div className="flex flex-wrap items-center gap-1">
          {LINKS.map((l) => {
            const on = l.key === active;
            return (
              <Link key={l.key} href={l.href} aria-current={on ? "page" : undefined}
                className={`rounded-[10px] px-3 py-2 text-[15px] no-underline ${on ? "bg-[#efece5] font-semibold text-ink" : "font-medium text-ink-2 hover:bg-[#efece5]"}`}>{l.label}</Link>
            );
          })}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Link href="/login" className="inline-flex min-h-11 items-center rounded-xl px-3.5 text-[15px] font-semibold text-ink no-underline hover:bg-[#efece5]">Log in</Link>
          <Link href="/signup" className="inline-flex min-h-11 items-center rounded-xl bg-accent px-[18px] text-[15px] font-semibold text-white no-underline hover:bg-accent-dark">Start free</Link>
        </div>
      </nav>
    </header>
  );
}

/** SiteFooter.dc.html. Only links to pages that exist; the canvas legal line has placeholders, so it is not invented here. */
export function SiteFooter() {
  const wa = whatsappHref();
  const cols = [
    { title: "Product", links: [["Features", "/#features"], ["Pricing", "/pricing"], ["Shop types", "/#shops"]] },
    { title: "Account", links: [["Log in", "/login"], ["Staff login", "/login/staff"], ["Start free", "/signup"], ["Forgot password", "/forgot-password"]] },
    { title: "Legal", links: [["Terms", "/terms"], ["Privacy", "/privacy"]] },
  ];
  return (
    <footer className="bg-night text-night-text">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-12 px-6 pb-8 pt-16">
        <div className="flex flex-wrap gap-12">
          <div className="flex max-w-[320px] flex-[1_1_260px] flex-col gap-3.5">
            <Link href="/" className="inline-flex items-center gap-2.5 text-night-text no-underline">
              <Logo size={32} />
              <span className="font-heading text-xl font-bold tracking-[-0.02em]">Garage OS</span>
            </Link>
            <p className="m-0 text-[15px] leading-[1.6] text-night-muted">Job cards, GST bills, UPI and udhaar for Indian garages. One screen, any phone.</p>
            {wa && <a href={wa} rel="noopener" className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-night-text no-underline"><Icon d={ICON.chat} />Talk to us on WhatsApp</a>}
          </div>
          <div className="grid flex-[3_1_600px] grid-cols-[repeat(auto-fit,minmax(min(150px,100%),1fr))] gap-8">
            {cols.map((c) => (
              <div key={c.title} className="flex flex-col gap-2.5">
                <h2 className="mb-1 mt-0 font-sans text-[13px] font-semibold uppercase tracking-[.08em] text-night-muted">{c.title}</h2>
                {c.links.map(([label, href]) => <Link key={label} href={href} className="text-[15px] leading-[1.4] text-night-text no-underline hover:underline">{label}</Link>)}
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-x-8 gap-y-4 border-t border-night-line pt-6 text-[13px] text-night-muted">
          <span>© 2026 Garage OS</span>
          <span>Made in India, for Indian garages</span>
        </div>
      </div>
    </footer>
  );
}

export function Shell({ children, active = "none" }: { children: ReactNode; active?: Active }) {
  return <><SiteHeader active={active} /><div className="font-sans">{children}</div><SiteFooter /></>;
}
