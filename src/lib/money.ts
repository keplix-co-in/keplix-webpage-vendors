/** Format integer paise as ₹ with Indian digit grouping. Missing (RBAC-stripped) values show "—". */
export function formatPaise(paise: number | null | undefined, opts: { decimals?: boolean } = {}): string {
  if (paise === null || paise === undefined || Number.isNaN(paise)) return "—";
  const neg = paise < 0;
  const abs = Math.abs(Math.round(paise));
  const rupees = Math.floor(abs / 100);
  const p = abs % 100;
  let s = String(rupees);
  if (s.length > 3) {
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    s = `${rest},${last3}`;
  }
  const dec = p !== 0 || opts.decimals ? `.${String(p).padStart(2, "0")}` : "";
  return `${neg ? "-" : ""}₹${s}${dec}`;
}

/** Largest amount we accept from a typed field: 10 crore rupees. */
const MAX_RUPEES = 10_00_00_000;

/**
 * Typed rupees -> integer paise, or null when it is not a plain amount.
 * Accepts "18,000", "₹18,000/-", "500.5", "0.05"; rejects "1e3", "-5", "12abc", "1.005" and anything above 10 crore.
 * Integer math on the digits, so there is no float rounding (1.005 * 100 = 100.49999...).
 */
export function rupeesToPaise(input: string): number | null {
  const t = input.replace(/[,₹\s]/g, "").replace(/\/-$/, "");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const [r, f = ""] = t.split(".");
  const rupees = Number(r);
  if (!Number.isSafeInteger(rupees) || rupees > MAX_RUPEES) return null;
  const paise = rupees * 100 + Number(f.padEnd(2, "0"));
  return paise > MAX_RUPEES * 100 ? null : paise;
}
