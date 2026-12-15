import { render, screen } from "@testing-library/react";
import { Money, Phone, PlateChip } from "@/components/ui";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));

describe("RBAC-missing fields", () => {
  it("renders a dash for omitted amounts instead of crashing", () => {
    render(<Money paise={undefined} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });
  it("renders amounts when present", () => {
    render(<Money paise={1250000} />);
    expect(screen.getByText("₹12,500")).toBeInTheDocument();
  });
  it("renders masked phone as given and dash when absent", () => {
    const { rerender } = render(<Phone value="98xxxxxx12" />);
    expect(screen.getByText("98xxxxxx12")).toBeInTheDocument();
    rerender(<Phone value={undefined} />);
    expect(screen.getByText("No phone")).toBeInTheDocument();
  });
  it("plate chip tolerates a missing plate", () => {
    render(<PlateChip plate={undefined} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
