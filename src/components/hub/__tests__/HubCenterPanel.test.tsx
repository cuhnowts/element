import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useBriefingStore } from "@/stores/useBriefingStore";
import type { BriefingJSON } from "@/types/briefing";

// Mock tauri invoke
vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn().mockResolvedValue(""),
}));

// Mock tauri event listener
vi.mock("@tauri-apps/api/event", () => ({
  listen: vi.fn().mockResolvedValue(() => {}),
}));

// Mock child components that are not the focus of these tests
vi.mock("../HubChat", () => ({
  HubChat: () => <div data-testid="hub-chat" />,
}));
vi.mock("../ActionChipBar", () => ({
  ActionChipBar: () => <div data-testid="action-chip-bar" />,
}));
vi.mock("../BriefingGreeting", () => ({
  BriefingGreeting: () => <div data-testid="briefing-greeting" />,
}));
vi.mock("../CatchUpBanner", () => ({
  CatchUpBanner: () => <div data-testid="catch-up-banner" />,
}));

// Mock the new wave-2 components to render identifiable markers
vi.mock("../CarryoverSection", () => ({
  CarryoverSection: ({ items }: { items: unknown[] | undefined }) =>
    items && items.length > 0 ? <div data-testid="carryover-section">Carried Over</div> : null,
}));
vi.mock("../GoalSummaryDashboard", () => ({
  GoalSummaryDashboard: ({ goals }: { goals: unknown[] }) =>
    goals.length > 0 ? <div data-testid="goal-summary-dashboard">Your Goals</div> : null,
}));
vi.mock("../DeadlineRiskBanner", () => ({
  DeadlineRiskBanner: ({ conflicts }: { conflicts: unknown[] | undefined }) =>
    conflicts && conflicts.length > 0 ? (
      <div data-testid="deadline-risk-banner">Deadline Risk</div>
    ) : null,
}));

// Import after mocks
import { HubCenterPanel } from "../HubCenterPanel";

const fullBriefingData: BriefingJSON = {
  summary: "Today you have 3 projects to focus on.",
  projects: [
    {
      name: "Element",
      projectId: "p-1",
      tags: ["on-track"],
      blockers: [],
      deadlines: [],
      wins: [],
      goalName: "Ship v2.0",
      goalProgressPercent: 65,
    },
    {
      name: "Side Project",
      projectId: "p-2",
      tags: ["on-track"],
      blockers: [],
      deadlines: [],
      wins: [],
    },
  ],
  goals: [
    {
      goalName: "Ship v2.0",
      projectName: "Element",
      progressPercent: 65,
      daysRemaining: 10,
    },
  ],
  carryover: [
    { taskTitle: "Fix login bug", goalName: "Ship v2.0" },
  ],
  conflicts: [
    { goalName: "Ship v2.0", hoursNeeded: 20, hoursAvailable: 8 },
  ],
  timeContext: {
    meetingCount: 3,
    availableHours: 5,
    workdayHours: 8,
  },
};

describe("HubCenterPanel", () => {
  // BRIEF-01: No auto-fire on hub load
  describe("initial load", () => {
    it.todo("renders greeting and action chips without triggering briefing generation");
    it.todo("does not call invoke('generate_briefing') on mount");
    it.todo("shows contextual summary from generate_context_summary invoke");
  });

  // BRIEF-04: Briefing + chat consolidated
  describe("unified interface", () => {
    it.todo("renders BriefingGreeting, ActionChipBar, and HubChat in single scrollable view");
    it.todo("renders briefing cards inline above chat messages when briefing data exists");
    it.todo("preserves chat messages when briefing is regenerated");
  });

  describe("briefing generation", () => {
    it.todo("calls requestBriefing and invoke on Run Daily Briefing click");
    it.todo("shows skeleton cards when briefingStatus is loading");
    it.todo("shows error message when briefingStatus is error");
  });

  describe("back to top", () => {
    it.todo("shows back-to-top button when scrolled past threshold");
    it.todo("scrolls to top on button click");
  });

  describe("goal-oriented layout (Phase 49)", () => {
    it("renders sections in correct order when all data present", () => {
      // Set briefing data in the store
      useBriefingStore.setState({
        briefingData: fullBriefingData,
        briefingStatus: "complete",
      });

      const { container } = render(<HubCenterPanel />);

      // Check all sections are present
      expect(screen.getByTestId("carryover-section")).toBeInTheDocument();
      expect(screen.getByTestId("goal-summary-dashboard")).toBeInTheDocument();
      expect(screen.getByTestId("deadline-risk-banner")).toBeInTheDocument();
      expect(screen.getByText("Today's Overview")).toBeInTheDocument();
      expect(screen.getByText("Element")).toBeInTheDocument();
      expect(screen.getByText("Other Projects")).toBeInTheDocument();

      // Verify order using DOM position
      const briefingRegion = container.querySelector('[aria-label="Daily briefing"]');
      const html = briefingRegion?.innerHTML ?? "";
      const carryoverPos = html.indexOf("Carried Over");
      const goalsPos = html.indexOf("Your Goals");
      const riskPos = html.indexOf("Deadline Risk");
      const overviewPos = html.indexOf("Today's Overview");
      const otherPos = html.indexOf("Other Projects");

      expect(carryoverPos).toBeLessThan(goalsPos);
      expect(goalsPos).toBeLessThan(riskPos);
      expect(riskPos).toBeLessThan(overviewPos);
      expect(overviewPos).toBeLessThan(otherPos);
    });

    it("separates projects with goals from those without", () => {
      useBriefingStore.setState({
        briefingData: fullBriefingData,
        briefingStatus: "complete",
      });

      render(<HubCenterPanel />);

      // Element has a goal, so it renders as a full card with aria-label
      expect(screen.getByLabelText("Element briefing")).toBeInTheDocument();

      // Side Project has no goal, so it appears in the "Other Projects" compact list
      const otherSection = screen.getByText("Other Projects").parentElement;
      expect(otherSection?.textContent).toContain("Side Project");
    });

    it("does not render Other Projects section when all projects have goals", () => {
      const allGoals: BriefingJSON = {
        ...fullBriefingData,
        projects: fullBriefingData.projects.map((p) => ({
          ...p,
          goalName: "Some Goal",
          goalProgressPercent: 50,
        })),
      };
      useBriefingStore.setState({
        briefingData: allGoals,
        briefingStatus: "complete",
      });

      render(<HubCenterPanel />);

      expect(screen.queryByText("Other Projects")).not.toBeInTheDocument();
    });
  });
});
