---
phase: 47-goal-model-foundation
plan: 02
subsystem: ui
tags: [react, date-picker, progress-bar, deadline, urgency-colors, goals-tree]

requires:
  - phase: 47-goal-model-foundation/01
    provides: "goalDeadline field, date-utils urgency functions, progress computation, Tauri API binding"
provides:
  - "DeadlineChip component with popover date picker and urgency coloring"
  - "GoalHeroCard with deadline editing and progress bar"
  - "GoalsTree with percentage display, deadline urgency, sorting, active phase badge"
affects: [49-goal-oriented-briefing, hub-panel, center-panel]

tech-stack:
  added: []
  patterns:
    - "Debounced auto-save for deadline changes (matching goal text pattern)"
    - "Precomputed urgency for sort comparator (pitfall #4 avoidance)"
    - "Percentage text replacing ProgressDot at project level"

key-files:
  created:
    - src/components/shared/DeadlineChip.tsx
  modified:
    - src/components/center/GoalHeroCard.tsx
    - src/components/center/ProjectDetail.tsx
    - src/components/hub/GoalsTreeNode.tsx
    - src/components/hub/GoalsTreePanel.tsx
    - src/components/shared/__tests__/DeadlineChip.test.tsx
    - src/components/center/__tests__/GoalHeroCard.test.tsx

key-decisions:
  - "Used Base UI Popover (not Radix asChild) for DeadlineChip date picker"
  - "Deadline debounce uses separate timer ref from goal text debounce"
  - "ProgressBar uses mt-2 spacing below goal row"

patterns-established:
  - "DeadlineChip: reusable clickable date chip with urgency coloring pattern"
  - "Urgency sort: precomputed urgencyOrder map for stable comparisons"

requirements-completed: [GOAL-01, GOAL-02]

duration: 6min
completed: 2026-04-11
---

# Phase 47 Plan 02: Deadline & Progress UI Summary

**DeadlineChip with popover date picker, GoalHeroCard progress bar, GoalsTree percentage/deadline/sorting/active badge**

## Performance

- **Duration:** 6 min
- **Started:** 2026-04-11T11:47:29Z
- **Completed:** 2026-04-11T11:53:30Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- DeadlineChip component with popover calendar, three-tier urgency colors (muted/amber/red), clear deadline button
- GoalHeroCard enhanced with deadline chip (D-01, D-02, D-03) and progress bar from active phase (D-05)
- GoalsTreeNode shows percentage text and deadline date with urgency colors, active badge on driving phase
- GoalsTreePanel sorts projects by deadline urgency (overdue first, no-deadline last)

## Task Commits

Each task was committed atomically:

1. **Task 1: DeadlineChip + GoalHeroCard (TDD RED)** - `3248a46` (test)
2. **Task 1: DeadlineChip + GoalHeroCard (TDD GREEN)** - `51ba89b` (feat)
3. **Task 2: GoalsTree enhancements** - `269926e` (feat)

_Note: Task 1 used TDD with separate RED and GREEN commits_

## Files Created/Modified
- `src/components/shared/DeadlineChip.tsx` - Clickable date chip with popover calendar and urgency coloring
- `src/components/center/GoalHeroCard.tsx` - Enhanced with DeadlineChip and ProgressBar, debounced deadline save
- `src/components/center/ProjectDetail.tsx` - Passes goalDeadline, phases, tasks to GoalHeroCard
- `src/components/hub/GoalsTreeNode.tsx` - Percentage text, deadline date, active badge, skipped status handling
- `src/components/hub/GoalsTreePanel.tsx` - Sort projects by deadline urgency
- `src/components/shared/__tests__/DeadlineChip.test.tsx` - 9 tests for DeadlineChip
- `src/components/center/__tests__/GoalHeroCard.test.tsx` - 14 tests for GoalHeroCard

## Decisions Made
- Used Base UI Popover API directly (no asChild) since project uses @base-ui/react, not Radix
- Separate deadline timer ref from goal text timer ref to avoid interference
- Used mt-2 for ProgressBar spacing (per spacing convention)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed PopoverTrigger asChild incompatibility**
- **Found during:** Task 1 (GREEN phase)
- **Issue:** Plan specified Radix-style `asChild` prop on PopoverTrigger, but project uses Base UI which doesn't support asChild
- **Fix:** Applied styles directly to PopoverTrigger element instead of using asChild wrapper
- **Files modified:** src/components/shared/DeadlineChip.tsx
- **Verification:** tsc --noEmit passes, tests pass
- **Committed in:** 51ba89b (Task 1 GREEN commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Necessary API adaptation for Base UI. No scope creep.

## Issues Encountered
None beyond the asChild deviation noted above.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- GOAL-01 (deadline setting) and GOAL-02 (progress visibility) UI features complete
- Ready for Plan 03 (GoalSummaryDashboard and remaining features)
- All 23 tests pass (DeadlineChip + GoalHeroCard)

---
## Self-Check: PASSED

All 8 files verified present. All 3 commits verified in git log.

---
*Phase: 47-goal-model-foundation*
*Completed: 2026-04-11*
