import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useBriefingStore } from "@/stores/useBriefingStore";
import { useHubChatStore } from "@/stores/useHubChatStore";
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

// Mock the Plan 02 components to render identifiable markers
vi.mock("../PinnedBriefingCard", () => ({
  PinnedBriefingCard: ({ briefingData }: { briefingData: BriefingJSON }) => (
    <div data-testid="pinned-briefing-card">{briefingData.summary}</div>
  ),
}));
vi.mock("../SuggestedPrompts", () => ({
  SuggestedPrompts: ({ hasMessages }: { briefingData: BriefingJSON; hasMessages: boolean }) =>
    hasMessages ? null : <div data-testid="suggested-prompts">Suggested Prompts</div>,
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
  carryover: [{ taskTitle: "Fix login bug", goalName: "Ship v2.0" }],
  conflicts: [{ goalName: "Ship v2.0", hoursNeeded: 20, hoursAvailable: 8 }],
  timeContext: {
    meetingCount: 3,
    availableHours: 5,
    workdayHours: 8,
  },
};

describe("HubCenterPanel", () => {
  beforeEach(() => {
    // Reset stores to initial state before each test
    useBriefingStore.setState({
      briefingData: null,
      briefingStatus: "idle",
      briefingError: null,
      contextSummary: null,
      lastRefreshedAt: null,
      isCollapsed: false,
    });
    useHubChatStore.setState({
      messages: [],
      isStreaming: false,
      streamingContent: "",
      error: null,
      lastUserMessage: null,
      pendingInput: "",
    });
  });

  describe("pinned briefing card (Phase 50)", () => {
    it("renders PinnedBriefingCard when briefingData is set", () => {
      useBriefingStore.setState({
        briefingData: fullBriefingData,
        briefingStatus: "complete",
        lastRefreshedAt: Date.now(),
      });

      render(<HubCenterPanel />);

      expect(screen.getByTestId("pinned-briefing-card")).toBeInTheDocument();
      expect(screen.getByText("Today you have 3 projects to focus on.")).toBeInTheDocument();
    });

    it("does not render PinnedBriefingCard when briefingData is null", () => {
      useBriefingStore.setState({
        briefingData: null,
        briefingStatus: "idle",
      });

      render(<HubCenterPanel />);

      expect(screen.queryByTestId("pinned-briefing-card")).not.toBeInTheDocument();
    });
  });

  describe("suggested prompts (Phase 50)", () => {
    it("renders SuggestedPrompts when briefingData exists and messages is empty", () => {
      useBriefingStore.setState({
        briefingData: fullBriefingData,
        briefingStatus: "complete",
        lastRefreshedAt: Date.now(),
      });
      useHubChatStore.setState({ messages: [] });

      render(<HubCenterPanel />);

      expect(screen.getByTestId("suggested-prompts")).toBeInTheDocument();
    });

    it("does not render SuggestedPrompts when messages exist", () => {
      useBriefingStore.setState({
        briefingData: fullBriefingData,
        briefingStatus: "complete",
        lastRefreshedAt: Date.now(),
      });
      useHubChatStore.setState({
        messages: [
          {
            id: "m-1",
            role: "user",
            content: "Hello",
            timestamp: Date.now(),
          },
        ],
      });

      render(<HubCenterPanel />);

      expect(screen.queryByTestId("suggested-prompts")).not.toBeInTheDocument();
    });

    it("does not render SuggestedPrompts when briefingData is null", () => {
      useBriefingStore.setState({
        briefingData: null,
        briefingStatus: "idle",
      });

      render(<HubCenterPanel />);

      expect(screen.queryByTestId("suggested-prompts")).not.toBeInTheDocument();
    });
  });

  describe("auto-generate on first visit (Phase 50)", () => {
    it("triggers briefing generation when lastRefreshedAt is null", async () => {
      const requestBriefing = vi.fn();
      useBriefingStore.setState({
        briefingStatus: "idle",
        lastRefreshedAt: null,
        requestBriefing,
      });

      render(<HubCenterPanel />);

      // The auto-generate effect calls onRunBriefing which calls requestBriefing
      expect(requestBriefing).toHaveBeenCalled();
    });

    it("does not trigger generation when already refreshed today", () => {
      const requestBriefing = vi.fn();
      useBriefingStore.setState({
        briefingStatus: "complete",
        lastRefreshedAt: Date.now(), // refreshed just now
        requestBriefing,
      });

      render(<HubCenterPanel />);

      expect(requestBriefing).not.toHaveBeenCalled();
    });
  });

  describe("loading and error states", () => {
    it("shows skeleton cards when briefingStatus is loading and no data", () => {
      useBriefingStore.setState({
        briefingData: null,
        briefingStatus: "loading",
      });

      const { container } = render(<HubCenterPanel />);

      const skeletons = container.querySelectorAll(".animate-pulse");
      expect(skeletons.length).toBe(3);
    });

    it("does not show skeleton when loading but briefingData exists", () => {
      useBriefingStore.setState({
        briefingData: fullBriefingData,
        briefingStatus: "loading",
        lastRefreshedAt: Date.now(),
      });

      const { container } = render(<HubCenterPanel />);

      const skeletons = container.querySelectorAll(".animate-pulse");
      expect(skeletons.length).toBe(0);
    });

    it("shows error message when briefingStatus is error", () => {
      useBriefingStore.setState({
        briefingData: null,
        briefingStatus: "error",
        briefingError: "AI provider not configured",
      });

      render(<HubCenterPanel />);

      expect(screen.getByText("AI provider not configured")).toBeInTheDocument();
    });
  });

  describe("layout structure", () => {
    it("renders BriefingGreeting, ActionChipBar, and HubChat", () => {
      render(<HubCenterPanel />);

      expect(screen.getByTestId("briefing-greeting")).toBeInTheDocument();
      expect(screen.getByTestId("action-chip-bar")).toBeInTheDocument();
      expect(screen.getByTestId("hub-chat")).toBeInTheDocument();
    });
  });
});
