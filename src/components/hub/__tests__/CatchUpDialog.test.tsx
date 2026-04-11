import { describe, it } from "vitest";

describe("CatchUpDialog", () => {
  // GOAL-03: Catch-up actions
  it.todo("groups tasks by project name (D-12)");
  it.todo("removes task row when Skip clicked and calls updateTaskStatus with 'skipped' (D-08)");
  it.todo("removes task row when Today clicked and calls updateTask with today's date (D-08)");
  it.todo("removes task row when Keep clicked without API call (D-08)");
  it.todo("bulk 'Skip all' skips all visible tasks (D-09)");
  it.todo("bulk 'Reschedule all to today' reschedules all visible tasks (D-09)");
  it.todo("per-project 'Skip all' only affects that project's tasks (D-12)");
  it.todo("per-project 'Reschedule all' only affects that project's tasks (D-12)");
  it.todo("auto-closes dialog when all tasks resolved");
  it.todo("shows 'All caught up!' message when no tasks remain");
});
