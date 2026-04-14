---
phase: 47-goal-model-foundation
plan: 03
subsystem: ui
tags: [react, catch-up, dialog, banner, bulk-actions, base-ui]

# Dependency graph
requires:
  - phase: 47-goal-model-foundation (plan 01)
    provides: listOverdueStaleTasks API, skipped TaskStatus, updateTask/updateTaskStatus bindings
provides:
  - CatchUpBanner component (dismissible overdue task alert at top of hub)
  - CatchUpDialog component (modal with grouped tasks and skip/reschedule/keep actions)
  - CatchUpProjectGroup component (per-project section with bulk actions)
  - CatchUpTaskRow component (individual task row with per-task actions)
  - HubCenterPanel integration (banner rendered at top of hub)
affects: [48-simplified-project-view, 49-goal-oriented-briefing]

# Tech tracking
tech-stack:
  added: []
  patterns: [base-ui controlled dialog/popover, optimistic UI removal with fire-and-forget API calls]

key-files:
  created:
    - src/components/hub/CatchUpBanner.tsx
    - src/components/hub/CatchUpDialog.tsx
    - src/components/hub/CatchUpProjectGroup.tsx
    - src/components/hub/CatchUpTaskRow.tsx
  modified:
    - src/components/hub/HubCenterPanel.tsx
    - src/components/hub/__tests__/CatchUpBanner.test.tsx
    - src/components/hub/__tests__/CatchUpDialog.test.tsx

key-decisions:
  - "Used base-ui render prop on PopoverTrigger instead of radix asChild (project uses @base-ui/react)"
  - "Optimistic UI: task rows removed immediately, API calls fire-and-forget with error swallowing"
  - "Auto-close delay 300ms gives user visual feedback before dialog closes"

patterns-established:
  - "Catch-up pattern: self-contained banner component manages own data fetching and dialog lifecycle"
  - "Bulk action pattern: per-project and global bulk operations with taskIds array"

requirements-completed: [GOAL-03]

# Metrics
duration: 7min
completed: 2026-04-11
---

# Phase 47 Plan 03: Catch-Up Flow Summary

**Dismissible catch-up banner with modal dialog for bulk skip/reschedule/keep of overdue tasks, grouped by project**

## Performance

- **Duration:** 7 min
- **Started:** 2026-04-11T11:48:32Z
- **Completed:** 2026-04-11T11:55:12Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- CatchUpBanner detects overdue/stale tasks on mount and shows dismissible alert with task/project count
- CatchUpDialog groups tasks by project with per-task Skip/Reschedule(Today)/CalendarPicker/Keep actions
- Global and per-project bulk "Reschedule all to today" and "Skip all" actions
- Dialog auto-closes with 300ms delay when all tasks resolved
- 16 tests passing (6 banner + 10 dialog) covering all acceptance criteria

## Task Commits

Each task was committed atomically:

1. **Task 1: CatchUpTaskRow and CatchUpProjectGroup components** - `d143a38` (feat)
2. **Task 2 RED: Failing tests for CatchUpBanner and CatchUpDialog** - `32e02ae` (test)
3. **Task 2 GREEN: CatchUpBanner, CatchUpDialog, HubCenterPanel integration** - `4cfa715` (feat)

## Files Created/Modified
- `src/components/hub/CatchUpTaskRow.tsx` - Individual task row with Skip/Today/CalendarPicker/Keep actions
- `src/components/hub/CatchUpProjectGroup.tsx` - Project section with bulk Reschedule all / Skip all
- `src/components/hub/CatchUpBanner.tsx` - Dismissible banner calling listOverdueStaleTasks
- `src/components/hub/CatchUpDialog.tsx` - Modal dialog with grouped tasks and global bulk actions
- `src/components/hub/HubCenterPanel.tsx` - Added CatchUpBanner at top of hub
- `src/components/hub/__tests__/CatchUpBanner.test.tsx` - 6 tests for banner behavior
- `src/components/hub/__tests__/CatchUpDialog.test.tsx` - 10 tests for dialog behavior

## Decisions Made
- Used base-ui `render` prop on PopoverTrigger instead of radix `asChild` (project uses @base-ui/react, not radix)
- Optimistic UI removal: task rows removed from view immediately, API calls are fire-and-forget
- Auto-close dialog after 300ms when all tasks resolved (gives visual feedback)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Adapted Popover to base-ui API**
- **Found during:** Task 1 (CatchUpTaskRow)
- **Issue:** Plan code used radix-style `asChild` on PopoverTrigger; project uses @base-ui/react which uses `render` prop
- **Fix:** Changed `<PopoverTrigger asChild><Button>` to `<PopoverTrigger render={<Button />}>`
- **Files modified:** src/components/hub/CatchUpTaskRow.tsx
- **Verification:** tsc --noEmit passes
- **Committed in:** d143a38

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Necessary API adaptation for project's UI library. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Catch-up flow complete, GOAL-03 delivered
- Banner and dialog are self-contained; no props needed from parent
- Ready for Phase 48 (simplified project view) and Phase 49 (goal-oriented briefing)

---
*Phase: 47-goal-model-foundation*
*Completed: 2026-04-11*
