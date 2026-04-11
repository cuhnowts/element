import { describe, expect, it } from "vitest";
import type { Phase, Task } from "@/lib/types";
import { deadlineDisplay, findActivePhase, sortTasksForFlatList } from "../projectDetailUtils";

// --- Helpers ---

function makePhase(overrides: Partial<Phase> & { id: string; sortOrder: number }): Phase {
  return {
    projectId: "proj-1",
    name: `Phase ${overrides.sortOrder}`,
    source: "manual",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function makeTask(overrides: Partial<Task> & { id: string }): Task {
  return {
    projectId: "proj-1",
    themeId: null,
    title: `Task ${overrides.id}`,
    description: "",
    context: "",
    status: "pending",
    priority: "medium",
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
    ...overrides,
  };
}

// --- findActivePhase ---

describe("findActivePhase", () => {
  it("returns the first phase by sortOrder with incomplete tasks", () => {
    const phases = [makePhase({ id: "p1", sortOrder: 0 }), makePhase({ id: "p2", sortOrder: 1 })];
    const tasks = [
      makeTask({ id: "t1", phaseId: "p1", status: "complete" }),
      makeTask({ id: "t2", phaseId: "p1", status: "complete" }),
      makeTask({ id: "t3", phaseId: "p2", status: "pending" }),
    ];
    expect(findActivePhase(phases, tasks)).toEqual(phases[1]);
  });

  it("returns null when all tasks are complete", () => {
    const phases = [makePhase({ id: "p1", sortOrder: 0 })];
    const tasks = [makeTask({ id: "t1", phaseId: "p1", status: "complete" })];
    expect(findActivePhase(phases, tasks)).toBeNull();
  });

  it("returns null for empty phases array", () => {
    expect(findActivePhase([], [])).toBeNull();
  });

  it("returns first phase if it has incomplete tasks", () => {
    const phases = [makePhase({ id: "p1", sortOrder: 0 }), makePhase({ id: "p2", sortOrder: 1 })];
    const tasks = [
      makeTask({ id: "t1", phaseId: "p1", status: "in-progress" }),
      makeTask({ id: "t2", phaseId: "p2", status: "pending" }),
    ];
    expect(findActivePhase(phases, tasks)).toEqual(phases[0]);
  });
});

// --- sortTasksForFlatList ---

describe("sortTasksForFlatList", () => {
  it("sorts by priority: urgent > high > medium > low", () => {
    const tasks = [
      makeTask({ id: "t1", priority: "low" }),
      makeTask({ id: "t2", priority: "urgent" }),
      makeTask({ id: "t3", priority: "high" }),
      makeTask({ id: "t4", priority: "medium" }),
    ];
    const sorted = sortTasksForFlatList(tasks);
    expect(sorted.map((t) => t.priority)).toEqual(["urgent", "high", "medium", "low"]);
  });

  it("sorts same-priority tasks by createdAt ascending (older first)", () => {
    const tasks = [
      makeTask({ id: "t1", priority: "high", createdAt: "2026-03-01T00:00:00Z" }),
      makeTask({ id: "t2", priority: "high", createdAt: "2026-01-01T00:00:00Z" }),
    ];
    const sorted = sortTasksForFlatList(tasks);
    expect(sorted.map((t) => t.id)).toEqual(["t2", "t1"]);
  });

  it("returns empty array for empty input", () => {
    expect(sortTasksForFlatList([])).toEqual([]);
  });

  it("sorts by priority first, then by date within same priority", () => {
    const tasks = [
      makeTask({ id: "t1", priority: "low", createdAt: "2026-01-01T00:00:00Z" }),
      makeTask({ id: "t2", priority: "urgent", createdAt: "2026-03-01T00:00:00Z" }),
      makeTask({ id: "t3", priority: "low", createdAt: "2025-12-01T00:00:00Z" }),
    ];
    const sorted = sortTasksForFlatList(tasks);
    expect(sorted.map((t) => t.id)).toEqual(["t2", "t3", "t1"]);
  });
});

// --- deadlineDisplay ---

describe("deadlineDisplay", () => {
  function daysFromNow(n: number): string {
    const d = new Date();
    d.setHours(12, 0, 0, 0); // noon to avoid DST edge cases
    d.setDate(d.getDate() + n);
    // Return YYYY-MM-DD using local date parts to avoid UTC shift
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  it("returns null for null deadline", () => {
    expect(deadlineDisplay(null)).toBeNull();
  });

  it("returns normal urgency for 5 days away", () => {
    const result = deadlineDisplay(daysFromNow(5));
    expect(result).toEqual({ text: "5 days left", urgency: "normal" });
  });

  it("returns due-soon urgency for 3 days away", () => {
    const result = deadlineDisplay(daysFromNow(3));
    expect(result).toEqual({ text: "3 days left", urgency: "due-soon" });
  });

  it("returns 'Due tomorrow' for 1 day away", () => {
    const result = deadlineDisplay(daysFromNow(1));
    expect(result).toEqual({ text: "Due tomorrow", urgency: "due-soon" });
  });

  it("returns 'Due today' for today", () => {
    const result = deadlineDisplay(daysFromNow(0));
    expect(result).toEqual({ text: "Due today", urgency: "due-soon" });
  });

  it("returns overdue with plural days for 2 days ago", () => {
    const result = deadlineDisplay(daysFromNow(-2));
    expect(result).toEqual({ text: "Overdue by 2 days", urgency: "overdue" });
  });

  it("returns overdue with singular day for 1 day ago", () => {
    const result = deadlineDisplay(daysFromNow(-1));
    expect(result).toEqual({ text: "Overdue by 1 day", urgency: "overdue" });
  });
});
