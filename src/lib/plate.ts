/** Normalize to uppercase, no spaces/hyphens (matches backend storage). */
export function normalizePlate(input: string): string {
  return input.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

/** Display like "MH 12 AB 1234"; falls back to the normalized string when not a standard plate. */
export function formatPlate(input: string | null | undefined): string {
  if (!input) return "—";
  const n = normalizePlate(input);
  const m = /^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{4})$/.exec(n);
  return m ? `${m[1]} ${m[2]} ${m[3]} ${m[4]}` : n;
}
