/** Files for the CA (Finance board "Export for CA / Tally"). Pure functions: rows in, text out. */
export type Row = Record<string, string | number>;
export type Dataset = { name: string; rows: Row[] };

export const FORMATS = [
  { key: "PDF", ext: "pdf", note: "To read or print. Not for software." },
  { key: "Excel", ext: "xls", note: "One sheet per item. Easy for your CA to filter." },
  { key: "CSV", ext: "csv", note: "Plain rows. Opens in any tool." },
  { key: "JSON", ext: "json", note: "For other software and apps." },
  { key: "Tally XML", ext: "xml", note: "TallyPrime import. Sales, receipts, credit notes." },
  { key: "GSTR-1 JSON", ext: "json", note: "For the GST portal offline tool." },
] as const;
export type FormatKey = (typeof FORMATS)[number]["key"];

export const xmlEsc = (v: string | number) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const csvCell = (v: string | number | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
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
const tDate = (d: string) => d.slice(0, 10).replace(/-/g, "");
const rupees = (paise: number | string) => (Number(paise) / 100).toFixed(2);
const entry = (name: string, debit: boolean, paise: number | string) => `<ALLLEDGERENTRIES.LIST><LEDGERNAME>${xmlEsc(name)}</LEDGERNAME><ISDEEMEDPOSITIVE>${debit ? "Yes" : "No"}</ISDEEMEDPOSITIVE><AMOUNT>${debit ? "-" : ""}${rupees(paise)}</AMOUNT></ALLLEDGERENTRIES.LIST>`;
const voucher = (type: string, date: string, no: string | number, party: string, body: string) =>
  `<TALLYMESSAGE xmlns:UDF="TallyUDF"><VOUCHER VCHTYPE="${type}" ACTION="Create" OBJVIEW="Accounting Voucher View"><DATE>${tDate(date)}</DATE><VOUCHERTYPENAME>${type}</VOUCHERTYPENAME><VOUCHERNUMBER>${xmlEsc(no)}</VOUCHERNUMBER><PARTYLEDGERNAME>${xmlEsc(party)}</PARTYLEDGERNAME>${body}</VOUCHER></TALLYMESSAGE>`;

/**
 * TallyPrime import file. Sales: customer (debit) against sales and GST ledgers (credit). Receipts: cash or bank (debit) against the customer (credit).
 * Ledger names come from the owner's setup; Tally rejects a ledger whose name does not already exist in the CA's company.
 */
export function toTallyXml(a: { sales: Row[]; receipts: Row[]; credit: Row[] }, n: TallyNames) {
  const msgs = [
    ...a.sales.filter((b) => b.status !== "cancelled").map((b) => voucher("Sales", String(b.date), b.number, String(b.customer || "Cash customer"),
      entry(String(b.customer || "Cash customer"), true, b.totalPaise!) + entry(n.sales, false, b.subtotalPaise!) + (Number(b.cgstPaise) ? entry(n.cgst, false, b.cgstPaise!) : "") + (Number(b.sgstPaise) ? entry(n.sgst, false, b.sgstPaise!) : "") + (Number(b.igstPaise) ? entry(n.igst, false, b.igstPaise!) : ""))),
    ...a.receipts.map((p) => voucher("Receipt", String(p.date), p.billNumber ?? "", String(p.customer || "Cash customer"),
      entry(p.method === "cash" ? n.cash : n.bank, true, p.amountPaise!) + entry(String(p.customer || "Cash customer"), false, p.amountPaise!))),
    ...a.credit.map((c) => voucher("Credit Note", String(c.date), c.no ?? "", String(c.customer || "Cash customer"),
      entry(n.sales, true, c.taxablePaise!) + (Number(c.cgstPaise) ? entry(n.cgst, true, c.cgstPaise!) : "") + (Number(c.sgstPaise) ? entry(n.sgst, true, c.sgstPaise!) : "") + entry(String(c.customer || "Cash customer"), false, c.totalPaise!))),
  ];
  return `<?xml version="1.0"?><ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>Vouchers</REPORTNAME></REQUESTDESC><REQUESTDATA>${msgs.join("")}</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>`;
}
