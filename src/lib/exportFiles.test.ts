import { describe, expect, it } from "vitest";
import { FORMATS, toCsv, toExcelXml, toJson, toPrintHtml, toTallyXml, xmlEsc, type TallyNames } from "./exportFiles";

const names: TallyNames = { sales: "Sales A", cgst: "CGST 9", sgst: "SGST 9", igst: "IGST 18", cash: "Cash", bank: "HDFC", roundoff: "Round Off", debtors: "Debtors" };
const sales = [{ number: "0412", date: "2026-11-09", customer: "Neha & Co", status: "issued", subtotalPaise: 380000, cgstPaise: 34200, sgstPaise: 34200, totalPaise: 448400 }, { number: "0411", date: "2026-11-09", customer: "Old", status: "cancelled", subtotalPaise: 100, cgstPaise: 0, sgstPaise: 0, totalPaise: 100 }];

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
  it("Tally XML: a sales voucher balances, cancelled bills are left out, names come from the setup", () => {
    const x = toTallyXml({ sales, receipts: [{ date: "2026-11-09", billNumber: 412, customer: "Neha & Co", method: "upi", amountPaise: 448400 }], credit: [] }, names);
    expect(x.match(/<VOUCHER /g)).toHaveLength(2);
    expect(x).toContain("<PARTYLEDGERNAME>Neha &amp; Co</PARTYLEDGERNAME>");
    expect(x).toContain("<LEDGERNAME>Sales A</LEDGERNAME>");
    expect(x).toContain("<LEDGERNAME>HDFC</LEDGERNAME>"); // UPI goes to the bank ledger
    expect(x).toContain("<AMOUNT>-4484.00</AMOUNT>"); // customer debit = total
    expect(x).toContain("<DATE>20261109</DATE>");
    expect(xmlEsc('a"b')).toBe("a&quot;b");
  });
});
