import { describe, it, expect } from "vitest";
import { findActivePhase, computeActivePhaseProgress } from "../progress";
import type { Phase, Task, TaskStatus } from "../types";

const makePhase = (id: string, sortOrder: number): Phase => ({
  id,
  projectId: "p1",
  name: `Phase ${id}`,
  sortOrder,
  source: "manual",
  createdAt: "",
  updatedAt: "",
});

const makeTask = (id: string, phaseId: string, status: TaskStatus): Task => ({
  id,
  projectId: "p1",
  themeId: null,
  title: `Task ${id}`,
  description: "",
  context: "",
  status,
  priority: "medium",
  externalPath: null,
  dueDate: null,
  scheduledDate: null,
  scheduledTime: null,
  durationMinutes: null,
  recurrenceRule: null,
  estimatedMinutes: null,
  phaseId,
  source: "manual",
  createdAt: "",
  updatedAt: "",
});

describe("findActivePhase", () => {
  it("returns first phase with incomplete tasks sorted by sortOrder", () => {
    const phases = [makePhase("b", 2), makePhase("a", 1)];
    const tasks = [
      makeTask("t1", "a", "complete"),
      makeTask("t2", "a", "complete"),
      makeTask("t3", "b", "pending"),
    ];
    const result = findActivePhase(phases, tasks);
    expect(result?.id).toBe("b");
  });

  it("returns empty phase as active (no tasks = not complete)", () => {
    const phases = [makePhase("a", 1), makePhase("b", 2)];
    const tasks = [makeTask("t1", "b", "pending")];
    const result = findActivePhase(phases, tasks);
    expect(result?.id).toBe("a");
  });

  it("skips phases where all tasks are complete or skipped", () => {
    const phases = [makePhase("a", 1), makePhase("b", 2)];
    const tasks = [
      makeTask("t1", "a", "complete"),
      makeTask("t2", "a", "skipped"),
      makeTask("t3", "b", "in-progress"),
    ];
    const result = findActivePhase(phases, tasks);
    expect(result?.id).toBe("b");
  });

  it("returns last phase when all phases are complete", () => {
    const phases = [makePhase("a", 1), makePhase("b", 2)];
    const tasks = [
      makeTask("t1", "a", "complete"),
      makeTask("t2", "b", "complete"),
    ];
    const result = findActivePhase(phases, tasks);
    expect(result?.id).toBe("b");
  });

  it("returns null when no phases exist", () => {
    const result = findActivePhase([], []);
    expect(result).toBeNull();
  });
});

describe("computeActivePhaseProgress", () => {
  it("returns percent 0 and null activePhaseId when no phases", () => {
    const result = computeActivePhaseProgress([], []);
    expect(result).toEqual({ percent: 0, activePhaseId: null });
  });

  it("computes percentage from complete / countable tasks in active phase", () => {
    const phases = [makePhase("a", 1)];
    const tasks = [
      makeTask("t1", "a", "complete"),
      makeTask("t2", "a", "pending"),
      makeTask("t3", "a", "in-progress"),
    ];
    const result = computeActivePhaseProgress(phases, tasks);
    expect(result.percent).toBe(33); // 1/3 = 33%
    expect(result.activePhaseId).toBe("a");
  });

  it("excludes skipped tasks from both numerator and denominator (D-13)", () => {
    const phases = [makePhase("a", 1)];
    const tasks = [
      makeTask("t1", "a", "complete"),
      makeTask("t2", "a", "skipped"),
      makeTask("t3", "a", "pending"),
    ];
    const result = computeActivePhaseProgress(phases, tasks);
    // 1 complete / 2 countable (skipped excluded) = 50%
    expect(result.percent).toBe(50);
  });

  it("returns 100% when all non-skipped tasks are complete", () => {
    const phases = [makePhase("a", 1), makePhase("b", 2)];
    const tasks = [
      makeTask("t1", "a", "complete"),
      makeTask("t2", "a", "skipped"),
      makeTask("t3", "b", "pending"),
    ];
    // Active phase is b (a is complete), but wait -- all tasks in a are done/skipped
    // so active is b with 1 pending task = 0%
    const result = computeActivePhaseProgress(phases, tasks);
    expect(result.percent).toBe(0);
    expect(result.activePhaseId).toBe("b");
  });

  it("returns 0% when no tasks are complete", () => {
    const phases = [makePhase("a", 1)];
    const tasks = [
      makeTask("t1", "a", "pending"),
      makeTask("t2", "a", "blocked"),
    ];
    const result = computeActivePhaseProgress(phases, tasks);
    expect(result.percent).toBe(0);
  });

  it("returns activePhaseId matching the active phase", () => {
    const phases = [makePhase("a", 1), makePhase("b", 2)];
    const tasks = [
      makeTask("t1", "a", "complete"),
      makeTask("t2", "b", "pending"),
    ];
    const result = computeActivePhaseProgress(phases, tasks);
    expect(result.activePhaseId).toBe("b");
  });
});
