import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { CatchUpBanner } from "../CatchUpBanner";
import type { Task } from "@/lib/types";

const mockedInvoke = vi.mocked(invoke);

const makeTask = (id: string, projectId: string): Task => ({
  id,
  projectId,
  themeId: null,
  title: `Task ${id}`,
  description: "",
  context: "",
  status: "pending",
  priority: "medium",
  externalPath: null,
  dueDate: "2026-04-01",
  scheduledDate: null,
  scheduledTime: null,
  durationMinutes: null,
  recurrenceRule: null,
  phaseId: null,
  source: "manual",
  createdAt: "",
  updatedAt: "",
});

const mockOverdueResults: [Task, string][] = [
  [makeTask("t1", "p1"), "Project Alpha"],
  [makeTask("t2", "p1"), "Project Alpha"],
  [makeTask("t3", "p2"), "Project Beta"],
];

describe("CatchUpBanner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders banner with task count when overdue tasks exist (D-07)", async () => {
    mockedInvoke.mockImplementation((cmd: string) => {
      if (cmd === "list_overdue_stale_tasks") return Promise.resolve(mockOverdueResults);
      return Promise.resolve(undefined);
    });

    render(<CatchUpBanner />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
    expect(screen.getByText(/3 overdue tasks/)).toBeInTheDocument();
  });

  it("renders project count in banner message", async () => {
    mockedInvoke.mockImplementation((cmd: string) => {
      if (cmd === "list_overdue_stale_tasks") return Promise.resolve(mockOverdueResults);
      return Promise.resolve(undefined);
    });

    render(<CatchUpBanner />);

    await waitFor(() => {
      expect(screen.getByText(/2 projects/)).toBeInTheDocument();
    });
  });

  it("renders nothing when no overdue tasks", async () => {
    mockedInvoke.mockImplementation((cmd: string) => {
      if (cmd === "list_overdue_stale_tasks") return Promise.resolve([]);
      return Promise.resolve(undefined);
    });

    const { container } = render(<CatchUpBanner />);

    // Wait for loading to complete
    await waitFor(() => {
      expect(mockedInvoke).toHaveBeenCalledWith("list_overdue_stale_tasks");
    });

    expect(container.innerHTML).toBe("");
  });

  it("dismisses banner when Dismiss clicked (session-level)", async () => {
    const user = userEvent.setup();
    mockedInvoke.mockImplementation((cmd: string) => {
      if (cmd === "list_overdue_stale_tasks") return Promise.resolve(mockOverdueResults);
      return Promise.resolve(undefined);
    });

    const { container } = render(<CatchUpBanner />);

    await waitFor(() => {
      expect(screen.getByText("Dismiss")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Dismiss"));

    expect(container.querySelector('[role="alert"]')).not.toBeInTheDocument();
  });

  it("opens CatchUpDialog when 'Catch up' clicked", async () => {
    const user = userEvent.setup();
    mockedInvoke.mockImplementation((cmd: string) => {
      if (cmd === "list_overdue_stale_tasks") return Promise.resolve(mockOverdueResults);
      return Promise.resolve(undefined);
    });

    render(<CatchUpBanner />);

    await waitFor(() => {
      expect(screen.getByText("Catch up")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Catch up"));

    await waitFor(() => {
      expect(screen.getByText("Catch Up")).toBeInTheDocument(); // Dialog title
    });
  });

  it("renders nothing while loading", () => {
    // invoke never resolves during this test
    mockedInvoke.mockImplementation(() => new Promise(() => {}));

    const { container } = render(<CatchUpBanner />);

    expect(container.innerHTML).toBe("");
  });
});
