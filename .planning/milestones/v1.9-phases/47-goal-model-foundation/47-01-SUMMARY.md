---
phase: 47-goal-model-foundation
plan: 01
subsystem: database, api, ui-types
tags: [sqlite, rusqlite, tauri-commands, typescript, vitest, tdd]

requires:
  - phase: 47-00
    provides: "Wave 0 test stubs for progress and date-utils"
provides:
  - "goal_deadline column on projects table (migration 015)"
  - "Skipped TaskStatus variant (Rust + TypeScript)"
  - "update_project_goal_deadline Tauri command"
  - "list_overdue_stale_tasks Tauri command"
  - "findActivePhase and computeActivePhaseProgress utilities"
  - "isDeadlineDueSoon and getDeadlineUrgency with 3-day threshold"
  - "TypeScript API bindings for new commands"
affects: [47-02, 47-03]

tech-stack:
  added: []
  patterns:
    - "Separate deadline threshold (3-day) from task due-soon threshold (2-day)"
    - "Skipped tasks excluded from progress computation denominator"

key-files:
  created:
    - src-tauri/src/db/sql/015_goal_deadline_skipped.sql
    - src/lib/progress.ts
  modified:
    - src-tauri/src/db/migrations.rs
    - src-tauri/src/models/project.rs
    - src-tauri/src/models/task.rs
    - src-tauri/src/commands/project_commands.rs
    - src-tauri/src/commands/task_commands.rs
    - src-tauri/src/lib.rs
    - src/lib/types.ts
    - src/lib/tauri.ts
    - src/lib/date-utils.ts
    - src/components/sidebar/TaskRow.tsx

key-decisions:
  - "Kept DUE_SOON_THRESHOLD at 2 for existing task behavior; added separate DEADLINE_DUE_SOON_DAYS at 3 for goal deadlines"

patterns-established:
  - "Deadline urgency uses separate threshold from task due-soon to avoid changing existing behavior"
  - "Progress computation pattern: filter by phase, exclude skipped from denominator"

requirements-completed: [GOAL-01, GOAL-02, GOAL-03]

duration: 9min
completed: 2026-04-11
---

# Phase 47 Plan 01: Goal Model Foundation Summary

**SQLite migration for goal_deadline, Skipped task status, cross-project overdue query, active phase detection with skipped-aware progress, and 3-day deadline urgency functions**

## Performance

- **Duration:** 9 min
- **Started:** 2026-04-11T11:34:18Z
- **Completed:** 2026-04-11T11:44:05Z
- **Tasks:** 2
- **Files modified:** 13

## Accomplishments
- Database migration 015 adds goal_deadline column to projects table
- Skipped TaskStatus variant in both Rust and TypeScript with full serialization support
- Two new Tauri commands: update_project_goal_deadline and list_overdue_stale_tasks
- progress.ts utility with findActivePhase (first incomplete by sortOrder) and computeActivePhaseProgress (excludes skipped from denominator)
- Deadline urgency functions with separate 3-day threshold for goal deadlines vs existing 2-day for tasks
- 18 unit tests passing (11 progress + 7 date-utils)

## Task Commits

Each task was committed atomically:

1. **Task 1: Database migration + Rust model changes + Tauri commands** - `ae370bf` (feat)
2. **Task 2 RED: Failing tests for progress and deadline urgency** - `276f001` (test)
3. **Task 2 GREEN: TypeScript types, API bindings, progress utility, deadline urgency** - `4bc5812` (feat)

## Files Created/Modified
- `src-tauri/src/db/sql/015_goal_deadline_skipped.sql` - Migration adding goal_deadline column
- `src-tauri/src/db/migrations.rs` - Register migration 015
- `src-tauri/src/models/project.rs` - goal_deadline field, update_project_goal_deadline method, updated SELECT queries
- `src-tauri/src/models/task.rs` - Skipped variant, list_overdue_stale_tasks cross-project query
- `src-tauri/src/commands/project_commands.rs` - update_project_goal_deadline command
- `src-tauri/src/commands/task_commands.rs` - list_overdue_stale_tasks command
- `src-tauri/src/lib.rs` - Register both new commands in invoke_handler
- `src/lib/types.ts` - TaskStatus includes "skipped", Project includes goalDeadline
- `src/lib/tauri.ts` - API bindings for new commands
- `src/lib/date-utils.ts` - isDeadlineDueSoon, getDeadlineUrgency with DEADLINE_DUE_SOON_DAYS=3
- `src/lib/progress.ts` - findActivePhase, computeActivePhaseProgress
- `src/components/sidebar/TaskRow.tsx` - Skipped status icon and label
- `src/lib/__tests__/progress.test.ts` - 11 tests for progress utilities
- `src/lib/__tests__/date-utils.test.ts` - 7 tests for deadline urgency functions

## Decisions Made
- Kept existing DUE_SOON_THRESHOLD at 2 for task due dates; added separate DEADLINE_DUE_SOON_DAYS at 3 for goal deadlines per plan pitfall #1

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added skipped status to TaskRow status maps**
- **Found during:** Task 2 (TypeScript implementation)
- **Issue:** Adding "skipped" to TaskStatus union caused type errors in TaskRow.tsx where Record<TaskStatus, ...> maps were missing the new variant
- **Fix:** Added skipped entry with SkipForward icon and "Skipped" label
- **Files modified:** src/components/sidebar/TaskRow.tsx
- **Verification:** tsc --noEmit shows no new errors from our changes
- **Committed in:** 4bc5812 (Task 2 GREEN commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Necessary consequence of adding new TaskStatus variant. No scope creep.

## Issues Encountered
- Worktree missing dist/ and mcp-server/dist/ directories needed for Tauri build -- created placeholder files to unblock cargo check. Used cargo check instead of cargo build for verification.

## Known Stubs
None -- all data layer functions are fully implemented with real logic.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All data layer types and commands ready for Plan 02 (GoalSummaryDashboard UI) and Plan 03 (CatchUpBanner UI)
- progress.ts and date-utils.ts exports are stable API for UI consumption

---
*Phase: 47-goal-model-foundation*
*Completed: 2026-04-11*
