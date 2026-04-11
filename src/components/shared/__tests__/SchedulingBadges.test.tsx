import { describe, it } from "vitest";

// SCHED-02: TierBadge
describe("TierBadge", () => {
  it.todo("renders 'Quick' label for tier='quick'");
  it.todo("renders 'Medium' label for tier='medium'");
  it.todo("renders 'GSD' label for tier='full'");
  it.todo("renders nothing for unknown tier");
  it.todo("uses secondary variant for quick, outline for medium and full");
});

// SCHED-03: CapacityStatRow
describe("CapacityStatRow", () => {
  it.todo("renders days left, hours available, hours needed");
  it.todo("applies text-green-500 for onTrack status");
  it.todo("applies text-amber-500 for tight status");
  it.todo("applies text-red-500 for overCapacity status");
  it.todo("shows unestimated task count annotation when count > 0");
  it.todo("omits unestimated annotation when count is 0");
  it.todo("has role=status and aria-label for accessibility");
});
