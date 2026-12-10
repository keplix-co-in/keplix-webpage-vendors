/** Garage dates are IST calendar days (YYYY-MM-DD), matching the backend. */
export const todayIST = (now: number = Date.now()) => new Date(now + 5.5 * 3600_000).toISOString().slice(0, 10);
export const monthIST = (now: number = Date.now()) => todayIST(now).slice(0, 7);
export const monthStartIST = (now: number = Date.now()) => `${monthIST(now)}-01`;
export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}
export const fmtDate = (d: string | null | undefined) => (d ? new Date(d.length === 10 ? `${d}T00:00:00+05:30` : d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const fmtTime = (d: string) => new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
/** <input type="datetime-local"> value (IST wall clock) -> ISO instant. */
export const istLocalToIso = (v: string) => new Date(`${v}:00+05:30`).toISOString();
/** Quantity: up to 3 decimals, no trailing zeros. */
export const fmtQty = (n: number | null | undefined) => (n === null || n === undefined || Number.isNaN(n) ? "—" : String(Math.round(n * 1000) / 1000));
