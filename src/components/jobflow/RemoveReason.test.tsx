import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RemoveReason } from "./RemoveReason";

it("sends the reason, and only once something is written", () => {
  const save = vi.fn();
  render(<RemoveReason name="Oil" onSave={save} onKeep={() => {}} />);
  const button = screen.getByRole("button", { name: "Put back and remove" });
  expect(button).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Reason for removing"), { target: { value: " Has own oil " } });
  fireEvent.click(button);
  expect(save).toHaveBeenCalledWith("Has own oil");
});
