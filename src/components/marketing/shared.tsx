import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

/** Dotted backgrounds from the canvas (.gos-dots / .gos-dots-night). globals.css is owned elsewhere, so inline. */
export const dotsLight: CSSProperties = { backgroundImage: "radial-gradient(rgba(23,20,15,.09) 1px,transparent 1px)", backgroundSize: "22px 22px" };
export const dotsNight: CSSProperties = { backgroundColor: "#16130e", backgroundImage: "radial-gradient(rgba(237,232,223,.08) 1px,transparent 1px)", backgroundSize: "22px 22px" };

/** Optional WhatsApp contact. No number is invented: the buttons only render when the owner sets it. */
export function whatsappHref(): string | null {
  const n = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  return n ? `https://wa.me/${n}` : null;
}

export function Logo({ size = 34, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true" className={className}>
      <rect width="34" height="34" rx="9" fill="#c2410c" />
      {/* KEPLIX "K" mark (was the old Garage OS "G"). */}
      <path d="M12 9v16M23 9l-8.5 8L23 25" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Icon({ d, size = 18, stroke = 2, className = "" }: { d: string; size?: number; stroke?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={d} />
    </svg>
  );
}
export const ICON = {
  arrow: "M5 12h14M13 6l6 6-6 6",
  check: "M5 12l5 5 9-10",
  x: "M6 6l12 12M18 6L6 18",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  wrench: "M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7V21h3.3l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z",
  chat: "M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z",
  back: "M19 12H5M11 6l-6 6 6 6",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  cash: "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
};

/** Indian plate badge as drawn in the canvas (IND strip + mono plate). */
export function Plate({ plate, tone = "light", size = "md" }: { plate: string; tone?: "light" | "night"; size?: "sm" | "md" | "lg" }) {
  const s = { sm: "text-[10px] border-[1.5px] rounded-[4px]", md: "text-sm border-2 rounded-md", lg: "text-[15px] border-2 rounded-md" }[size];
  return (
    <span className={`inline-flex items-stretch overflow-hidden bg-white font-mono font-semibold tracking-[.06em] text-ink whitespace-nowrap ${s} ${tone === "night" ? "border-night-text" : "border-ink"}`}>
      <span className={`flex items-end bg-[#1d3f99] px-[3px] pb-[2px] text-white ${size === "sm" ? "text-[6px] px-[2px] pb-0" : "text-[8px]"}`} aria-hidden>IND</span>
      <span className={size === "sm" ? "px-[5px] py-px" : "px-2 py-0.5"}>{plate}</span>
    </span>
  );
}

export function Pill({ children, bg, fg }: { children: ReactNode; bg: string; fg: string }) {
  return <span className="rounded-full px-2.5 py-[3px] text-xs font-semibold" style={{ background: bg, color: fg }}>{children}</span>;
}

/** Buttons in the canvas marketing scale (48 to 52px tall, 12 to 14px radius). */
export function CtaLink({ href, children, variant = "accent", size = "md", className = "" }: { href: string; children: ReactNode; variant?: "accent" | "white" | "night-ghost" | "dark"; size?: "md" | "lg"; className?: string }) {
  const v = {
    accent: "bg-accent text-white hover:bg-accent-dark",
    white: "border border-line-strong bg-white text-ink hover:bg-paper",
    "night-ghost": "border border-[#5a5145] text-night-text hover:bg-night-2",
    dark: "bg-ink text-paper hover:bg-night-2",
  }[variant];
  const h = size === "lg" ? "min-h-[52px] rounded-[14px] px-6 text-base" : "min-h-12 rounded-xl px-[18px] text-[15px]";
  const external = href.startsWith("http");
  const cls = `inline-flex items-center justify-center gap-2.5 font-semibold no-underline ${v} ${h} ${className}`;
  return external ? <a href={href} className={cls} rel="noopener">{children}</a> : <Link href={href} className={cls}>{children}</Link>;
}
