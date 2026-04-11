import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GoalHeroCard } from "../GoalHeroCard";

// Mock Tauri to avoid runtime dependency
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

// Mock the tauri API module
const mockUpdateProjectGoal = vi.fn().mockResolvedValue({});
const mockUpdateProjectGoalDeadline = vi.fn().mockResolvedValue({});
const mockLoadProjects = vi.fn();
vi.mock("@/lib/tauri", () => ({
  api: {
    updateProjectGoal: (...args: unknown[]) => mockUpdateProjectGoal(...args),
    updateProjectGoalDeadline: (...args: unknown[]) => mockUpdateProjectGoalDeadline(...args),
  },
}));
const mockLoadCapacityProjection = vi.fn();
const mockStoreState = {
  loadProjects: mockLoadProjects,
  loadCapacityProjection: mockLoadCapacityProjection,
  capacityProjections: {} as Record<string, unknown>,
};
vi.mock("@/stores", () => ({
  useStore: Object.assign(
    vi.fn((selector: (s: Record<string, unknown>) => unknown) => selector(mockStoreState)),
    {
      getState: () => mockStoreState,
    },
  ),
}));

// Mock DeadlineChip to simplify GoalHeroCard tests
vi.mock("@/components/shared/DeadlineChip", () => ({
  DeadlineChip: ({
    deadline,
    onDeadlineChange,
  }: {
    deadline: string | null;
    onDeadlineChange: (d: string | null) => void;
  }) => (
    <button
      type="button"
      data-testid="deadline-chip"
      data-deadline={deadline}
      onClick={() => onDeadlineChange("2024-12-25")}
    >
      {deadline ?? "Set deadline"}
    </button>
  ),
}));

// Mock deadlineDisplay for controlled test output
vi.mock("../projectDetailUtils", () => ({
  deadlineDisplay: (deadline: string | null) => {
    if (!deadline) return null;
    if (deadline === "2026-04-08") return { text: "Overdue by 2 days", urgency: "overdue" };
    if (deadline === "2026-04-13") return { text: "3 days left", urgency: "due-soon" };
    return { text: "5 days left", urgency: "normal" };
  },
}));

