import { render, screen, fireEvent } from "@testing-library/react";
import { capStrokes, SignPad } from "@/components/jobflow/CheckIn";
import { stageOf } from "@/lib/stages";

describe("job stage", () => {
  it("delivered or billed jobs are at Handover", () => {
    expect(stageOf({ status: "delivered" })).toBe("Handover");
    expect(stageOf({ status: "in_progress", billed: true })).toBe("Handover");
    expect(stageOf({ status: "received", billed: true })).toBe("Handover");
    expect(stageOf({ status: "ready" })).toBe("Bill");
    expect(stageOf({ status: "received" })).toBe("Check-in");
  });
});

describe("signature limits", () => {
  it("thins long strokes to 600 points, keeping both ends, and keeps 40 strokes", () => {
    const long = Array.from({ length: 1500 }, (_, i) => [i, 0]);
    const out = capStrokes([long, ...Array.from({ length: 50 }, () => [[1, 1], [2, 2]])]);
    expect(out).toHaveLength(40);
    expect(out[0]).toHaveLength(600);
    expect(out[0]![0]).toEqual([0, 0]);
    expect(out[0]![599]).toEqual([1499, 0]);
  });
  it("the name box follows a customer name typed after it appeared", () => {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({})) as never;
    const { rerender } = render(<SignPad name="" value={null} onChange={() => undefined} />);
    rerender(<SignPad name="Meera" value={null} onChange={() => undefined} />);
    expect(screen.getByLabelText("Customer name")).toHaveValue("Meera");
    fireEvent.change(screen.getByLabelText("Customer name"), { target: { value: "Ravi" } });
    expect(screen.getByLabelText("Customer name")).toHaveValue("Ravi");
  });
});
