import { tk } from "@/lib/i18n";
import { ApiError } from "@/lib/api";
import { HI_ERRORS } from "@/lib/hiErrors";

type Tr = (en: string, vars?: Record<string, string | number | null | undefined>) => string;

/** Sentences the server builds with a name, a sum or a number inside. The order matters: the first match wins. */
export const SERVER_PATTERNS = [
  tk("Your plan allows {a} staff logins. Move to the Workshop Pro plan for unlimited logins."),
  tk("{a} has not answered the {b} estimate"), tk("{a} asked for {b}"), tk("Your part request: {a}"), tk("{a} says they paid {b} by UPI"),
  tk("{a} has owed {b} for {c} days"), tk("{a} is given to you"), tk("{a} marked {b} as ready"), tk("{a} has not set a PIN yet"),
  tk("Invite sent {a}"), tk("Your free trial ends in {a} days"), tk("Your free trial ends in {a} day"), tk("After that you can open your saved records but not add new work"),
  tk("Your free trial or plan has ended. Choose a plan to add new work. Your saved records are safe."), tk("This is not in your plan. It comes with the Workshop Pro plan."),
  tk("For J-{a}"), tk("sent {a} h ago"), tk("by {a}"), tk("By {a}"),
  tk("Due in {a} days"), tk("Overdue {a} days"), tk("Every {a} months or {b} km"), tk("last {a}"), tk("now {a} km"), tk("Not visited in {a} months"),
];
/** Whole texts the server sends as they are. Listed here so the Hindi test finds a missing one. */
export const SERVER_TEXTS = [
  // how long records are kept (Settings > Data)
  tk("Bills and payments"), tk("8 years"), tk("Tax law asks you to keep them."), tk("Customer details"), tk("Until the customer asks, or you erase them"), tk("Needed to serve the customer."), tk("Audit log"), tk("2 years"), tk("Shows who changed money and settings."), tk("Deleted garage"), tk("30 days, then gone"), tk("Time to change your mind."),
  // reminder rules
  tk("Service due"), tk("Insurance expiry"), tk("PUC expiry"), tk("Tyre change"),
  tk("Every 6 months or 5,000 km after the last service, whichever comes first."),
  tk("30 days and again 7 days before the policy ends. Needs the insurance date on the vehicle."),
  tk("15 days before the pollution certificate ends, once. Needs the PUC date on the vehicle."),
  tk("Every 40,000 km or 4 years, from the last tyre job."), tk("Due by km"), tk("Due today"),
  // customer groups
  tk("Company customers"), tk("People"), tk("Has dues"), tk("Type is Company"), tk("Type is Person"), tk("Type is company"), tk("Type is person"),
  tk("Owes us money"), tk("No dues"), tk("Last visit is more than 6 months ago"),
  // services and types of work
  tk("Periodic service"), tk("Brake check"), tk("AC check"), tk("Tyre rotation and alignment"), tk("General checkup"), tk("Clutch or engine repair"), tk("Diagnosis"),
  tk("Service"), tk("Repair"), tk("AC"), tk("Electrical"), tk("Denting & painting"), tk("Tyres & wheels"), tk("Battery"), tk("Other"),
  // review replies (the button only: the message itself goes to the customer in English)
  tk("Thank you"), tk("Sorry, we will call"), tk("Please share on Google"),
  // notifications
  tk("The customer"), tk("A customer"), tk("A mechanic"), tk("Someone"), tk("someone"), tk("Waiting for the manager to approve"), tk("Open the ledger and send a reminder"),
  tk("A role was added"), tk("A role was removed"), tk("Role permission changed"),
  tk("Send reminder"), tk("Approve part"), tk("Open"), tk("Check UTR"), tk("Open ledger"), tk("Open job"), tk("Resend invite"), tk("See plan"), tk("Audit log"),
];

const NOBODY = new Set(["The customer", "A customer", "A mechanic", "Someone", "someone"]);
const COMPILED = [...SERVER_PATTERNS, ...Object.keys(HI_ERRORS).filter((en) => en.includes("{a}"))].map((en) => {
  const names: string[] = [];
  const re = en.split(/(\{\w+\})/).map((p) => { const m = /^\{(\w+)\}$/.exec(p); if (!m) return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); names.push(m[1]!); return "(.+?)"; }).join("");
  return { en, names, re: new RegExp(`^${re}$`) };
});

/**
 * Shows a text made by the server in the screen's language. Names, sums and the customer's own words stay as they are.
 * For display only: never save what this returns.
 */
export function serverText(tr: Tr, text: string | null | undefined): string {
  if (!text) return "";
  const whole = tr(text);
  if (whole !== text) return whole;
  for (const p of COMPILED) {
    const m = p.re.exec(text);
    if (m) return tr(p.en, Object.fromEntries(p.names.map((n, i) => [n, NOBODY.has(m[i + 1]!) ? tr(m[i + 1]!) : m[i + 1]!])));
  }
  return text;
}
/** The same, for a line of parts joined with " · ". */
export const serverLine = (tr: Tr, text: string | null | undefined) => (text ?? "").split(" · ").map((p) => serverText(tr, p)).join(" · ");

/** A 403 reads as an access message, not a raw server sentence (the role may have just changed). */
const GENERIC_403 = /^(forbidden|permission|missing permission|you do not have permission|not allowed)/i;
/**
 * Why something could not load or save, in the screen's language.
 * A form refusal arrives as "field: sentence; field: sentence". The field name is dropped where we know the sentence, and kept where we do not ("Required" alone says nothing).
 */
export function errorText(tr: Tr, error: unknown): string {
  if (error instanceof ApiError && error.status === 403 && (!error.message || GENERIC_403.test(error.message))) return tr("Your role does not allow this. Ask the owner if you need it.");
  const text = error instanceof Error ? error.message : tr("Something went wrong");
  const whole = serverText(tr, text);
  if (whole !== text) return whole;
  return text.split("; ").map((part) => { const m = /^[\w.]+: (.+)$/.exec(part); return m && m[1]! in HI_ERRORS ? tr(m[1]!) : part; }).join("; ");
}
