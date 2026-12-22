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

/** Signed in with a staff phone + PIN (not the owner's Google/email login). */
export const isStaffSession = () => typeof window !== "undefined" && !!localStorage.getItem(STAFF_KEY);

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

/** Customer data kept on this device (bill draft, signup draft, recent searches): wiped at sign-out so the next person on a shared phone/PC sees none of it. */
const DEVICE_KEYS = ["keplix.billdraft", "gos_signup_draft", "gos-recent-searches"];
export async function signOut() {
  setStaffToken(null);
  if (typeof window !== "undefined") for (const k of DEVICE_KEYS) { try { localStorage.removeItem(k); } catch { /* private mode */ } }
  await supabase()?.auth.signOut();
}
