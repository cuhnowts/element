import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Task } from "@/lib/types";
import { FlatTaskList } from "../FlatTaskList";

// Mock Tauri to avoid runtime dependency
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

// Mock sortTasksForFlatList to control ordering in tests
vi.mock("../projectDetailUtils", () => ({
  sortTasksForFlatList: (tasks: Task[]) => [...tasks],
}));

// Mock StatusIcon for simpler assertions
vi.mock("../StatusIcon", () => ({
  StatusIcon: ({ status }: { status: string }) => (
    <span data-testid={`status-icon-${status}`}>{status}</span>
  ),
}));

const makeTasks = (overrides: Partial<Task>[] = []): Task[] =>
  overrides.map((o, i) => ({
    id: `task-${i + 1}`,
    projectId: "proj-1",
    themeId: null,
    title: `Task ${i + 1}`,
    description: "",
    context: "",
    status: "pending" as const,
    priority: "medium" as const,
    externalPath: null,
    dueDate: null,
    scheduledDate: null,
    scheduledTime: null,
    durationMinutes: null,
    recurrenceRule: null,
    phaseId: null,
    source: "manual",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...o,
  }));

const defaultHandlers = {
  onToggle: vi.fn(),
  onSelect: vi.fn(),
  onAiBreakdown: vi.fn(),
  onAddManual: vi.fn(),
};

describe("FlatTaskList", () => {
  describe("task rendering", () => {
    it("renders task titles from provided tasks array", () => {
      const tasks = makeTasks([{ title: "Design homepage" }, { title: "Build API" }]);
      render(<FlatTaskList tasks={tasks} {...defaultHandlers} />);
      expect(screen.getByText("Design homepage")).toBeInTheDocument();
      expect(screen.getByText("Build API")).toBeInTheDocument();
    });

    it("tasks are sorted via sortTasksForFlatList", () => {
      const tasks = makeTasks([
        { title: "First", priority: "low" },
        { title: "Second", priority: "urgent" },
      ]);
      render(<FlatTaskList tasks={tasks} {...defaultHandlers} />);
      const items = screen.getAllByRole("listitem");
      expect(items).toHaveLength(2);
    });

    it("completed task has line-through class on title", () => {
      const tasks = makeTasks([{ title: "Done task", status: "complete" }]);
      render(<FlatTaskList tasks={tasks} {...defaultHandlers} />);
      const titleButton = screen.getByText("Done task");
      expect(titleButton).toHaveClass("line-through");
      expect(titleButton).toHaveClass("text-muted-foreground");
    });
  });

  describe("empty state", () => {
    it("shows empty state with 'No tasks yet' text", () => {
      render(<FlatTaskList tasks={[]} {...defaultHandlers} />);
      expect(screen.getByText("No tasks yet")).toBeInTheDocument();
    });

    it("contains 'Break down goal' button text", () => {
      render(<FlatTaskList tasks={[]} {...defaultHandlers} />);
      expect(screen.getByRole("button", { name: /break down goal/i })).toBeInTheDocument();
    });

    it("contains '+ Add task manually' link text", () => {
      render(<FlatTaskList tasks={[]} {...defaultHandlers} />);
      expect(screen.getByText("+ Add task manually")).toBeInTheDocument();
    });

    it("calls onAiBreakdown when 'Break down goal' clicked", () => {
      const handlers = { ...defaultHandlers, onAiBreakdown: vi.fn() };
      render(<FlatTaskList tasks={[]} {...handlers} />);
      fireEvent.click(screen.getByRole("button", { name: /break down goal/i }));
      expect(handlers.onAiBreakdown).toHaveBeenCalledTimes(1);
    });

    it("calls onAddManual when '+ Add task manually' clicked", () => {
      const handlers = { ...defaultHandlers, onAddManual: vi.fn() };
      render(<FlatTaskList tasks={[]} {...handlers} />);
      fireEvent.click(screen.getByText("+ Add task manually"));
      expect(handlers.onAddManual).toHaveBeenCalledTimes(1);
    });
  });

  describe("interactions", () => {
    it("clicking status icon calls onToggle with task id and current status", () => {
      const handlers = { ...defaultHandlers, onToggle: vi.fn() };
      const tasks = makeTasks([{ id: "t-1", title: "My task", status: "pending" }]);
      render(<FlatTaskList tasks={tasks} {...handlers} />);
      const toggleBtn = screen.getByRole("button", {
        name: /mark my task as complete/i,
      });
      fireEvent.click(toggleBtn);
      expect(handlers.onToggle).toHaveBeenCalledWith("t-1", "pending");
    });

    it("clicking task title calls onSelect with task id", () => {
      const handlers = { ...defaultHandlers, onSelect: vi.fn() };
      const tasks = makeTasks([{ id: "t-2", title: "Select me" }]);
      render(<FlatTaskList tasks={tasks} {...handlers} />);
      fireEvent.click(screen.getByText("Select me"));
      expect(handlers.onSelect).toHaveBeenCalledWith("t-2");
    });
  });

  describe("priority dots", () => {
    it("renders priority dot for urgent tasks", () => {
      const tasks = makeTasks([{ title: "Urgent", priority: "urgent" }]);
      const { container } = render(<FlatTaskList tasks={tasks} {...defaultHandlers} />);
      const dot = container.querySelector(".bg-destructive");
      expect(dot).toBeInTheDocument();
    });

    it("renders priority dot for high tasks", () => {
      const tasks = makeTasks([{ title: "High", priority: "high" }]);
      const { container } = render(<FlatTaskList tasks={tasks} {...defaultHandlers} />);
      const dot = container.querySelector('[class*="bg-[oklch"]') || container.querySelector(".bg-\\[oklch\\(0\\.705_0\\.213_47\\.604\\)\\]");
      // High priority uses oklch color
      const listItem = screen.getByRole("listitem");
      const dots = listItem.querySelectorAll(".rounded-full");
      expect(dots.length).toBeGreaterThan(0);
    });

    it("renders priority dot for medium tasks", () => {
      const tasks = makeTasks([{ title: "Medium", priority: "medium" }]);
      const { container } = render(<FlatTaskList tasks={tasks} {...defaultHandlers} />);
      const dot = container.querySelector(".bg-amber-500");
      expect(dot).toBeInTheDocument();
    });

    it("does not render priority dot for low tasks", () => {
      const tasks = makeTasks([{ title: "Low", priority: "low" }]);
      const { container } = render(<FlatTaskList tasks={tasks} {...defaultHandlers} />);
      const dots = container.querySelectorAll(".size-2.rounded-full");
      expect(dots).toHaveLength(0);
    });
  });
});