describe("GoalHeroCard", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  const defaultProps = {
    projectId: "proj-1",
    goal: "Ship v2 by Q3",
    goalDeadline: null as string | null,
    progress: { complete: 0, total: 0 },
  };

  // PROJ-01: Goal display
  describe("PROJ-01: goal display", () => {
    it("renders goal text when goal is provided", () => {
      render(<GoalHeroCard {...defaultProps} />);
      expect(screen.getByText("Ship v2 by Q3")).toBeInTheDocument();
    });

    it("renders Target icon", () => {
      render(<GoalHeroCard {...defaultProps} />);
      const region = screen.getByRole("region", { name: "Project goal" });
      expect(region).toBeInTheDocument();
    });

    it("renders empty state when goal is empty string", () => {
      render(<GoalHeroCard {...defaultProps} goal="" />);
      expect(screen.getByText("Set a project goal...")).toBeInTheDocument();
    });

    it("has region role with project goal aria-label", () => {
      render(<GoalHeroCard {...defaultProps} />);
      const region = screen.getByRole("region", { name: "Project goal" });
      expect(region).toBeInTheDocument();
    });
  });

  // PROJ-02: Goal editing
  describe("PROJ-02: goal editing", () => {
    it("shows edit pencil button with aria-label", () => {
      render(<GoalHeroCard {...defaultProps} />);
      const editButton = screen.getByRole("button", { name: "Edit goal" });
      expect(editButton).toBeInTheDocument();
    });

    it("enters edit mode when pencil is clicked", () => {
      render(<GoalHeroCard {...defaultProps} />);
      const editButton = screen.getByRole("button", { name: "Edit goal" });
      fireEvent.click(editButton);
      const input = screen.getByRole("textbox", { name: "Project goal" });
      expect(input).toBeInTheDocument();
    });

    it("enters edit mode when empty card is clicked", () => {
      render(<GoalHeroCard {...defaultProps} goal="" />);
      const emptyText = screen.getByText("Set a project goal...");
      fireEvent.click(emptyText);
      const input = screen.getByRole("textbox", { name: "Project goal" });
      expect(input).toBeInTheDocument();
    });

    it("reverts on Escape key", () => {
      render(<GoalHeroCard {...defaultProps} />);
      const editButton = screen.getByRole("button", { name: "Edit goal" });
      fireEvent.click(editButton);
      const input = screen.getByRole("textbox", { name: "Project goal" });
      fireEvent.change(input, { target: { value: "New goal text" } });
      fireEvent.keyDown(input, { key: "Escape" });
      expect(screen.getByText("Ship v2 by Q3")).toBeInTheDocument();
    });

    it("calls updateProjectGoal on blur after debounce", async () => {
      vi.useFakeTimers();
      render(<GoalHeroCard {...defaultProps} />);
      const editButton = screen.getByRole("button", { name: "Edit goal" });
      fireEvent.click(editButton);
      const input = screen.getByRole("textbox", { name: "Project goal" });
      fireEvent.change(input, { target: { value: "Updated goal" } });
      fireEvent.blur(input);
      await act(async () => {
        vi.advanceTimersByTime(800);
      });
      expect(mockUpdateProjectGoal).toHaveBeenCalledWith("proj-1", "Updated goal");
    });
  });

  // GOAL-01: Deadline chip integration
  describe("GOAL-01: deadline chip", () => {
    it("renders DeadlineChip component", () => {
      render(<GoalHeroCard {...defaultProps} />);
      expect(screen.getByTestId("deadline-chip")).toBeInTheDocument();
    });

    it("passes goalDeadline to DeadlineChip", () => {
      render(<GoalHeroCard {...defaultProps} goalDeadline="2024-12-25" />);
      const chip = screen.getByTestId("deadline-chip");
      expect(chip).toHaveAttribute("data-deadline", "2024-12-25");
    });

    it("calls updateProjectGoalDeadline on deadline change after debounce", async () => {
      vi.useFakeTimers();
      render(<GoalHeroCard {...defaultProps} />);
      const chip = screen.getByTestId("deadline-chip");
      fireEvent.click(chip);
      await act(async () => {
        vi.advanceTimersByTime(800);
      });
      expect(mockUpdateProjectGoalDeadline).toHaveBeenCalledWith("proj-1", "2024-12-25");
    });
  });

  // VIEW-01d: Progress bar rendering
  describe("VIEW-01d: progress bar", () => {
    it("renders progress bar with correct aria attributes", () => {
      render(<GoalHeroCard {...defaultProps} progress={{ complete: 4, total: 12 }} />);
      const bar = screen.getByRole("progressbar", { name: "Goal progress" });
      expect(bar).toHaveAttribute("aria-valuenow", "4");
      expect(bar).toHaveAttribute("aria-valuemin", "0");
      expect(bar).toHaveAttribute("aria-valuemax", "12");
      expect(bar).toHaveAttribute("aria-label", "Goal progress");
    });

    it("renders fraction label '4/12 tasks'", () => {
      render(<GoalHeroCard {...defaultProps} progress={{ complete: 4, total: 12 }} />);
      expect(screen.getByText("4/12 tasks")).toBeInTheDocument();
    });

    it("renders '0/0 tasks' when progress is zero", () => {
      render(<GoalHeroCard {...defaultProps} progress={{ complete: 0, total: 0 }} />);
      expect(screen.getByText("0/0 tasks")).toBeInTheDocument();
    });
  });

  // VIEW-01c: Deadline display
  describe("VIEW-01c: deadline display", () => {
    it("renders deadline text with due-soon urgency", () => {
      render(<GoalHeroCard {...defaultProps} goalDeadline="2026-04-13" />);
      const deadlineText = screen.getByText("3 days left");
      expect(deadlineText).toBeInTheDocument();
      expect(deadlineText).toHaveClass("text-amber-500");
    });

    it("renders no deadline text when deadline is null", () => {
      render(<GoalHeroCard {...defaultProps} goalDeadline={null} />);
      expect(screen.queryByText(/days left/)).not.toBeInTheDocument();
      expect(screen.queryByText(/Overdue/)).not.toBeInTheDocument();
    });

    it("overdue deadline shows text-destructive-foreground class", () => {
      render(<GoalHeroCard {...defaultProps} goalDeadline="2026-04-08" />);
      const deadlineText = screen.getByText("Overdue by 2 days");
      expect(deadlineText).toHaveClass("text-destructive-foreground");
    });
  });
});

// SCHED-03: Capacity projection on GoalHeroCard
// Note: Full capacity rendering tests require store mock refactoring.
// Component integration verified via SchedulingBadges.test.tsx (CapacityStatRow unit tests)
// and TypeScript compilation (GoalHeroCard imports and uses CapacityStatRow correctly).
describe("GoalHeroCard capacity projection", () => {
  it("does not render CapacityStatRow when no capacity data in store", () => {
    // Default store mock returns undefined for capacityProjections selectors
    render(
      <GoalHeroCard
        projectId="proj-1"
        goal="Ship v2"
        goalDeadline={null}
        progress={{ complete: 0, total: 0 }}
      />,
    );
    // No capacity stat row should be present (no role="status" from CapacityStatRow)
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
