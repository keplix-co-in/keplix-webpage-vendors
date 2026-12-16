import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SelectNumbers } from "./SelectNumbers";

describe("SelectNumbers", () => {
  it("selects the whole value of a number box on focus, and leaves text boxes alone", () => {
    render(<><SelectNumbers /><input aria-label="n" inputMode="decimal" defaultValue="0" /><input aria-label="t" defaultValue="abc" /></>);
    const n = screen.getByLabelText("n") as HTMLInputElement; const t = screen.getByLabelText("t") as HTMLInputElement;
    fireEvent.focusIn(n);
    expect([n.selectionStart, n.selectionEnd]).toEqual([0, 1]);
    t.setSelectionRange(1, 1); fireEvent.focusIn(t);
    expect(t.selectionEnd).toBe(1);
  });
});
