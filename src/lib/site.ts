/** The public website: its address, the pages search engines may show, and the contact details printed on them. */
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://garage-os.example.com").replace(/\/$/, "");
export const PUBLIC_PAGES = ["/", "/help", "/terms", "/privacy"] as const;

export const COMPANY = "Keplix Private Limited";
export const ADDRESS = "9/2659, Kailash Nagar, Gandhi Nagar, Delhi 110031";
export const SUPPORT_EMAIL = "support@keplix.co.in";
export const PRIVACY_EMAIL = "privacy@keplix.co.in";

/** Prices and limits shown to the public. The server decides what is really charged and allowed (garage-os-backend settings PLANS). */
export const TRIAL_DAYS = 30;
export const SITE_PLANS = [
  { name: "Workshop Starter", rupees: 999, for: "Job cards, bills, dues and attendance" },
  { name: "Workshop Pro", rupees: 2499, for: "Everything, with stock, reminders, salary and reports" },
] as const;
/** [what you get, Workshop Starter, Workshop Pro] */
