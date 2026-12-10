"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { setStaffToken } from "@/lib/session";
import { Button, ErrorNote, Field, Input, Loading } from "@/components/ui";

export function JoinForm({ token }: { token: string }) {
  const router = useRouter();
  const info = useQuery({ queryKey: ["invite", token], queryFn: () => api.invite(token), retry: false });
  const [pin, setPin] = useState(""); const [pin2, setPin2] = useState("");
  const [err, setErr] = useState<unknown>(null); const [busy, setBusy] = useState(false);

  if (info.isLoading) return <Loading />;
  if (info.error) return <div className="mt-6"><ErrorNote error={info.error} /><p className="mt-2 text-sm text-muted">This invite may have expired. Ask your owner for a new one.</p></div>;

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    if (!/^\d{6}$/.test(pin)) return setErr(new Error("PIN must be 6 digits"));
    if (pin !== pin2) return setErr(new Error("PINs do not match"));
    setBusy(true);
    try { const { token: t } = await api.acceptInvite(token, pin); setStaffToken(t); router.push("/app/today"); }
    catch (x) { setErr(x); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <p className="text-muted">{info.data?.staffName}, you are joining <strong>{info.data?.garageName}</strong>. Set a 6-digit PIN.</p>
      <Field label="PIN"><Input type="password" inputMode="numeric" maxLength={6} required value={pin} onChange={(e) => setPin(e.target.value)} className="font-mono tracking-widest" /></Field>
      <Field label="Repeat PIN"><Input type="password" inputMode="numeric" maxLength={6} required value={pin2} onChange={(e) => setPin2(e.target.value)} className="font-mono tracking-widest" /></Field>
      <ErrorNote error={err} />
      <Button type="submit" disabled={busy} className="w-full">Set PIN and continue</Button>
    </form>
  );
}
