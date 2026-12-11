"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/session";
import { ICON, Icon, dotsNight } from "@/components/marketing/shared";

const SLIDES = [
  { icon: ICON.wrench, title: "Every job in one place", body: "Job cards, photos and estimates. Your mechanics see their work. The customer approves from their phone." },
  { icon: ICON.cash, title: "GST bills and UPI", body: "Make a GST bill in a minute. The customer pays straight to your UPI ID. KEPLIX takes ₹0 of it." },
  { icon: ICON.lock, title: "Stock and staff", body: "Know what parts you have. Give each person a PIN and only the screens their role needs." },
];
const btn = "inline-flex min-h-14 w-full items-center justify-center rounded-2xl px-6 text-lg font-semibold no-underline";

/** Login landing. Signed-in users go straight to /app. */
export function Landing() {
  const router = useRouter();
  const scroller = useRef<HTMLUListElement>(null);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => { void getToken().then((t) => { if (t) router.replace("/app"); }); }, [router]);

  function go(n: number) {
    const el = scroller.current; if (!el) return;
    el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
  }
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => go((i + 1) % SLIDES.length), 5000);
    return () => clearInterval(t);
  }, [i, paused]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col gap-6 px-6 pb-8 pt-8 text-ink">
      {/* eslint-disable-next-line @next/next/no-img-element -- static brand logo, copied from keplix-website/public */}
      <img src="/keplix-logo.png" alt="KEPLIX" width={160} height={48} className="h-12 w-auto" />
      <div className="flex flex-1 flex-col justify-center gap-5">
        <ul ref={scroller} aria-label="What KEPLIX does" className="m-0 flex list-none snap-x snap-mandatory overflow-x-auto p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          onPointerDown={() => setPaused(true)} onFocus={() => setPaused(true)}>
          {SLIDES.map((s, n) => (
            <li key={s.title} aria-roledescription="slide" aria-label={`${n + 1} of ${SLIDES.length}`} className="w-full flex-none snap-center">
              <div className="flex flex-col gap-4 rounded-3xl p-7 text-night-text" style={dotsNight}>
                <span className="grid size-14 place-items-center rounded-2xl bg-accent text-white"><Icon d={s.icon} size={28} stroke={1.8} /></span>
                <h1 className="m-0 text-balance font-heading text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">{s.title}</h1>
                <p className="m-0 text-[17px] leading-[1.55] text-night-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="flex justify-center gap-2" role="group" aria-label="Choose a slide">
          {SLIDES.map((s, n) => (
            <button key={s.title} type="button" aria-label={`Slide ${n + 1}`} aria-current={n === i} onClick={() => { setPaused(true); go(n); }}
              className="grid size-6 place-items-center"><span className={`h-2 rounded-full transition-all ${n === i ? "w-6 bg-accent" : "w-2 bg-line-strong"}`} /></button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Link href="/login" className={`${btn} bg-accent text-white hover:bg-accent-dark`}>Sign in</Link>
        <Link href="/signup" className={`${btn} border border-line-strong bg-white text-ink hover:bg-paper`}>Sign up</Link>
      </div>
    </main>
  );
}