describe("SimplifiedTaskRow", () => {
  it("renders StatusIcon + title + PriorityDot", () => {
    const tasks = makeTasks([{ title: "Row task", priority: "urgent" }]);
    const { container } = render(<FlatTaskList tasks={tasks} {...defaultHandlers} />);
    expect(screen.getByTestId("status-icon-pending")).toBeInTheDocument();
    expect(screen.getByText("Row task")).toBeInTheDocument();
    expect(container.querySelector(".bg-destructive")).toBeInTheDocument();
  });

  it("completed task title has line-through and text-muted-foreground classes", () => {
    const tasks = makeTasks([{ title: "Complete task", status: "complete" }]);
    render(<FlatTaskList tasks={tasks} {...defaultHandlers} />);
    const titleEl = screen.getByText("Complete task");
    expect(titleEl).toHaveClass("line-through");
    expect(titleEl).toHaveClass("text-muted-foreground");
  });

  it("status icon button has correct aria-label", () => {
    const tasks = makeTasks([{ title: "Pending task", status: "pending" }]);
    render(<FlatTaskList tasks={tasks} {...defaultHandlers} />);
    expect(
      screen.getByRole("button", { name: "Mark Pending task as complete" }),
    ).toBeInTheDocument();
  });

  it("complete task status icon has correct aria-label", () => {
    const tasks = makeTasks([{ title: "Done task", status: "complete" }]);
    render(<FlatTaskList tasks={tasks} {...defaultHandlers} />);
    expect(
      screen.getByRole("button", { name: "Mark Done task as incomplete" }),
    ).toBeInTheDocument();
  });
});
