import { describe, expect, it } from "vitest";
import { FORMATS, inRupees, salesRows, toCsv, toExcelXml, toJson, toPrintHtml, toTallyXml, xmlEsc, type ExportBill, type ExportNote, type TallyNames } from "./exportFiles";

const names: TallyNames = { sales: "Sales A", cgst: "CGST 9", sgst: "SGST 9", igst: "IGST 18", cash: "Cash", bank: "HDFC", roundoff: "Round Off", debtors: "Debtors" };
describe("CA export files", () => {
  it("offers PDF, Excel, CSV, JSON, Tally XML and GSTR-1 JSON", () => {
    expect(FORMATS.map((f) => f.key)).toEqual(["PDF", "Excel", "CSV", "JSON", "Tally XML", "GSTR-1 JSON"]);
  });
  it("CSV has a titled block per item and escapes quotes", () => {
    const t = toCsv([{ name: "Sales", rows: [{ a: 'x "y"', b: 1 }] }, { name: "Receipts", rows: [] }]);
    expect(t).toBe('"Sales"\n"a","b"\n"x ""y""","1"\n\n"Receipts"\n');
  });
  it("JSON keeps every item under its name", () => {
    expect(JSON.parse(toJson([{ name: "Sales", rows: [{ a: 1 }] }], { period: "2026-11" }))).toEqual({ period: "2026-11", Sales: [{ a: 1 }] });
  });
  it("Excel gets one worksheet per item and escapes markup", () => {
    const x = toExcelXml([{ name: "Sales", rows: [{ who: "A<B", n: 5 }] }, { name: "Udhaar", rows: [{ who: "C", n: 1 }] }]);
    expect(x.match(/<Worksheet /g)).toHaveLength(2);
    expect(x).toContain("A&lt;B");
    expect(x).toContain('<Data ss:Type="Number">5</Data>');
  });
  it("PDF source is a printable table", () => {
    const h = toPrintHtml("Nov 2026", [{ name: "Sales", rows: [{ a: "<b>" }] }]);
    expect(h).toContain("<table>");
    expect(h).toContain("&lt;b&gt;");
  });
  const bill: ExportBill = { number: 412, invoiceNo: "SM/0412", date: "2026-11-09", customer: "Neha & Co", gstin: "", supplyType: "B2C", pos: "06", status: "issued", totalPaise: 448400, paidPaise: 448400, balancePaise: 0, paidBy: "upi", rates: [{ rate: 18, taxablePaise: 380000, cgstPaise: 34200, sgstPaise: 34200, igstPaise: 0, taxPaise: 68400 }] };
  const inter: ExportBill = { ...bill, number: 413, invoiceNo: "SM/0413", customer: "Acme", gstin: "07ABCDE1234F1Z5", supplyType: "B2B", pos: "07", totalPaise: 22900, rates: [{ rate: 5, taxablePaise: 10000, cgstPaise: 0, sgstPaise: 0, igstPaise: 500, taxPaise: 500 }, { rate: 18, taxablePaise: 10508, cgstPaise: 0, sgstPaise: 0, igstPaise: 1892, taxPaise: 1892 }] };
  const note: ExportNote = { no: "CN/26-27/0001", date: "2026-11-10", invoiceNo: "SM/0413", customer: "Acme", gstin: "07ABCDE1234F1Z5", pos: "07", totalPaise: 11800, rates: [{ rate: 18, taxablePaise: 10000, cgstPaise: 0, sgstPaise: 0, igstPaise: 1800, taxPaise: 1800 }] };
  const sum = (v: string) => [...v.matchAll(/<AMOUNT>(-?[\d.]+)<\/AMOUNT>/g)].reduce((t, m) => t + Math.round(Number(m[1]) * 100), 0);
  const vouchers = (x: string) => x.match(/<VOUCHER .*?<\/VOUCHER>/g)!;

  it("Tally XML: every voucher balances, ledger masters, IGST per rate, cancelled left out", () => {
    const x = toTallyXml({ sales: [bill, inter, { ...bill, status: "cancelled" }], receipts: [{ date: "2026-11-09", billNumber: "SM/0412", customer: "Neha & Co", method: "upi", amountPaise: 448400 }], credit: [note] }, names);
    expect(vouchers(x)).toHaveLength(4);
    for (const v of vouchers(x)) expect(sum(v)).toBe(0);
    for (const l of ["Sales A", "CGST 9", "SGST 9", "IGST 18", "IGST 5%", "HDFC", "Neha &amp; Co", "Acme"]) expect(x).toContain(`<LEDGER NAME="${l}" ACTION="Create">`);
    expect(x).toContain("<PARENT>Duties &amp; Taxes</PARENT>");
    const cn = vouchers(x).find((v) => v.includes("Credit Note"))!;
    expect(cn).toContain("<LEDGERNAME>IGST 18</LEDGERNAME>");
    expect(cn).not.toContain("CGST");
    expect(x).toContain("<AMOUNT>-4484.00</AMOUNT>");
    expect(x).toContain("<DATE>20261109</DATE>");
    expect(xmlEsc('a"b')).toBe("a&quot;b");
  });
  it("Tally XML: a refund is a Payment voucher, never a double minus", () => {
    const x = toTallyXml({ sales: [], receipts: [{ date: "2026-11-09", billNumber: "SM/0412", customer: "A", method: "cash", amountPaise: -59000 }], credit: [] }, names);
    expect(x).not.toContain("--");
    expect(x).toContain('VCHTYPE="Payment"');
    const v = vouchers(x)[0]!;
    expect(v).toMatch(/<LEDGERNAME>A<\/LEDGERNAME><ISDEEMEDPOSITIVE>Yes<\/ISDEEMEDPOSITIVE><AMOUNT>-590.00/);
    expect(v).toMatch(/<LEDGERNAME>Cash<\/LEDGERNAME><ISDEEMEDPOSITIVE>No<\/ISDEEMEDPOSITIVE><AMOUNT>590.00/);
  });
  it("sales register: one row per rate, buyer and place of supply, rupees", () => {
    const rows = inRupees([{ name: "Sales register", rows: salesRows([inter]) }])[0]!.rows;
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ invoiceNo: "SM/0413", date: "2026-11-09", buyer: "Acme", buyerGstin: "07ABCDE1234F1Z5", type: "B2B", placeOfSupply: "07", rate: 5, taxable: 100, igst: 5, cgst: 0, invoiceValue: 229 });
    expect(rows[1]).toMatchObject({ rate: 18, taxable: 105.08, igst: 18.92, invoiceValue: "" });
    expect(Object.keys(rows[0]!).join()).not.toContain("Paise");
  });
});

describe("csv formula injection", () => {
  it("defuses cells that start with = + - @ but leaves numbers alone", () => {
    const t = toCsv([{ name: "S", rows: [{ a: '=HYPERLINK("x")', b: "+91", c: "@x", d: "Asha", e: -5 }] }]);
    expect(t).toContain(`"'=HYPERLINK(""x"")","'+91","'@x","Asha","-5"`);
  });
});
