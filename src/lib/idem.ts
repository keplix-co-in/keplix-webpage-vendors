// Idempotency-Key for the posts that move money (bill, payment, expense, supplier payment, advance refund) or stock.
// One key per submit attempt: the same request (same path + same body) that is still in flight, or that failed,
// reuses its key for a few minutes, so a double click or a retry on a flaky network cannot post twice. A success clears it, so the
// next real entry gets a fresh key.
const MONEY_POSTS = [
  /^\/bills$/, /^\/jobs\/[^/?]+\/bill$/, /^\/jobs\/quick$/, /^\/bills\/[^/?]+\/payments$/,
  /^\/expenses$/, /^\/suppliers\/[^/?]+\/payments$/, /^\/jobs\/[^/?]+\/advance\/refund$/,
  /^\/udhaar\/customers\/[^/?]+\/(pay|opening|write-off)$/, /^\/payments\/[^/?]+\/reverse$/, /^\/cash\/adjustments$/,
  /^\/purchases$/, /^\/purchases\/returns$/, /^\/purchases\/[^/?]+\/cancel$/,
  /^\/parts\/[^/?]+\/adjust$/, // a stock correction is a signed change: a double tap must not apply it twice
];
// after this long without a try, the same entry is taken as a new one, not replayed (e.g. the same expense again in the evening)
export const IDEM_TTL_MS = 3 * 60 * 1000;
const open = new Map<string, { k: string; at: number }>();
const uuid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`);

export const isMoneyPost = (method: string | undefined, path: string) => (method ?? "GET").toUpperCase() === "POST" && MONEY_POSTS.some((r) => r.test(path.split("?")[0] ?? path));

/** The key for this attempt; the same one while the identical request has not succeeded yet. */
export function idemKey(path: string, payload: unknown): string {
  const id = `${path}|${typeof payload === "string" ? payload : JSON.stringify(payload ?? null)}`;
  const prev = open.get(id);
  const k = prev && Date.now() - prev.at < IDEM_TTL_MS ? prev.k : uuid();
  open.set(id, { k, at: Date.now() });
  return k;
}
export function idemDone(path: string, payload: unknown) { open.delete(`${path}|${typeof payload === "string" ? payload : JSON.stringify(payload ?? null)}`); }
