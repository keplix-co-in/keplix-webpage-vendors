import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { JobPhotos } from "./JobPhotos";

vi.mock("@/components/steps", () => ({ Ico: () => null, ICON: {}, shrink: async (f: File) => `data:${f.name}` }));
const files = (n: number) => Array.from({ length: n }, (_, i) => new File(["x"], `p${i}.jpg`, { type: "image/jpeg" }));

describe("JobPhotos", () => {
  it("stacks only up to 10 and saves them one by one", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<JobPhotos saved={7} onSave={onSave} />);
    fireEvent.change(screen.getByLabelText("Upload photos", { selector: "input" }), { target: { files: files(5) } });
    fireEvent.click(await screen.findByRole("button", { name: "Save 3 photos" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(screen.queryByRole("button", { name: /^Save / })).toBeNull());
  });
  it("offers nothing more when the job already has 10", () => {
    render(<JobPhotos saved={10} onSave={vi.fn()} />);
    expect((screen.getByRole("button", { name: /Open camera/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});
