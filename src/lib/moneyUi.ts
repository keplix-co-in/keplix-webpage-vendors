import { mobile10 } from "./phone";
/** Shared helpers for the money pages (bill numbers, amount in words, CSV). */

/** Financial year label for a date: Apr-Mar, e.g. 9 Dec 2026 -> "26-27". */
export function fyLabel(iso: string | null | undefined): string {
  const d = iso ? new Date(iso) : new Date();
  const ist = new Date(d.getTime() + 5.5 * 3600_000);
  const y = ist.getUTCMonth() >= 3 ? ist.getUTCFullYear() : ist.getUTCFullYear() - 1;
  return `${String(y).slice(2)}-${String(y + 1).slice(2)}`;
}
/** The invoice number as the server issued it (garage prefix included); the plain series is only a fallback. */
export const billNo = (n: number | undefined | null, issuedAt?: string | null, invoiceNo?: string | null) => invoiceNo || `INV/${fyLabel(issuedAt)}/${String(n ?? 0).padStart(4, "0")}`;

/** What the paper is called: only a Regular GST garage issues a tax invoice. */
export const docTitle = (gstType?: string | null) => (gstType === "regular" ? "Tax invoice" : gstType === "composition" ? "Bill of supply" : "Bill");
export const GST_DECLARATION: Record<string, string> = {
  composition: "Composition taxable person, not eligible to collect tax on supplies.",
  unregistered: "This garage is not registered for GST, so no tax is charged.",
};

/** Walk-in customers without a phone are stored with a 0000 placeholder number: never show it. */
export const shownPhone = (p: string | null | undefined) => (p && !p.startsWith("0000") ? p : "");

const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
function below1000(n: number): string {
  const h = Math.floor(n / 100); const r = n % 100;
  const t = r < 20 ? ONES[r]! : `${TENS[Math.floor(r / 10)]}${r % 10 ? `-${ONES[r % 10]}` : ""}`;
  return [h ? `${ONES[h]} hundred` : "", t].filter(Boolean).join(" ");
}
/** "Four thousand four hundred eighty-four rupees only" (Indian lakh/crore). */
export function amountInWords(paise: number): string {
  let rupees = Math.floor(Math.abs(paise) / 100); const ps = Math.abs(paise) % 100;
  if (rupees === 0 && ps === 0) return "Zero rupees only";
  const parts: string[] = [];
  const crore = Math.floor(rupees / 10_000_000); rupees %= 10_000_000;
  const lakh = Math.floor(rupees / 100_000); rupees %= 100_000;
  const th = Math.floor(rupees / 1000); rupees %= 1000;
  if (crore) parts.push(`${below1000(crore)} crore`);
  if (lakh) parts.push(`${below1000(lakh)} lakh`);
  if (th) parts.push(`${below1000(th)} thousand`);
  if (rupees) parts.push(below1000(rupees));
  const w = `${parts.join(" ")} rupees${ps ? ` and ${below1000(ps)} paise` : ""} only`;
  return w.charAt(0).toUpperCase() + w.slice(1);
}

export function downloadCsv(name: string, rows: Record<string, string | number>[]) {
  if (rows.length === 0) return;
  const cols = Object.keys(rows[0]!);
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c] ?? "")).join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

/** wa.me link; digits only, India country code added to 10-digit numbers. Masked numbers fall back to the contact picker. */
export function waLink(phone: string | null | undefined, text: string) {
  // mobile10 also handles "+91 98765 43210" and "09876543210", which a bare 10-digit check left without a recipient.
  const d = mobile10(phone);
  const num = d ? `91${d}` : "";
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}
export const fmtDay = (iso: string) => new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
export const fmtDayLong = (iso: string) => new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
