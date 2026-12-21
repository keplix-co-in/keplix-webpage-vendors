/** Walk-ins without a phone are stored with a made-up number that starts 0000. It is never shown and never used for a call or WhatsApp link. */
export const isPlaceholderPhone = (p: string | null | undefined) => /^\+?0{4}\d*$/.test((p ?? "").replace(/[\s-]/g, ""));
/** The phone to show, or "No phone" for a walk-in placeholder or an empty value. */
export const showPhone = (p: string | null | undefined, empty = "No phone") => (!p || isPlaceholderPhone(p) ? empty : p);
/** A number we can dial or message: not empty, not masked (98xxxxxx12), not the placeholder. */
export const callablePhone = (p: string | null | undefined) => (p && !/x/i.test(p) && !isPlaceholderPhone(p) ? p.replace(/\D/g, "") : "");
/**
 * The 10-digit Indian mobile from any usual way of typing it: "+91 98765 43210", "919876543210", "09876543210", "9876543210".
 * Returns "" for masked, placeholder or otherwise unusable numbers, so callers never build a link to nobody.
 */
export const mobile10 = (p: string | null | undefined) => {
  const d = callablePhone(p);
  if (/^\d{10}$/.test(d)) return d;
  if (/^(0|91)\d{10}$/.test(d)) return d.slice(-10);
  return "";
};
/** What the server accepts for a new mobile number: 10 digits starting 6 to 9, with or without +91 or 0. */
export const validMobile = (p: string) => { let d = p.replace(/\D/g, ""); if (d.length === 12 && d.startsWith("91")) d = d.slice(2); if (d.length === 11 && d.startsWith("0")) d = d.slice(1); return /^[6-9]\d{9}$/.test(d); };
