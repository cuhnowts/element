import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TierBadge, CapacityStatRow } from "../SchedulingBadges";

// Mock Tauri to avoid runtime dependency
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

// SCHED-02: TierBadge
describe("TierBadge", () => {
  it("renders 'Quick' label for tier='quick'", () => {
    render(<TierBadge tier="quick" />);
    expect(screen.getByText("Quick")).toBeInTheDocument();
  });

  it("renders 'Medium' label for tier='medium'", () => {
    render(<TierBadge tier="medium" />);
    expect(screen.getByText("Medium")).toBeInTheDocument();
  });

  it("renders 'GSD' label for tier='full'", () => {
    render(<TierBadge tier="full" />);
    expect(screen.getByText("GSD")).toBeInTheDocument();
  });

  it("renders nothing for unknown tier", () => {
    const { container } = render(<TierBadge tier="unknown" />);
    expect(container.innerHTML).toBe("");
  });
});

// SCHED-03: CapacityStatRow
describe("CapacityStatRow", () => {
  const defaultProps = {
    daysLeft: 5,
    hoursAvailable: 40,
    hoursNeeded: 7.5,
    unestimatedCount: 0,
    status: "onTrack" as const,
  };

  it("renders days left, hours available, hours needed", () => {
    render(<CapacityStatRow {...defaultProps} />);
    expect(screen.getByText("5d left")).toBeInTheDocument();
    expect(screen.getByText("40h available")).toBeInTheDocument();
    expect(screen.getByText(/7\.5h needed/)).toBeInTheDocument();
  });

  it("applies text-green-500 for onTrack status", () => {
    render(<CapacityStatRow {...defaultProps} status="onTrack" />);
    const row = screen.getByRole("status");
    expect(row.className).toContain("text-green-500");
  });

  it("applies text-amber-500 for tight status", () => {
    render(<CapacityStatRow {...defaultProps} status="tight" />);
    const row = screen.getByRole("status");
    expect(row.className).toContain("text-amber-500");
  });

  it("applies text-red-500 for overCapacity status", () => {
    render(<CapacityStatRow {...defaultProps} status="overCapacity" />);
    const row = screen.getByRole("status");
    expect(row.className).toContain("text-red-500");
  });

  it("shows unestimated task count annotation when count > 0", () => {
    render(<CapacityStatRow {...defaultProps} unestimatedCount={3} />);
    expect(screen.getByText("(3 tasks unestimated)")).toBeInTheDocument();
  });

  it("omits unestimated annotation when count is 0", () => {
    render(<CapacityStatRow {...defaultProps} unestimatedCount={0} />);
    expect(screen.queryByText(/unestimated/)).not.toBeInTheDocument();
  });

  it("has role=status and aria-label for accessibility", () => {
    render(<CapacityStatRow {...defaultProps} />);
    const row = screen.getByRole("status");
    expect(row).toHaveAttribute(
      "aria-label",
      "Goal capacity: 5 days left, 40 hours available, 7.5 hours needed",
    );
  });
});
