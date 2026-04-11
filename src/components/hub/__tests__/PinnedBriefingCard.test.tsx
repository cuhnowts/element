import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BriefingJSON } from "@/types/briefing";

// Mock useBriefingStore
const mockToggleCollapse = vi.fn();
let mockIsCollapsed = false;

vi.mock("@/stores/useBriefingStore", () => ({
  useBriefingStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({
      isCollapsed: mockIsCollapsed,
      toggleCollapse: mockToggleCollapse,
    }),
}));

// Mock child components to avoid testing their internals
vi.mock("../BriefingSummaryCard", () => ({
  BriefingSummaryCard: ({ summary }: { summary: string }) => (
    <div data-testid="briefing-summary-card">{summary}</div>
  ),
}));

vi.mock("../BriefingProjectCard", () => ({
  BriefingProjectCard: ({ project }: { project: { name: string } }) => (
    <div data-testid="briefing-project-card">{project.name}</div>
  ),
}));

import { getCollapsedSummary } from "../CollapsedBriefingSummary";
import { PinnedBriefingCard } from "../PinnedBriefingCard";

const testBriefingData: BriefingJSON = {
  summary: "A productive day ahead",
  projects: [
    {
      name: "Project Alpha",
      projectId: "alpha-1",
      tags: ["overdue"],
      blockers: [],
      deadlines: ["Due today"],
      wins: [],
    },
    {
      name: "Project Beta",
      projectId: "beta-2",
      tags: ["on-track"],
      blockers: [],
      deadlines: [],
      wins: ["Shipped feature"],
    },
    {
      name: "Project Gamma",
      projectId: "gamma-3",
      tags: ["on-track"],
      blockers: [],
      deadlines: [],
      wins: [],
    },
  ],
};

describe("PinnedBriefingCard", () => {
  beforeEach(() => {
    mockIsCollapsed = false;
    mockToggleCollapse.mockClear();
  });

  it("renders BriefingSummaryCard and BriefingProjectCards when expanded", () => {
    render(
      <PinnedBriefingCard
        briefingData={testBriefingData}
        onRunBriefing={vi.fn()}
        isGenerating={false}
        onNavigate={vi.fn()}
      />,
    );
    expect(screen.getByTestId("briefing-summary-card")).toBeInTheDocument();
    expect(screen.getAllByTestId("briefing-project-card")).toHaveLength(3);
  });

  it("renders CollapsedBriefingSummary when collapsed", () => {
    mockIsCollapsed = true;
    render(
      <PinnedBriefingCard
        briefingData={testBriefingData}
        onRunBriefing={vi.fn()}
        isGenerating={false}
        onNavigate={vi.fn()}
      />,
    );
    // Collapsed summary should show
    expect(screen.getByText(/3 projects, 1 needs attention/)).toBeInTheDocument();
  });

  it("has collapse toggle button with aria-label 'Collapse briefing' when expanded", () => {
    render(
      <PinnedBriefingCard
        briefingData={testBriefingData}
        onRunBriefing={vi.fn()}
        isGenerating={false}
        onNavigate={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Collapse briefing")).toBeInTheDocument();
  });

  it("has collapse toggle button with aria-label 'Expand briefing' when collapsed", () => {
    mockIsCollapsed = true;
    render(
      <PinnedBriefingCard
        briefingData={testBriefingData}
        onRunBriefing={vi.fn()}
        isGenerating={false}
        onNavigate={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Expand briefing")).toBeInTheDocument();
  });

  it("has refresh button with aria-label 'Refresh briefing'", () => {
    render(
      <PinnedBriefingCard
        briefingData={testBriefingData}
        onRunBriefing={vi.fn()}
        isGenerating={false}
        onNavigate={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Refresh briefing")).toBeInTheDocument();
  });

  it("has aria-label 'Daily briefing' on the card", () => {
    render(
      <PinnedBriefingCard
        briefingData={testBriefingData}
        onRunBriefing={vi.fn()}
        isGenerating={false}
        onNavigate={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Daily briefing")).toBeInTheDocument();
  });
});

describe("getCollapsedSummary", () => {
  it('shows "3 projects, 1 needs attention" for 3 projects with 1 overdue', () => {
    expect(getCollapsedSummary(testBriefingData)).toBe("3 projects, 1 needs attention");
  });

  it('shows "2 projects on track" when no urgent projects', () => {
    const data: BriefingJSON = {
      summary: "All good",
      projects: [
        { name: "A", tags: ["on-track"], blockers: [], deadlines: [], wins: [] },
        { name: "B", tags: ["on-track"], blockers: [], deadlines: [], wins: [] },
      ],
    };
    expect(getCollapsedSummary(data)).toBe("2 projects on track");
  });

  it('shows "No active projects" when projects array is empty', () => {
    const data: BriefingJSON = { summary: "Nothing", projects: [] };
    expect(getCollapsedSummary(data)).toBe("No active projects");
  });
});
