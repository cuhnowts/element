import { describe, it } from "vitest";

describe("isDeadlineDueSoon", () => {
  it.todo("returns true when deadline is today");
  it.todo("returns true when deadline is within 3 days");
  it.todo("returns false when deadline is 4+ days away");
  it.todo("returns false when deadline is in the past (overdue)");
});

describe("getDeadlineUrgency", () => {
  it.todo("returns 'overdue' when deadline is past");
  it.todo("returns 'due-soon' when deadline is within 3 days (D-02)");
  it.todo("returns 'normal' when deadline is 4+ days away");
});
