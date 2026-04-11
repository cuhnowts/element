import { describe, it } from "vitest";

describe("DeadlineChip", () => {
  // GOAL-01: Deadline setting
  it.todo("renders 'Set deadline' text when deadline is null (D-03)");
  it.todo("renders formatted date when deadline is set");
  it.todo("applies muted color for normal urgency deadline");
  it.todo("applies amber color for due-soon deadline (D-02)");
  it.todo("applies red/destructive color for overdue deadline (D-02)");
  it.todo("opens calendar popover on click (D-01)");
  it.todo("calls onDeadlineChange with formatted date when date selected");
  it.todo("shows 'Clear deadline' button when deadline exists");
  it.todo("calls onDeadlineChange with null when clear clicked");
});
