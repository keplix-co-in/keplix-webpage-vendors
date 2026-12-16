/** DPDP: nothing that identifies a customer leaves for Sentry. Used by every Sentry.init in this app. */
const PHONE = /(?<![\w.])(?:\+?91[ -]?)?[6-9]\d{4}[ -]?\d{5}(?![\w.])/g;
const PLATE = /\b[A-Z]{2}[ -]?\d{1,2}[ -]?[A-Z]{1,3}[ -]?\d{4}\b/gi;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/g;
// customer links carry a secret code in the path; queries can carry searched names and numbers
const LINK = /(\/(?:r|s|u|e|pay|join|invites|public\/[a-z-]+)\/)[^/?#\s"']{8,}/g;
const QUERY = /\?[^\s"'#]+/g;

export const scrubText = (s: string): string =>
  s.replace(LINK, "$1[hidden]").replace(QUERY, "?[hidden]").replace(EMAIL, "[email]").replace(PHONE, "[phone]").replace(PLATE, "[plate]");

const walk = (v: unknown, depth: number): unknown => {
  if (typeof v === "string") return scrubText(v);
  if (!v || typeof v !== "object" || depth > 8) return v;
  if (Array.isArray(v)) return v.map((x) => walk(x, depth + 1));
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, depth + 1)]));
};

export function scrubEvent<T>(event: T): T {
  const e = walk(event, 0) as Record<string, unknown>;
  delete e.user;
  const r = e.request as Record<string, unknown> | undefined;
  if (r) for (const k of ["data", "cookies", "headers", "query_string"]) delete r[k];
  return e as T;
}

export const privacy = {
  // without this, v11 streams timing spans past beforeSendTransaction, unfiltered
  traceLifecycle: "static" as const,
  dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false, databaseQueryData: false, stackFrameVariables: false, genAI: { inputs: false, outputs: false } },
  beforeSend: <T>(e: T) => scrubEvent(e),
  beforeSendTransaction: <T>(e: T) => scrubEvent(e),
  beforeBreadcrumb: <T extends { category?: string }>(b: T): T | null => (b.category === "console" || b.category?.startsWith("ui.") ? null : scrubEvent(b)),
};
