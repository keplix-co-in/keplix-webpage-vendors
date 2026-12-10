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

export function rupeesToPaise(input: string): number | null {
  const n = Number(input.replace(/[,₹\s]/g, ""));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}
