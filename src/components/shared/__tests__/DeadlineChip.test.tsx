import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeadlineChip } from "../DeadlineChip";

// Mock date-utils
vi.mock("@/lib/date-utils", () => ({
  getDeadlineUrgency: vi.fn((deadline: string) => {
    if (deadline === "2024-01-01") return "overdue";
    if (deadline === "2024-06-14") return "due-soon";
    return "normal";
  }),
}));

// Mock Radix popover to simplify testing
vi.mock("@/components/ui/popover", () => ({
  Popover: ({ children, open }: { children: React.ReactNode; open: boolean }) => (
    <div data-testid="popover" data-open={open}>
      {children}
    </div>
  ),
  PopoverTrigger: ({
    children,
    asChild,
  }: { children: React.ReactNode; asChild?: boolean }) => (
    <div data-testid="popover-trigger">{children}</div>
  ),
  PopoverContent: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="popover-content">{children}</div>
  ),
}));

// Mock Calendar
vi.mock("@/components/ui/calendar", () => ({
  Calendar: ({
    onSelect,
  }: { onSelect: (date: Date | undefined) => void }) => (
    <div data-testid="calendar">
      <button
        type="button"
        data-testid="select-date"
        onClick={() => onSelect(new Date(2024, 5, 20))}
      >
        Select June 20
      </button>
    </div>
  ),
}));

describe("DeadlineChip", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  // GOAL-01: Deadline setting
  it("renders 'Set deadline' text when deadline is null (D-03)", () => {
    render(<DeadlineChip deadline={null} onDeadlineChange={vi.fn()} />);
    expect(screen.getByText("Set deadline")).toBeInTheDocument();
  });

  it("renders formatted date when deadline is set", () => {
    render(
      <DeadlineChip deadline="2024-12-25" onDeadlineChange={vi.fn()} />,
    );
    expect(screen.getByText("Dec 25")).toBeInTheDocument();
  });

  it("applies muted color for normal urgency deadline", () => {
    render(
      <DeadlineChip deadline="2024-12-25" onDeadlineChange={vi.fn()} />,
    );
    const button = screen.getByRole("button", {
      name: /Deadline: Dec 25, 2024/,
    });
    expect(button.className).toContain("text-muted-foreground");
  });

  it("applies amber color for due-soon deadline (D-02)", () => {
    render(
      <DeadlineChip deadline="2024-06-14" onDeadlineChange={vi.fn()} />,
    );
    const button = screen.getByRole("button", { name: /Deadline:/ });
    expect(button.className).toContain("text-amber-500");
  });

  it("applies red/destructive color for overdue deadline (D-02)", () => {
    render(
      <DeadlineChip deadline="2024-01-01" onDeadlineChange={vi.fn()} />,
    );
    const button = screen.getByRole("button", { name: /Deadline:/ });
    expect(button.className).toContain("text-destructive");
  });

  it("calls onDeadlineChange with formatted date when date selected", () => {
    const onChange = vi.fn();
    render(<DeadlineChip deadline={null} onDeadlineChange={onChange} />);
    const selectButton = screen.getByTestId("select-date");
    fireEvent.click(selectButton);
    expect(onChange).toHaveBeenCalledWith("2024-06-20");
  });

  it("shows 'Clear deadline' button when deadline exists", () => {
    render(
      <DeadlineChip deadline="2024-12-25" onDeadlineChange={vi.fn()} />,
    );
    expect(screen.getByText("Clear deadline")).toBeInTheDocument();
  });

  it("does not show 'Clear deadline' button when deadline is null", () => {
    render(<DeadlineChip deadline={null} onDeadlineChange={vi.fn()} />);
    expect(screen.queryByText("Clear deadline")).not.toBeInTheDocument();
  });

  it("calls onDeadlineChange with null when clear clicked", () => {
    const onChange = vi.fn();
    render(
      <DeadlineChip deadline="2024-12-25" onDeadlineChange={onChange} />,
    );
    const clearButton = screen.getByText("Clear deadline");
    fireEvent.click(clearButton);
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
