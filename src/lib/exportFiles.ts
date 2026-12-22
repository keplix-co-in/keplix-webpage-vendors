import { tk } from "@/lib/i18n";
/** Files for the CA (Finance board "Export for CA / Tally"). Pure functions: rows in, text out. */
export type Row = Record<string, string | number>;
export type Dataset = { name: string; rows: Row[] };

export const FORMATS = [
  { key: "PDF", ext: "pdf", note: tk("To read or print. Not for software.") },
  { key: "Excel", ext: "xls", note: tk("One sheet per item. Easy for your CA to filter.") },
  { key: "CSV", ext: "csv", note: tk("Plain rows. Opens in any tool.") },
  { key: "JSON", ext: "json", note: tk("For other software and apps.") },
  { key: "Tally XML", ext: "xml", note: tk("TallyPrime import. Sales, receipts, credit notes.") },
  { key: "GSTR-1 JSON", ext: "json", note: tk("For the GST portal offline tool.") },
] as const;
export type FormatKey = (typeof FORMATS)[number]["key"];

export const xmlEsc = (v: string | number) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// CSV/formula injection: a customer-typed name like =HYPERLINK(...) would run when the CA opens the file in Excel/Sheets.
// Text starting with = + - @ (or tab/CR) gets a leading apostrophe so it is read as plain text. Real numbers are untouched.
export const csvCell = (v: string | number | undefined) => { const t = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v ?? ""); return `"${t.replace(/"/g, '""')}"`; };
const csvBlock = (rows: Row[]) => (rows.length === 0 ? "" : [Object.keys(rows[0]!).map(csvCell).join(","), ...rows.map((r) => Object.keys(rows[0]!).map((c) => csvCell(r[c])).join(","))].join("\n"));

/** One CSV: each item is a titled block, a blank line between them. */
export const toCsv = (sets: Dataset[]) => sets.map((d) => `${csvCell(d.name)}\n${csvBlock(d.rows)}`).join("\n\n");
export const toJson = (sets: Dataset[], meta: Record<string, unknown> = {}) => JSON.stringify({ ...meta, ...Object.fromEntries(sets.map((d) => [d.name, d.rows])) }, null, 2);

/** Excel 2003 XML workbook: one worksheet per item, opens in Excel and Google Sheets. */
export function toExcelXml(sets: Dataset[]) {
  const cell = (v: string | number | undefined) => (typeof v === "number" ? `<Cell><Data ss:Type="Number">${v}</Data></Cell>` : `<Cell><Data ss:Type="String">${xmlEsc(v ?? "")}</Data></Cell>`);
  const sheet = (d: Dataset) => {
    const cols = d.rows[0] ? Object.keys(d.rows[0]) : [];
    return `<Worksheet ss:Name="${xmlEsc(d.name.slice(0, 31))}"><Table><Row>${cols.map((c) => cell(c)).join("")}</Row>${d.rows.map((r) => `<Row>${cols.map((c) => cell(r[c])).join("")}</Row>`).join("")}</Table></Worksheet>`;
  };
  return `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${sets.map(sheet).join("")}</Workbook>`;
}

export const toPrintHtml = (title: string, sets: Dataset[]) =>
  `<!doctype html><html><head><meta charset="utf-8"><title>${xmlEsc(title)}</title><style>body{font:12px system-ui;margin:24px}h1{font-size:18px}h2{font-size:14px;margin:18px 0 6px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:3px 6px;text-align:left}</style></head><body><h1>${xmlEsc(title)}</h1>${sets.map((d) => `<h2>${xmlEsc(d.name)}</h2>${d.rows.length === 0 ? "<p>No records.</p>" : `<table><tr>${Object.keys(d.rows[0]!).map((c) => `<th>${xmlEsc(c)}</th>`).join("")}</tr>${d.rows.map((r) => `<tr>${Object.keys(d.rows[0]!).map((c) => `<td>${xmlEsc(r[c] ?? "")}</td>`).join("")}</tr>`).join("")}</table>`}`).join("")}</body></html>`;

export type TallyNames = { sales: string; cgst: string; sgst: string; igst: string; cash: string; bank: string; roundoff: string; debtors: string };
export type RateRow = { rate: number; taxablePaise: number; cgstPaise: number; sgstPaise: number; igstPaise: number; taxPaise: number };
export type ExportBill = { number: number; invoiceNo: string; date: string; customer: string; gstin: string; supplyType: string; pos: string; status: string; totalPaise: number; paidPaise: number; balancePaise: number; paidBy: string; rates: RateRow[] };
export type ExportNote = { no: string; date: string; invoiceNo: string; customer: string; gstin: string; pos: string; totalPaise: number; rates: RateRow[] };

/** One row per invoice (or note) per GST rate. The invoice value is on the first row only, so a column total stays true. */
const rateRows = <T extends { rates: RateRow[]; totalPaise: number }>(list: T[], head: (x: T) => Row, tail: (x: T) => Row = () => ({})): Row[] =>
  list.flatMap((x) => x.rates.map((r, k) => ({ ...head(x), rate: r.rate, taxablePaise: r.taxablePaise, cgstPaise: r.cgstPaise, sgstPaise: r.sgstPaise, igstPaise: r.igstPaise, invoiceValuePaise: k === 0 ? x.totalPaise : "", ...tail(x) })));
export const salesRows = (bills: ExportBill[]) => rateRows(bills,
  (b) => ({ invoiceNo: b.invoiceNo, date: b.date, buyer: b.customer, buyerGstin: b.gstin, type: b.supplyType, placeOfSupply: b.pos, status: b.status }),
  (b) => ({ paidPaise: b.paidPaise, balancePaise: b.balancePaise, paidBy: b.paidBy }));
