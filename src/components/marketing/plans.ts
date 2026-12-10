import { formatPaise } from "@/lib/money";

/** Yearly = 10 months of monthly price (2 months free). */
export function yearlyPaise(monthly: number) { return monthly * 10; }
/** GST on plan prices is 18%, added at checkout. */
export const GST_PCT = 18;
export function withGstPaise(base: number) { return Math.round((base * (100 + GST_PCT)) / 100); }

export interface Plan {
  key: "free" | "starter" | "business" | "multi";
  name: string; who: string; monthly: number | null; lead: string; items: string[]; cta: string; popular?: boolean; forHome: string;
}
/** Approved plan copy (Pricing.dc.html). Prices are in paise; there is no plans API, so this is the single source for the site. */
export const PLANS: Plan[] = [
  { key: "free", name: "Free", who: "For a one-person garage starting out", monthly: 0, lead: "Includes", cta: "Start free",
    items: ["40 job cards a month", "GST bills with your UPI QR", "Udhaar list", "Share from your own WhatsApp", "1 login"],
    forHome: "1 login and 40 job cards a month. GST bills with your UPI QR." },
  { key: "starter", name: "Starter", who: "For a garage with a helper or two", monthly: 49900, lead: "Everything in Free, plus", cta: "Start Starter",
    items: ["Unlimited job cards", "Estimate approval links", "Automatic WhatsApp updates", "300 messages a month", "Automatic udhaar reminders", "2 logins, standard roles"],
    forHome: "2 logins. Unlimited job cards, estimate approval links, udhaar reminders." },
  { key: "business", name: "Business", who: "For a busy garage with staff", monthly: 99900, lead: "Everything in Starter, plus", cta: "Try free for 30 days", popular: true,
    items: ["Custom roles you control", "Parts and stock", "Daily closing and reports", "800 messages a month", "Service reminders", "5 logins, extra ₹99 each"],
    forHome: "5 logins (+₹99 each). Your own roles, parts and stock, daily hisab and reports." },
  { key: "multi", name: "Multi-branch", who: "For two or more branches", monthly: null, lead: "Everything in Business, plus", cta: "Talk to us on WhatsApp",
    items: ["Branch-wise numbers", "Staff per branch", "Owner view across branches", "Help moving your data"] , forHome: "" },
];

export const rupees = (paise: number) => formatPaise(paise);
export const perMonthYearly = (monthly: number) => rupees(Math.round(yearlyPaise(monthly) / 12 / 100) * 100);

export const COMPARE_ROWS: ({ group: string } | { f: string; a: string; b: string; c: string })[] = [
  { group: "Jobs and bills" },
  { f: "Job cards", a: "40 / month", b: "Unlimited", c: "Unlimited" },
  { f: "GST bills (tax invoice, bill of supply, plain)", a: "Yes", b: "Yes", c: "Yes" },
  { f: "UPI QR on every bill", a: "Yes", b: "Yes", c: "Yes" },
  { f: "Estimate approval links", a: "—", b: "Yes", c: "Yes" },
  { group: "Customers and messages" },
  { f: "WhatsApp messages", a: "From your own phone", b: "300 / month", c: "800 / month" },
  { f: "Udhaar reminders", a: "Manual", b: "Automatic", c: "Automatic" },
  { f: "Service reminders", a: "—", b: "—", c: "Yes" },
  { group: "Team and stock" },
  { f: "Logins", a: "1", b: "2", c: "5 (+₹99 each)" },
  { f: "Roles and permissions", a: "—", b: "Standard roles", c: "Custom roles" },
  { f: "Parts and stock", a: "—", b: "—", c: "Yes" },
  { f: "Daily closing and monthly report", a: "—", b: "—", c: "Yes" },
  { group: "Your data" },
  { f: "Export customers, bills and udhaar", a: "Yes", b: "Yes", c: "Yes" },
  { f: "Daily backup, data stored in India", a: "Yes", b: "Yes", c: "Yes" },
];
