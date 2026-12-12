/** Pure rules shared by the auth/setup forms, kept here so they can be unit-tested. */
export const UPI_RE = /^[\w.\-]{2,}@[a-zA-Z]{2,}$/;
export const IFSC_RE = /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/;
export const PHONE_RE = /^(\+?91)?[6-9]\d{9}$/;

/** Client-side login lock. Supabase's own rate limit is the real control; this is the friendly UI. */
export const MAX_FAILS = 5; // wrong passwords before the 15-minute lock
export const LOCK_MS = 15 * 60_000;
export type Fails = { n: number; until: number };

/** Count one more wrong password; the 5th starts a 15-minute lock. */
export function addFail(f: Fails, now: number): Fails {
  const n = f.n + 1;
  return { n, until: n >= MAX_FAILS ? now + LOCK_MS : 0 };
}

/** A stored lock that has run out is treated as a fresh start. */
export function freshFails(f: Fails, now: number): Fails {
  return f.until && f.until < now ? { n: 0, until: 0 } : f;
}
