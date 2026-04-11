import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { BriefingProject } from "@/types/briefing";

const mockSetPendingInput = vi.fn();

vi.mock("@/stores/useHubChatStore", () => ({
  useHubChatStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({
      setPendingInput: mockSetPendingInput,
    }),
}));

import { BriefingChips } from "../BriefingChips";

const overdueProject: BriefingProject = {
  name: "Urgent Project",
  tags: ["overdue"],
  blockers: [],
  deadlines: ["Due yesterday"],
  wins: [],
};

const blockedProject: BriefingProject = {
  name: "Blocked Project",
  tags: ["blocked"],
  blockers: ["API down"],
  deadlines: [],
  wins: [],
};

const onTrackProject: BriefingProject = {
  name: "Smooth Project",
  tags: ["on-track"],
  blockers: [],
  deadlines: [],
  wins: ["Shipped feature"],
};

describe("BriefingChips", () => {
  it('renders "What should I do?" chip for project with "overdue" tag', () => {
    render(<BriefingChips project={overdueProject} />);
    expect(screen.getByText("What should I do?")).toBeInTheDocument();
  });

  it('renders "What should I do?" chip for project with "blocked" tag', () => {
    render(<BriefingChips project={blockedProject} />);
    expect(screen.getByText("What should I do?")).toBeInTheDocument();
  });

  it('renders "Focus on this" chip for any project', () => {
    render(<BriefingChips project={onTrackProject} />);
    expect(screen.getByText("Focus on this")).toBeInTheDocument();
  });

  it('renders "Defer to tomorrow" chip for any project', () => {
    render(<BriefingChips project={onTrackProject} />);
    expect(screen.getByText("Defer to tomorrow")).toBeInTheDocument();
  });

  it('renders "Tell me more" chip for project with "on-track" tag (no overdue/blocked)', () => {
    render(<BriefingChips project={onTrackProject} />);
    expect(screen.getByText("Tell me more")).toBeInTheDocument();
  });

  it('does not render "Tell me more" for overdue project', () => {
    render(<BriefingChips project={overdueProject} />);
    expect(screen.queryByText("Tell me more")).not.toBeInTheDocument();
  });

  it("clicking a chip calls setPendingInput with expected prompt text", async () => {
    const user = userEvent.setup();
    render(<BriefingChips project={overdueProject} />);
    await user.click(screen.getByText("What should I do?"));
    expect(mockSetPendingInput).toHaveBeenCalledWith(
      "What should I do about Urgent Project?",
    );
  });

  it("clicking Focus on this chip calls setPendingInput with project name", async () => {
    const user = userEvent.setup();
    render(<BriefingChips project={onTrackProject} />);
    await user.click(screen.getByText("Focus on this"));
    expect(mockSetPendingInput).toHaveBeenCalledWith(
      "I want to focus on Smooth Project today",
    );
  });
});
