import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { CatchUpDialog } from "../CatchUpDialog";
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

const tasks: Task[] = [
  makeTask("t1", "p1"),
  makeTask("t2", "p1"),
  makeTask("t3", "p2"),
];

const projectNames = new Map<string, string>([
  ["t1", "Project Alpha"],
  ["t2", "Project Alpha"],
  ["t3", "Project Beta"],
]);

describe("CatchUpDialog", () => {
  const onClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockedInvoke.mockResolvedValue(undefined);
  });

  it("groups tasks by project name (D-12)", () => {
    render(
      <CatchUpDialog open={true} onClose={onClose} initialTasks={tasks} projectNames={projectNames} />,
    );

    expect(screen.getByText("Project Alpha")).toBeInTheDocument();
    expect(screen.getByText("Project Beta")).toBeInTheDocument();
  });

  it("removes task row when Skip clicked and calls updateTaskStatus with 'skipped' (D-08)", async () => {
    const user = userEvent.setup();
    render(
      <CatchUpDialog open={true} onClose={onClose} initialTasks={tasks} projectNames={projectNames} />,
    );

    const skipButtons = screen.getAllByText("Skip");
    // Click Skip on first task
    await user.click(skipButtons[0]);

    expect(mockedInvoke).toHaveBeenCalledWith("update_task_status", {
      taskId: "t1",
      status: "skipped",
    });

    // Task row should be removed
    await waitFor(() => {
      expect(screen.queryByText("Task t1")).not.toBeInTheDocument();
    });
  });

  it("removes task row when Today clicked and calls updateTask with today's date (D-08)", async () => {
    const user = userEvent.setup();
    render(
      <CatchUpDialog open={true} onClose={onClose} initialTasks={tasks} projectNames={projectNames} />,
    );

    const todayButtons = screen.getAllByText("Today");
    await user.click(todayButtons[0]);

    const today = new Date().toISOString().split("T")[0];
    expect(mockedInvoke).toHaveBeenCalledWith("update_task", {
      taskId: "t1",
      scheduledDate: today,
    });

    await waitFor(() => {
      expect(screen.queryByText("Task t1")).not.toBeInTheDocument();
    });
  });

  it("removes task row when Keep clicked without API call (D-08)", async () => {
    const user = userEvent.setup();
    render(
      <CatchUpDialog open={true} onClose={onClose} initialTasks={tasks} projectNames={projectNames} />,
    );

    const keepButtons = screen.getAllByText("Keep");
    await user.click(keepButtons[0]);

    await waitFor(() => {
      expect(screen.queryByText("Task t1")).not.toBeInTheDocument();
    });

    // Should NOT have called update_task_status or update_task for keep
    expect(mockedInvoke).not.toHaveBeenCalledWith("update_task_status", expect.objectContaining({ taskId: "t1" }));
    expect(mockedInvoke).not.toHaveBeenCalledWith("update_task", expect.objectContaining({ taskId: "t1" }));
  });

  it("bulk 'Skip all' skips all visible tasks (D-09)", async () => {
    const user = userEvent.setup();
    render(
      <CatchUpDialog open={true} onClose={onClose} initialTasks={tasks} projectNames={projectNames} />,
    );

    // Click global Skip all button
    const globalSkipAll = screen.getAllByText("Skip all")[0];
    await user.click(globalSkipAll);

    await waitFor(() => {
      expect(mockedInvoke).toHaveBeenCalledWith("update_task_status", { taskId: "t1", status: "skipped" });
      expect(mockedInvoke).toHaveBeenCalledWith("update_task_status", { taskId: "t2", status: "skipped" });
      expect(mockedInvoke).toHaveBeenCalledWith("update_task_status", { taskId: "t3", status: "skipped" });
    });
  });

  it("bulk 'Reschedule all to today' reschedules all visible tasks (D-09)", async () => {
    const user = userEvent.setup();
    render(
      <CatchUpDialog open={true} onClose={onClose} initialTasks={tasks} projectNames={projectNames} />,
    );

    const rescheduleAllBtn = screen.getByText("Reschedule all to today");
    await user.click(rescheduleAllBtn);

    const today = new Date().toISOString().split("T")[0];
    await waitFor(() => {
      expect(mockedInvoke).toHaveBeenCalledWith("update_task", { taskId: "t1", scheduledDate: today });
      expect(mockedInvoke).toHaveBeenCalledWith("update_task", { taskId: "t2", scheduledDate: today });
      expect(mockedInvoke).toHaveBeenCalledWith("update_task", { taskId: "t3", scheduledDate: today });
    });
  });

  it("per-project 'Skip all' only affects that project's tasks (D-12)", async () => {
    const user = userEvent.setup();
    render(
      <CatchUpDialog open={true} onClose={onClose} initialTasks={tasks} projectNames={projectNames} />,
    );

    // The per-project "Skip all" buttons appear after the global one
    // Global "Skip all" is first, then per-project ones
    const skipAllButtons = screen.getAllByText("Skip all");
    // Click the second one (first per-project group = Project Alpha with t1, t2)
    // Note: button ordering depends on render order - global first, then per-project
    await user.click(skipAllButtons[1]);

    await waitFor(() => {
      expect(mockedInvoke).toHaveBeenCalledWith("update_task_status", { taskId: "t1", status: "skipped" });
      expect(mockedInvoke).toHaveBeenCalledWith("update_task_status", { taskId: "t2", status: "skipped" });
    });

    // Project Beta task should still be visible
    expect(screen.getByText("Task t3")).toBeInTheDocument();
  });

  it("per-project 'Reschedule all' only affects that project's tasks (D-12)", async () => {
    const user = userEvent.setup();
    render(
      <CatchUpDialog open={true} onClose={onClose} initialTasks={tasks} projectNames={projectNames} />,
    );

    // Per-project "Reschedule all" buttons
    const rescheduleButtons = screen.getAllByText("Reschedule all");
    // Click the first per-project one (Project Alpha)
    await user.click(rescheduleButtons[0]);

    const today = new Date().toISOString().split("T")[0];
    await waitFor(() => {
      expect(mockedInvoke).toHaveBeenCalledWith("update_task", { taskId: "t1", scheduledDate: today });
      expect(mockedInvoke).toHaveBeenCalledWith("update_task", { taskId: "t2", scheduledDate: today });
    });

    // Project Beta task should still be visible
    expect(screen.getByText("Task t3")).toBeInTheDocument();
  });

  it("auto-closes dialog when all tasks resolved", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(
      <CatchUpDialog open={true} onClose={onClose} initialTasks={tasks} projectNames={projectNames} />,
    );

    // Skip all tasks via global button
    const globalSkipAll = screen.getAllByText("Skip all")[0];
    await user.click(globalSkipAll);

    // Advance past the 300ms auto-close delay
    vi.advanceTimersByTime(400);

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });

    vi.useRealTimers();
  });

  it("shows 'All caught up!' message when no tasks remain", async () => {
    const user = userEvent.setup();
    render(
      <CatchUpDialog open={true} onClose={onClose} initialTasks={tasks} projectNames={projectNames} />,
    );

    // Skip all tasks
    const globalSkipAll = screen.getAllByText("Skip all")[0];
    await user.click(globalSkipAll);

    await waitFor(() => {
      expect(screen.getByText("All caught up!")).toBeInTheDocument();
    });
  });
});
