"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { FORBIDDEN_EVENT } from "@/lib/api";

export function Providers({ children }: { children: ReactNode }) {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1, refetchOnWindowFocus: false } } }));
  // A 403 from any call usually means the role changed: re-read /me (at most once every 5 s) so nav and buttons follow.
  useEffect(() => {
    let last = 0;
    const onForbidden = () => { const t = Date.now(); if (t - last < 5000) return; last = t; void qc.invalidateQueries({ queryKey: ["me"] }); };
    window.addEventListener(FORBIDDEN_EVENT, onForbidden);
    return () => window.removeEventListener(FORBIDDEN_EVENT, onForbidden);
  }, [qc]);
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}
