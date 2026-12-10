"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { setStaffToken, supabase } from "@/lib/session";
import { Button, ErrorNote, Field, Input } from "@/components/ui";

export function LoginForm() {
  const router = useRouter();
  const [tab, setTab] = useState<"owner" | "staff">("owner");
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [phone, setPhone] = useState(""); const [pin, setPin] = useState("");
  const [err, setErr] = useState<unknown>(null); const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<void>) {
    setBusy(true); setErr(null);
    try { await fn(); router.push("/app/today"); } catch (e) { setErr(e); } finally { setBusy(false); }
  }
  const owner = (e: React.FormEvent) => { e.preventDefault(); void run(async () => {
    const c = supabase(); if (!c) throw new Error("Sign-in is not configured");
    setStaffToken(null);
    const { error } = await c.auth.signInWithPassword({ email, password }); if (error) throw error;
  }); };
  const staff = (e: React.FormEvent) => { e.preventDefault(); void run(async () => {
    const { token } = await api.staffLogin({ phone, pin }); setStaffToken(token);
  }); };
  const google = async () => {
    const c = supabase(); if (!c) return setErr(new Error("Sign-in is not configured"));
    setStaffToken(null);
    await c.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/app/today` } });
  };

  return (
    <div className="mt-6">
      <div role="tablist" className="mb-4 grid grid-cols-2 rounded-lg border border-line bg-card p-1 text-sm">
        <button role="tab" aria-selected={tab === "owner"} onClick={() => setTab("owner")} className={`rounded-md py-2 ${tab === "owner" ? "bg-night text-white" : ""}`}>Owner</button>
        <button role="tab" aria-selected={tab === "staff"} onClick={() => setTab("staff")} className={`rounded-md py-2 ${tab === "staff" ? "bg-night text-white" : ""}`}>Staff login</button>
      </div>
      <div className="space-y-4">
        {tab === "owner" ? (
          <form onSubmit={owner} className="space-y-4">
            <Field label="Email"><Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <Field label="Password"><Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            <ErrorNote error={err} />
            <Button type="submit" disabled={busy} className="w-full">Log in</Button>
            <Button type="button" variant="ghost" onClick={google} className="w-full">Continue with Google</Button>
            <p className="text-sm text-muted">New here? <Link href="/signup" className="text-accent-dark underline">Create a garage</Link></p>
          </form>
        ) : (
          <form onSubmit={staff} className="space-y-4">
            <Field label="Phone"><Input type="tel" inputMode="numeric" required autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            <Field label="6-digit PIN"><Input type="password" inputMode="numeric" pattern="\d{6}" maxLength={6} required value={pin} onChange={(e) => setPin(e.target.value)} className="font-mono tracking-widest" /></Field>
            <ErrorNote error={err} />
            <Button type="submit" disabled={busy} className="w-full">Log in</Button>
          </form>
        )}
      </div>
    </div>
  );
}
