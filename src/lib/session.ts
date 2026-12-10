import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const STAFF_KEY = "garage-os-staff-token";
let sb: SupabaseClient | null = null;

export function supabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  sb ??= createClient(url, key);
  return sb;
}

export function setStaffToken(t: string | null) {
  if (typeof window === "undefined") return;
  if (t) localStorage.setItem(STAFF_KEY, t);
  else localStorage.removeItem(STAFF_KEY);
}

/** Staff token wins if present; otherwise the Supabase session access token. */
export async function getToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const staff = localStorage.getItem(STAFF_KEY);
  if (staff) return staff;
  const c = supabase();
  if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function signOut() {
  setStaffToken(null);
  await supabase()?.auth.signOut();
}
