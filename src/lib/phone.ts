/** Walk-ins without a phone are stored with a made-up number that starts 0000. It is never shown and never used for a call or WhatsApp link. */
export const isPlaceholderPhone = (p: string | null | undefined) => /^\+?0{4}\d*$/.test((p ?? "").replace(/[\s-]/g, ""));
/** The phone to show, or "No phone" for a walk-in placeholder or an empty value. */
export const showPhone = (p: string | null | undefined, empty = "No phone") => (!p || isPlaceholderPhone(p) ? empty : p);
/** A number we can dial or message: not empty, not masked (98xxxxxx12), not the placeholder. */
export const callablePhone = (p: string | null | undefined) => (p && !/x/i.test(p) && !isPlaceholderPhone(p) ? p.replace(/\D/g, "") : "");
