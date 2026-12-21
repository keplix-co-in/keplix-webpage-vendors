/** Pure helpers for the new-garage setup, kept apart so they can be unit-tested. */
import { tk } from "@/lib/i18n";

/** GST state codes: the first two digits of a GSTIN. */
export const STATE_CODES: Record<string, string> = {
  "01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh", "05": "Uttarakhand", "06": "Haryana", "07": "Delhi",
  "08": "Rajasthan", "09": "Uttar Pradesh", "10": "Bihar", "11": "Sikkim", "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur", "15": "Mizoram",
  "16": "Tripura", "17": "Meghalaya", "18": "Assam", "19": "West Bengal", "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh",
  "24": "Gujarat", "26": "Dadra and Nagar Haveli and Daman and Diu", "27": "Maharashtra", "29": "Karnataka", "30": "Goa", "31": "Lakshadweep",
  "32": "Kerala", "33": "Tamil Nadu", "34": "Puducherry", "35": "Andaman and Nicobar Islands", "36": "Telangana", "37": "Andhra Pradesh", "38": "Ladakh",
};
/** Saved in placeOfSupply, for example "Haryana (06)". */
export const stateLabel = (code: string) => (STATE_CODES[code] ? `${STATE_CODES[code]} (${code})` : "");
export const stateFromGstin = (gstin: string) => stateLabel(gstin.trim().slice(0, 2));
const plain = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");
export function stateFromName(name: string) {
  const n = plain(name).replace(/^(nationalcapitalterritoryof|nctof)/, "");
  const code = Object.keys(STATE_CODES).find((c) => plain(STATE_CODES[c]!) === n);
  return code ? stateLabel(code) : "";
}

export const mobile = (p: string) => p.replace(/[\s-]/g, "").replace(/^(\+91|91(?=\d{10}$)|0(?=\d{10}$))/, "");

export type Found = { address: string; city: string; state: string };
/** One request per button press to OpenStreetMap's address finder. */
export async function reverseGeocode(lat: number, lon: number): Promise<Found> {
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=en`);
  if (!res.ok) throw new Error("lookup failed");
  const d = (await res.json()) as { display_name?: string; address?: Record<string, string | undefined> };
  if (!d.display_name) throw new Error("no address");
  const a = d.address ?? {};
  return {
    address: d.display_name.slice(0, 200),
    city: (a.city ?? a.town ?? a.village ?? a.municipality ?? a.county ?? a.state_district ?? "").slice(0, 60),
    state: stateFromName(a.state ?? ""),
  };
}

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type DayKey = (typeof DAY_KEYS)[number];
export const DAY_NAMES: Record<DayKey, string> = { mon: tk("Monday"), tue: tk("Tuesday"), wed: tk("Wednesday"), thu: tk("Thursday"), fri: tk("Friday"), sat: tk("Saturday"), sun: tk("Sunday") };
export type Day = { open: boolean; from: string; to: string };
export type OpenDays = Record<DayKey, Day>;
export const defaultDays = () => Object.fromEntries(DAY_KEYS.map((k) => [k, { open: k !== "sun", from: "09:00", to: "19:00" }])) as OpenDays;

const short = (k: DayKey) => k[0]!.toUpperCase() + k.slice(1);
/** The text kept next to openDays, e.g. open "Mon-Sat 09:00-19:00", closed "Sun". */
export function hoursText(days: OpenDays) {
  const groups: { first: DayKey; last: DayKey; time: string }[] = [];
  let prev = "";
  for (const k of DAY_KEYS) {
    const d = days[k];
    const time = d.open ? `${d.from}-${d.to}` : "";
    if (time) {
      const g = groups[groups.length - 1];
      if (g && prev === time) g.last = k;
      else groups.push({ first: k, last: k, time });
    }
    prev = time;
  }
  const open = groups.map((g) => `${short(g.first)}${g.first === g.last ? "" : `-${short(g.last)}`} ${g.time}`).join(", ");
  const closed = DAY_KEYS.filter((k) => !days[k].open).map(short).join(", ");
  return { hoursOpen: open.length > 80 ? "Timings differ by day" : open || null, hoursClosed: closed || null };
}

/** Free and Basic allow this many staff logins (the server enforces it). */
export const STAFF_LOGINS = 5;

/** The latest birth date that makes someone 18 today (yyyy-mm-dd). */
export const latestDob = (now = new Date()) => `${now.getFullYear() - 18}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
export const adultDob = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && v >= "1900-01-01" && v <= latestDob();
