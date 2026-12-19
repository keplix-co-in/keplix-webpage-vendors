import { describe, expect, it } from "vitest";
import { idemDone, idemKey, isMoneyPost } from "./idem";
import { callablePhone, isPlaceholderPhone, showPhone } from "./phone";
import { waLink as wa } from "./wa";
import { waLink as stepsWa } from "./steps";
import { waLink as moneyWa } from "./moneyUi";
import { waLink as teamWa } from "./team";

describe("idempotency keys", () => {
  it("only the money posts carry one", () => {
    for (const p of ["/bills", "/jobs/j1/bill", "/jobs/quick", "/bills/b1/payments", "/expenses", "/suppliers/s1/payments", "/jobs/j1/advance/refund", "/udhaar/customers/c1/pay", "/udhaar/customers/c1/opening", "/udhaar/customers/c1/write-off", "/payments/p1/reverse", "/cash/adjustments", "/purchases", "/purchases/returns", "/purchases/p1/cancel"]) expect(isMoneyPost("POST", p)).toBe(true);
    expect(isMoneyPost("GET", "/bills")).toBe(false);
    expect(isMoneyPost("POST", "/customers")).toBe(false);
  });
  it("same attempt reuses its key (double click, retry); a success clears it; another body gets a new key", () => {
    const b = JSON.stringify({ amountPaise: 100 });
    const k1 = idemKey("/expenses", b);
    expect(idemKey("/expenses", b)).toBe(k1);
    expect(idemKey("/expenses", JSON.stringify({ amountPaise: 200 }))).not.toBe(k1);
    idemDone("/expenses", b);
    expect(idemKey("/expenses", b)).not.toBe(k1);
    expect(k1).toMatch(/^[A-Za-z0-9_-]{8,100}$/);
  });
});

describe("placeholder phone (walk-in without a number)", () => {
  it("is detected, shown as No phone and never dialled", () => {
    expect(isPlaceholderPhone("0000123456")).toBe(true);
    expect(isPlaceholderPhone("9876543210")).toBe(false);
    expect(showPhone("0000123456")).toBe("No phone");
    expect(showPhone(null)).toBe("No phone");
    expect(showPhone("9876543210")).toBe("9876543210");
    expect(callablePhone("0000123456")).toBe("");
    expect(callablePhone("98xxxxxx10")).toBe("");
    expect(callablePhone("9876543210")).toBe("9876543210");
  });
  it("no WhatsApp link carries the placeholder number", () => {
    expect(wa("0000123456", "hi")).toBeNull();
    for (const f of [stepsWa, moneyWa, teamWa]) { expect(f("0000123456", "hi")).not.toContain("0000"); expect(f("9876543210", "hi")).toContain("919876543210"); }
  });
});
