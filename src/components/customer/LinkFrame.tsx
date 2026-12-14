"use client";
import type { ReactNode } from "react";
import Link from "next/link";

/**
 * Shared frame for the pages a garage's customer opens from a WhatsApp or SMS link (no login): C-Estimate, C-Bill, C-Paid, C-Status,
 * C-Review, C-Book, C-BookDone, C-Udhaar. Phone first (390px). Added 2026-12-14 (Customer links p13).
 */
export const card = "flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4";
export const btnDark = "inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl border-0 bg-ink px-4 text-[15px] font-semibold text-paper no-underline disabled:opacity-50";
export const btnAccent = "inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl border-0 bg-accent px-4 text-[15px] font-semibold text-white no-underline disabled:opacity-50";
export const btnLine = "inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink no-underline";

export interface LinkGarage { name: string; city?: string | null; address?: string | null; phone?: string | null }

export function LinkFrame({ garage, children }: { garage?: LinkGarage | null; children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col bg-paper text-ink">
      <header className="flex items-center gap-3 bg-night px-5 py-4 text-night-text">
        <span className="grid size-[38px] flex-none place-items-center rounded-[10px] bg-accent font-heading text-lg font-bold text-white" aria-hidden>{(garage?.name ?? "K").charAt(0).toUpperCase()}</span>
        <div className="flex min-w-0 flex-1 flex-col"><span className="truncate font-heading text-lg font-bold">{garage?.name ?? "KEPLIX"}</span>{garage?.city && <span className="text-[13px] text-night-muted">{garage.city}</span>}</div>
      </header>
      <main className="flex flex-1 flex-col gap-3.5 p-4">{children}</main>
      <footer className="flex flex-col items-center gap-1 py-3.5 text-center text-xs text-muted">
        <Link href="/customer-privacy" className="underline">How the garage uses your details</Link>
        <span>Made with KEPLIX</span>
      </footer>
    </div>
  );
}

/** Link not valid / expired / loading states, in plain words. */
export function LinkState({ loading, error }: { loading?: boolean; error?: unknown }) {
  if (loading) return <LinkFrame><p className="p-2 text-sm text-muted" aria-live="polite">Loading…</p></LinkFrame>;
  const msg = error instanceof Error && error.message ? error.message : "";
  return (
    <LinkFrame>
      <section role="alert" className={`${card} items-center text-center`}>
        <h1 className="m-0 font-heading text-xl font-bold">We could not open this link</h1>
        <p className="m-0 text-sm text-ink-2">{/expired|valid|not found/i.test(msg) ? msg : "It may have expired. Please ask the garage to send it again."}</p>
      </section>
    </LinkFrame>
  );
}

export const callHref = (phone?: string | null) => (phone ? `tel:${phone}` : undefined);
export const waHref = (phone?: string | null) => { const d = (phone ?? "").replace(/\D/g, ""); return d ? `https://wa.me/${d.length === 10 ? `91${d}` : d}` : undefined; };
export const mapsHref = (g?: LinkGarage | null) => (g?.address || g?.name ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([g?.name, g?.address ?? g?.city].filter(Boolean).join(", "))}` : undefined);
export const fmtDay = (iso: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", ...o });
export const fmtTimeIST = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }).toLowerCase();
