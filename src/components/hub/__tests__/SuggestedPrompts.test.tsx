import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { BriefingJSON } from "@/types/briefing";

const mockSetPendingInput = vi.fn();

vi.mock("@/stores/useHubChatStore", () => ({
  useHubChatStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({
      setPendingInput: mockSetPendingInput,
    }),
}));

import { SuggestedPrompts } from "../SuggestedPrompts";

const urgentBriefing: BriefingJSON = {
  summary: "Busy day",
  projects: [
    {
      name: "Overdue Project",
      tags: ["overdue"],
      blockers: [],
      deadlines: ["Due yesterday"],
      wins: [],
    },
    {
      name: "Normal Project",
      tags: ["on-track"],
      blockers: [],
      deadlines: [],
      wins: [],
    },
  ],
};

const blockerBriefing: BriefingJSON = {
  summary: "Some blocks",
  projects: [
    {
      name: "Blocked Project",
      tags: ["on-track"],
      blockers: ["Waiting on API key"],
      deadlines: [],
      wins: [],
    },
  ],
};

const calmBriefing: BriefingJSON = {
  summary: "Calm day",
  projects: [
    {
      name: "Smooth Project",
      tags: ["on-track"],
      blockers: [],
      deadlines: [],
      wins: ["Shipped"],
    },
  ],
};

describe("SuggestedPrompts", () => {
  it('renders "What\'s most urgent today?" when briefing has overdue project', () => {
    render(<SuggestedPrompts briefingData={urgentBriefing} hasMessages={false} />);
    expect(screen.getByText("What's most urgent today?")).toBeInTheDocument();
  });

  it('renders "Help me unblock stalled projects" when briefing has project with blockers', () => {
    render(<SuggestedPrompts briefingData={blockerBriefing} hasMessages={false} />);
    expect(screen.getByText("Help me unblock stalled projects")).toBeInTheDocument();
  });

  it('renders "What should I focus on first?" as fallback', () => {
    render(<SuggestedPrompts briefingData={calmBriefing} hasMessages={false} />);
    expect(screen.getByText("What should I focus on first?")).toBeInTheDocument();
  });

  it("clicking a suggested prompt calls setPendingInput with that prompt text", async () => {
    const user = userEvent.setup();
    render(<SuggestedPrompts briefingData={urgentBriefing} hasMessages={false} />);
    await user.click(screen.getByText("What's most urgent today?"));
    expect(mockSetPendingInput).toHaveBeenCalledWith("What's most urgent today?");
  });

  it("does not render when hasMessages is true", () => {
    render(<SuggestedPrompts briefingData={urgentBriefing} hasMessages={true} />);
    expect(screen.queryByText("What's most urgent today?")).not.toBeInTheDocument();
    expect(screen.queryByText("Reschedule my afternoon")).not.toBeInTheDocument();
  });
});