export const creditRows = (notes: ExportNote[]) => rateRows(notes,
  (n) => ({ noteNo: n.no, date: n.date, invoiceNo: n.invoiceNo, buyer: n.customer, buyerGstin: n.gstin, type: n.gstin ? "B2B" : "B2C", placeOfSupply: n.pos }));

/** For people and spreadsheets: every ...Paise column becomes rupees under the plain name. */
export const inRupees = (sets: Dataset[]): Dataset[] => sets.map((d) => ({
  name: d.name,
  rows: d.rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => (k.endsWith("Paise") ? [k.slice(0, -5), typeof v === "number" ? v / 100 : v] : [k, v])))),
}));

const tDate = (d: string) => d.slice(0, 10).replace(/-/g, "");
type Line = { ledger: string; parent: string; debit: boolean; paise: number };
/** A negative amount goes to the other side, so Tally never sees "--590.00". */
const flip = (l: Line): Line => (l.paise < 0 ? { ...l, debit: !l.debit, paise: -l.paise } : l);
const entry = (l: Line) => `<ALLLEDGERENTRIES.LIST><LEDGERNAME>${xmlEsc(l.ledger)}</LEDGERNAME><ISDEEMEDPOSITIVE>${l.debit ? "Yes" : "No"}</ISDEEMEDPOSITIVE><AMOUNT>${l.debit ? "-" : ""}${(l.paise / 100).toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>`;
/** The typed ledger name is the 18% one (9% + 9%); other rates get their own ledger, such as "Output CGST 2.5%". */
const taxLedger = (name: string, rate: number, share: number) => (rate === 18 ? name : `${name.replace(/\s*\d+(\.\d+)?\s*%?$/, "")} ${share}%`);

/**
 * TallyPrime import file: ledger masters first, then the vouchers. Sales: customer (debit) against sales and GST ledgers.
 * Receipts: cash or bank against the customer; a refund is a Payment voucher. Ledger names come from the owner's setup.
 */
export function toTallyXml(a: { sales: ExportBill[]; receipts: Row[]; credit: ExportNote[] }, n: TallyNames) {
  const ledgers = new Map<string, string>();
  const msgs: string[] = [];
  const voucher = (type: string, date: string, no: string | number, party: string, lines: Line[]) => {
    const done = lines.filter((l) => l.paise !== 0).map(flip);
    for (const l of done) ledgers.set(l.ledger, l.parent);
    msgs.push(`<TALLYMESSAGE xmlns:UDF="TallyUDF"><VOUCHER VCHTYPE="${type}" ACTION="Create" OBJVIEW="Accounting Voucher View"><DATE>${tDate(date)}</DATE><VOUCHERTYPENAME>${type}</VOUCHERTYPENAME><VOUCHERNUMBER>${xmlEsc(no)}</VOUCHERNUMBER><PARTYLEDGERNAME>${xmlEsc(party)}</PARTYLEDGERNAME>${done.map(entry).join("")}</VOUCHER></TALLYMESSAGE>`);
  };
  const party = (name: string, debit: boolean, paise: number): Line => ({ ledger: name, parent: n.debtors, debit, paise });
  /** Sales and tax lines of an invoice or note, plus any paisa left over against its total. */
  const supply = (rates: RateRow[], totalPaise: number, debit: boolean): Line[] => {
    const tax = (ledger: string, paise: number): Line => ({ ledger, parent: "Duties & Taxes", debit, paise });
    const lines: Line[] = rates.flatMap((r) => [
      { ledger: n.sales, parent: "Sales Accounts", debit, paise: r.taxablePaise },
      tax(taxLedger(n.cgst, r.rate, r.rate / 2), r.cgstPaise), tax(taxLedger(n.sgst, r.rate, r.rate / 2), r.sgstPaise), tax(taxLedger(n.igst, r.rate, r.rate), r.igstPaise),
    ]);
    lines.push({ ledger: n.roundoff, parent: "Indirect Expenses", debit, paise: totalPaise - lines.reduce((s, l) => s + l.paise, 0) });
    return lines;
  };
  for (const b of a.sales.filter((x) => x.status !== "cancelled")) {
    const who = b.customer || "Cash customer";
    voucher("Sales", b.date, b.invoiceNo, who, [party(who, true, b.totalPaise), ...supply(b.rates, b.totalPaise, false)]);
  }
  for (const p of a.receipts) {
    const who = String(p.customer || "Cash customer"); const paise = Number(p.amountPaise); const cash = p.method === "cash";
    voucher(paise < 0 ? "Payment" : "Receipt", String(p.date), p.billNumber ?? "", who, [{ ledger: cash ? n.cash : n.bank, parent: cash ? "Cash-in-Hand" : "Bank Accounts", debit: true, paise }, party(who, false, paise)]);
  }
  for (const c of a.credit) {
    const who = c.customer || "Cash customer";
    voucher("Credit Note", c.date, c.no, who, [...supply(c.rates, c.totalPaise, true), party(who, false, c.totalPaise)]);
  }
  // "Sundry Debtors" and friends already exist as groups in every Tally company; only the ledgers are made
  const masters = [...ledgers].map(([name, parent]) => `<TALLYMESSAGE xmlns:UDF="TallyUDF"><LEDGER NAME="${xmlEsc(name)}" ACTION="Create"><NAME>${xmlEsc(name)}</NAME><PARENT>${xmlEsc(parent)}</PARENT></LEDGER></TALLYMESSAGE>`);
  return `<?xml version="1.0"?><ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>All Masters</REPORTNAME></REQUESTDESC><REQUESTDATA>${masters.join("")}${msgs.join("")}</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>`;
}
