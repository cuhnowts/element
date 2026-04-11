---
phase: 48-simplified-project-view
plan: 01
subsystem: ui
tags: [react, vitest, tdd, progress-bar, deadline, pure-functions]

# Dependency graph
requires:
  - phase: 47-goal-model-foundation
    provides: DeadlineChip, computeActivePhaseProgress, goal_deadline DB column
provides:
  - findActivePhase pure function for detecting active project phase
  - sortTasksForFlatList pure function for priority+date sorting
  - deadlineDisplay pure function with urgency tier classification
  - StatusIcon shared component extracted from TaskRow
  - GoalHeroCard with inline progress bar, fraction label, and deadline urgency text
affects: [48-02-PLAN, simplified-project-view]

# Tech tracking
tech-stack:
  added: []
  patterns: [pure-function extraction for testability, urgency-tier coloring pattern]

key-files:
  created:
    - src/components/center/projectDetailUtils.ts
    - src/components/center/StatusIcon.tsx
    - src/components/center/__tests__/projectDetailUtils.test.ts
  modified:
    - src/components/center/GoalHeroCard.tsx
    - src/components/center/TaskRow.tsx
    - src/components/center/ProjectDetail.tsx
    - src/components/center/__tests__/GoalHeroCard.test.tsx

key-decisions:
  - "Parsed date-only strings (YYYY-MM-DD) as local dates in deadlineDisplay to avoid UTC timezone shift"
  - "Removed phases/tasks props from GoalHeroCard in favor of explicit progress prop for cleaner interface"
  - "Kept DeadlineChip for interactive date picking alongside new deadlineDisplay text for urgency coloring"

patterns-established:
  - "UrgencyTier type with 3-class color mapping: normal=text-muted-foreground, due-soon=text-amber-500, overdue=text-destructive-foreground"
  - "Pure function extraction into *Utils.ts files for TDD testability"

requirements-completed: [VIEW-01]

# Metrics
duration: 11min
completed: 2026-04-11
---

# Phase 48 Plan 01: Project Detail Utils and GoalHeroCard Enhancement Summary

**Pure utility functions (findActivePhase, sortTasksForFlatList, deadlineDisplay) with TDD tests, StatusIcon extraction, and GoalHeroCard enhanced with inline progress bar, N/M fraction label, and 3-tier urgency deadline text**

## Performance

- **Duration:** 11 min
- **Started:** 2026-04-11T19:50:50Z
- **Completed:** 2026-04-11T20:01:48Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- Created 3 pure functions (findActivePhase, sortTasksForFlatList, deadlineDisplay) with 15 unit tests covering all edge cases
- Extracted StatusIcon from TaskRow into shared component, updated TaskRow to import from shared location
- Enhanced GoalHeroCard with role="progressbar" progress bar (aria-label="Goal progress"), fraction label ("N/M tasks"), and deadline text with urgency coloring (normal/due-soon/overdue)

## Task Commits

Each task was committed atomically:

1. **Task 1: Extract pure functions + StatusIcon with tests** - `aee51c9` (feat)
2. **Task 2: Enhance GoalHeroCard with progress bar + deadline display** - `f8f5c0a` (feat)

## Files Created/Modified
- `src/components/center/projectDetailUtils.ts` - Pure functions: findActivePhase, sortTasksForFlatList, deadlineDisplay, UrgencyTier type
- `src/components/center/StatusIcon.tsx` - Shared StatusIcon component extracted from TaskRow
- `src/components/center/__tests__/projectDetailUtils.test.ts` - 15 tests for all pure functions
- `src/components/center/GoalHeroCard.tsx` - Added progress bar, fraction label, deadline urgency text, removed unused phases/tasks props
- `src/components/center/TaskRow.tsx` - Imports StatusIcon from shared location instead of defining locally
- `src/components/center/ProjectDetail.tsx` - Passes progress prop to GoalHeroCard, removed phases/tasks pass-through
- `src/components/center/__tests__/GoalHeroCard.test.tsx` - 18 tests including 6 new for progress bar and deadline display

## Decisions Made
- Parsed date-only strings (YYYY-MM-DD) as local dates using split+constructor pattern to avoid UTC midnight shift that causes off-by-one day errors in negative UTC timezones
- Removed phases/tasks props from GoalHeroCard since computeActivePhaseProgress was replaced by explicit progress prop from parent
- Kept DeadlineChip for interactive date picking; added deadlineDisplay for text-based urgency display below progress bar

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed date-only string UTC parsing in deadlineDisplay**
- **Found during:** Task 1 (TDD GREEN phase)
- **Issue:** `new Date("2026-04-16")` parses as UTC midnight, causing off-by-one in negative UTC offsets
- **Fix:** Split YYYY-MM-DD and construct with `new Date(year, month-1, day)` for local date parsing
- **Files modified:** src/components/center/projectDetailUtils.ts
- **Verification:** All 7 deadlineDisplay tests pass
- **Committed in:** aee51c9

**2. [Rule 2 - Missing Critical] Adapted GoalHeroCard to existing Phase 47 codebase**
- **Found during:** Task 2
- **Issue:** Plan assumed simpler GoalHeroCard from pre-Phase-47; actual component already had DeadlineChip, ProgressBar, computeActivePhaseProgress
- **Fix:** Replaced ProgressBar with inline progressbar div (correct aria-label), added fraction label and deadline text while keeping existing DeadlineChip
- **Files modified:** src/components/center/GoalHeroCard.tsx, src/components/center/ProjectDetail.tsx
- **Verification:** All 18 GoalHeroCard tests pass including 6 new tests
- **Committed in:** f8f5c0a

**3. [Rule 3 - Blocking] Removed unused phases/tasks props causing biome lint errors**
- **Found during:** Task 2
- **Issue:** After removing computeActivePhaseProgress, phases and tasks params were unused causing noUnusedFunctionParameters lint error
- **Fix:** Removed from interface, destructuring, and caller
- **Files modified:** src/components/center/GoalHeroCard.tsx, src/components/center/ProjectDetail.tsx
- **Verification:** biome check passes, all tests pass
- **Committed in:** f8f5c0a

---

**Total deviations:** 3 auto-fixed (1 bug, 1 missing critical, 1 blocking)
**Impact on plan:** All auto-fixes necessary for correctness and compatibility with current codebase. No scope creep.

## Issues Encountered
- Git soft reset from worktree branch rebase left all base-commit files as staged changes; resolved by checking out from correct base commit and resetting staging area before committing

## User Setup Required
None - no external service configuration required.

## Known Stubs
None - all functions are fully implemented and wired.

## Next Phase Readiness
- projectDetailUtils.ts exports ready for Plan 02 to compose into restructured UI
- StatusIcon available as shared component for Plan 02 flat task list
- GoalHeroCard progress bar and deadline display ready for integration
- All 33 tests passing across both test files

---
*Phase: 48-simplified-project-view*
*Completed: 2026-04-11*
