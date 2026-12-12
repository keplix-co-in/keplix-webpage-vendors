import { describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { IFSC_RE, LOCK_MS, MAX_FAILS, PHONE_RE, UPI_RE, addFail, freshFails } from "@/components/auth/rules";
import { DigitBoxes } from "@/components/auth/kit";

describe("login lock", () => {
  it("locks for 15 minutes on the 5th wrong password, not before", () => {
    let f = { n: 0, until: 0 };
    for (let i = 1; i < MAX_FAILS; i++) { f = addFail(f, 1000); expect(f).toEqual({ n: i, until: 0 }); }
    f = addFail(f, 1000);
    expect(f).toEqual({ n: 5, until: 1000 + LOCK_MS });
    expect(LOCK_MS).toBe(15 * 60_000);
  });
  it("keeps a lock that is still running and clears one that ran out", () => {
    const locked = { n: 5, until: 5000 };
    expect(freshFails(locked, 4999)).toBe(locked);
    expect(freshFails(locked, 5001)).toEqual({ n: 0, until: 0 });
    expect(freshFails({ n: 2, until: 0 }, 9e12)).toEqual({ n: 2, until: 0 });
  });
});

describe("setup field rules", () => {
  it("mobile numbers", () => {
    for (const ok of ["9876543210", "919876543210", "+919876543210", "6000000000"]) expect(PHONE_RE.test(ok)).toBe(true);
    for (const bad of ["5876543210", "987654321", "98765432101", "abcdefghij", ""]) expect(PHONE_RE.test(bad)).toBe(false);
  });
  it("UPI IDs", () => {
    for (const ok of ["ravi@okhdfc", "ravi.kumar-1@ybl"]) expect(UPI_RE.test(ok)).toBe(true);
    for (const bad of ["ravi", "@okhdfc", "ravi@", "ravi@123", "r@b"]) expect(UPI_RE.test(bad)).toBe(false);
  });
  it("IFSC codes", () => {
    for (const ok of ["HDFC0001234", "sbin0ABC123"]) expect(IFSC_RE.test(ok)).toBe(true);
    for (const bad of ["HDFC1001234", "HDF0001234", "HDFC00012345", ""]) expect(IFSC_RE.test(bad)).toBe(false);
  });
});

function Boxes({ spy }: { spy: (v: string) => void }) {
  const [v, setV] = useState("");
  return <DigitBoxes kind="code" label="6-digit code" value={v} onChange={(x) => { setV(x); spy(x); }} />;
}

describe("code / PIN boxes", () => {
  it("has 6 labelled boxes and moves to the next box after a digit", () => {
    render(<Boxes spy={vi.fn()} />);
    const boxes = screen.getAllByRole("textbox");
    expect(boxes).toHaveLength(6);
    fireEvent.change(boxes[0], { target: { value: "4" } });
    expect(document.activeElement).toBe(boxes[1]);
    expect(screen.getByLabelText("Code digit 1")).toHaveProperty("value", "4");
  });
  it("ignores letters", () => {
    const spy = vi.fn();
    render(<Boxes spy={spy} />);
    fireEvent.change(screen.getAllByRole("textbox")[0], { target: { value: "a" } });
    expect(spy).toHaveBeenLastCalledWith("");
  });
  it("paste fills all six and drops extra characters", () => {
    const spy = vi.fn();
    render(<Boxes spy={spy} />);
    fireEvent.paste(screen.getAllByRole("textbox")[0], { clipboardData: { getData: () => "12-34 5678" } });
    expect(spy).toHaveBeenLastCalledWith("123456");
    expect(screen.getAllByRole("textbox").map((b) => (b as HTMLInputElement).value).join("")).toBe("123456");
  });
  it("PIN boxes hide the digits", () => {
    render(<DigitBoxes kind="pin" secret label="PIN" value="12" onChange={() => {}} />);
    expect(screen.getByLabelText("PIN digit 1")).toHaveProperty("type", "password");
  });
});
