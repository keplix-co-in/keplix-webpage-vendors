"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { setStaffToken, supabase } from "@/lib/session";
import { Button, ErrorNote, Field, Input, Select } from "@/components/ui";

export function SignupForm() {
  const router = useRouter();
  const [f, setF] = useState({ ownerName: "", email: "", password: "", garageName: "", phone: "", city: "", gstType: "unregistered" });
  const [err, setErr] = useState<unknown>(null); const [busy, setBusy] = useState(false); const [note, setNote] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null); setNote("");
    try {
      const c = supabase(); if (!c) throw new Error("Sign-up is not configured");
      setStaffToken(null);
      const { data, error } = await c.auth.signUp({ email: f.email, password: f.password, options: { data: { name: f.ownerName } } });
      if (error) throw error;
      if (!data.session) { setNote("Check your email to confirm your account, then log in."); return; }
      await api.createGarage({ garageName: f.garageName, ownerName: f.ownerName, phone: f.phone, city: f.city, gstType: f.gstType });
      router.push("/app/today");
    } catch (x) { setErr(x); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <Field label="Your name"><Input required value={f.ownerName} onChange={set("ownerName")} /></Field>
      <Field label="Email"><Input type="email" required autoComplete="email" value={f.email} onChange={set("email")} /></Field>
      <Field label="Password"><Input type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={set("password")} /></Field>
      <Field label="Garage name"><Input required value={f.garageName} onChange={set("garageName")} /></Field>
      <Field label="Phone"><Input type="tel" inputMode="numeric" required value={f.phone} onChange={set("phone")} /></Field>
      <Field label="City"><Input required value={f.city} onChange={set("city")} /></Field>
      <Field label="GST"><Select value={f.gstType} onChange={set("gstType")}><option value="unregistered">Not registered</option><option value="composition">Composition</option><option value="regular">Regular</option></Select></Field>
      <ErrorNote error={err} />
      {note && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-ok">{note}</p>}
      <Button type="submit" disabled={busy} className="w-full">Create garage</Button>
    </form>
  );
}
