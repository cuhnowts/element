import { describe, it } from "vitest";

describe("findActivePhase", () => {
  it.todo("returns first phase with incomplete tasks sorted by sortOrder");
  it.todo("returns empty phase as active (no tasks = not complete)");
  it.todo("skips phases where all tasks are complete or skipped");
  it.todo("returns last phase when all phases are complete");
  it.todo("returns null when no phases exist");
});

describe("computeActivePhaseProgress", () => {
  it.todo("returns percent 0 and null activePhaseId when no phases");
  it.todo("computes percentage from complete / countable tasks in active phase");
  it.todo("excludes skipped tasks from both numerator and denominator (D-13)");
  it.todo("returns 100% when all non-skipped tasks are complete");
  it.todo("returns 0% when no tasks are complete");
  it.todo("returns activePhaseId matching the active phase");
});
