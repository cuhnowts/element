import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { BriefingGoal, TimeContext } from "@/types/briefing";
import { GoalSummaryDashboard } from "../GoalSummaryDashboard";

const goals: BriefingGoal[] = [
  { goalName: "Ship v2.0", projectName: "Element", progressPercent: 45, daysRemaining: 5 },
  { goalName: "Stability", projectName: "Backend", progressPercent: 80, daysRemaining: 0 },
  { goalName: "Growth", projectName: "Marketing", progressPercent: 20, daysRemaining: null },
  { goalName: "Cleanup", projectName: "Legacy", progressPercent: 60, daysRemaining: -2 },
];

const timeContext: TimeContext = { meetingCount: 3, availableHours: 4.5, workdayHours: 8 };

describe("GoalSummaryDashboard", () => {
  it("renders nothing when goals is empty", () => {
    const { container } = render(<GoalSummaryDashboard goals={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders 'Your Goals' heading", () => {
    render(<GoalSummaryDashboard goals={goals} timeContext={timeContext} />);
    expect(screen.getByText("Your Goals")).toBeInTheDocument();
  });

  it("renders time context with meeting count and available hours", () => {
    render(<GoalSummaryDashboard goals={goals} timeContext={timeContext} />);
    expect(screen.getByText(/3 meetings today/)).toBeInTheDocument();
    expect(screen.getByText(/4\.5 hrs available/)).toBeInTheDocument();
  });

  it("renders 'No meetings' when meetingCount is 0", () => {
    const noMeetings: TimeContext = { meetingCount: 0, availableHours: 8, workdayHours: 8 };
    render(<GoalSummaryDashboard goals={goals} timeContext={noMeetings} />);
    expect(screen.getByText(/No meetings/)).toBeInTheDocument();
  });

  it("renders a row for each goal", () => {
    render(<GoalSummaryDashboard goals={goals} timeContext={timeContext} />);
    expect(screen.getByText("Ship v2.0")).toBeInTheDocument();
    expect(screen.getByText("Stability")).toBeInTheDocument();
    expect(screen.getByText("Growth")).toBeInTheDocument();
  });

  it("shows 'Due today' for daysRemaining=0", () => {
    render(<GoalSummaryDashboard goals={goals} timeContext={timeContext} />);
    expect(screen.getByText("Due today")).toBeInTheDocument();
  });

  it("shows '{N} days left' for daysRemaining > 1", () => {
    render(<GoalSummaryDashboard goals={goals} timeContext={timeContext} />);
    expect(screen.getByText("5 days left")).toBeInTheDocument();
  });

  it("shows 'Overdue by {N} days' for negative daysRemaining", () => {
    render(<GoalSummaryDashboard goals={goals} timeContext={timeContext} />);
    expect(screen.getByText("Overdue by 2 days")).toBeInTheDocument();
  });

  it("has role='list' on goals container", () => {
    render(<GoalSummaryDashboard goals={goals} timeContext={timeContext} />);
    expect(screen.getByRole("list")).toBeInTheDocument();
  });
});
