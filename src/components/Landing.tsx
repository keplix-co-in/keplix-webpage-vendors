"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/session";
import { WelcomeBoard } from "@/components/auth/boards/Welcome";
import { OfflineGuard, Phone } from "@/components/auth/kit";

const LABELS = ["Every job in one place", "GST bills and UPI", "Stock and staff"];

/** Welcome board: three slides, Sign in / Sign up. Signed-in users go straight to /app. */
export function Landing() {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => { void getToken().then((t) => { if (t) router.replace("/app"); }); }, [router]);
  useEffect(() => {
    if (paused || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((n) => (n + 1) % LABELS.length), 5000);
    return () => clearTimeout(t);
  }, [i, paused]);

  const dots = LABELS.map((l, k) => ({
    label: `Slide ${k + 1}: ${l}`, cur: i === k ? "true" : "false",
    w: i === k ? "30px" : "10px", bg: i === k ? "#c2410c" : "#d4cec2",
    pick: () => { setPaused(true); setI(k); },
  }));
  return <OfflineGuard><Phone bare><WelcomeBoard v={{ s0: i === 0, s1: i === 1, s2: i === 2, dots }} /></Phone></OfflineGuard>;
}
