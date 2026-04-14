---
phase: 49-goal-oriented-briefing
plan: 01
subsystem: api
tags: [rust, briefing, scoring, zustand, typescript, calendar, scheduling]

requires:
  - phase: 47-goal-model-foundation
    provides: goal and goal_deadline columns on projects table, progress computation
provides:
  - Goal-enriched ScoredProject with goalName, goalDeadline, goalProgressPercent
  - Carryover computation from yesterday's incomplete scheduled blocks
  - Time context computation from configurable work hours and calendar events
  - Deadline conflict detection for goals within 3 days
  - Structured data injection into briefing-data event payload
  - Extended BriefingJSON TypeScript types for goals, carryover, conflicts, timeContext
  - Selector-stable Zustand empty constants for new array fields
affects: [49-02, 49-03, briefing-ui, briefing-panel]

tech-stack:
  added: []
  patterns: [structured-data-injection, pub-crate-helper-reuse, configurable-workday-hours]

key-files:
  created: []
  modified:
    - src-tauri/src/models/scoring.rs
    - src-tauri/src/commands/manifest_commands.rs
    - src-tauri/src/heartbeat/mod.rs
    - src/types/briefing.ts
    - src/stores/useBriefingStore.ts

key-decisions:
  - "Structured data (carryover, goals, conflicts, timeContext) injected post-LLM into parsed JSON, not LLM-generated"
  - "Busy score denominator uses configurable workday hours from app_settings, not hardcoded 480"
  - "Heartbeat helpers made pub(crate) for cross-module reuse rather than duplicating logic"

patterns-established:
  - "Structured injection pattern: compute data in Rust, inject into LLM JSON response post-parse"
  - "Module-level empty constants for new Zustand array fields (EMPTY_GOALS, EMPTY_CARRYOVER, EMPTY_CONFLICTS)"

requirements-completed: [BRIEF-01, BRIEF-02, BRIEF-03, BRIEF-04]

duration: 6min
completed: 2026-04-11
---

# Phase 49 Plan 01: Goal-Oriented Briefing Data Layer Summary

**Goal-enriched scoring with configurable workday hours, carryover from yesterday's schedule, time context from calendar, deadline conflict detection, and structured data injection into briefing-data event**

## Performance

- **Duration:** 6 min
- **Started:** 2026-04-11T21:26:37Z
- **Completed:** 2026-04-11T21:32:45Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- Extended Rust ScoredProject with goal_name, goal_deadline, goal_progress_percent fields and replaced hardcoded 480-minute busy_score with configurable workday hours
- Added four new computation functions: compute_carryover, compute_time_context, build_briefing_goals, compute_conflicts -- all injected as structured data into the briefing-data event
- Extended TypeScript BriefingJSON with BriefingGoal, CarryoverItem, DeadlineConflict, TimeContext interfaces and added selector-stable empty constants to Zustand store

## Task Commits

Each task was committed atomically:

1. **Task 1: Rust backend -- goal-enriched scoring, carryover, time context, conflicts, structured injection** - `c4ab1c5` (feat)
2. **Task 2: TypeScript types + Zustand store extension for new briefing data** - `06064a7` (feat)

## Files Created/Modified
- `src-tauri/src/models/scoring.rs` - Added goal fields to ScoredProject, goal data query, progress computation, configurable workday minutes
- `src-tauri/src/commands/manifest_commands.rs` - Added CarryoverItem, BriefingGoal, DeadlineConflict, TimeContext structs; compute functions; structured data injection; LLM prompt update
- `src-tauri/src/heartbeat/mod.rs` - Changed read_work_hours_config and get_calendar_events_for_range to pub(crate)
- `src/types/briefing.ts` - Added BriefingGoal, CarryoverItem, DeadlineConflict, TimeContext interfaces; extended BriefingProject and BriefingJSON
- `src/stores/useBriefingStore.ts` - Added EMPTY_GOALS, EMPTY_CARRYOVER, EMPTY_CONFLICTS constants; updated imports

## Decisions Made
- Structured data (carryover, goals, conflicts, timeContext) is injected into parsed LLM JSON response rather than asking the LLM to generate it -- ensures data accuracy
- Busy score denominator reads configurable workday hours from app_settings instead of hardcoded 480 minutes
- Heartbeat helpers made pub(crate) for reuse rather than duplicating work hours and calendar event logic

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- Worktree missing mcp-server/dist/index.js and dist/index.html for Tauri build -- created placeholder files to enable cargo check
- 5 pre-existing test failures in plugins module (unrelated to changes) -- all scoring, manifest, and heartbeat tests pass

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Complete data pipeline ready for Plans 02 and 03 to render goal summary dashboard, carryover section, conflict warnings, and enriched project cards
- All structured data fields available in BriefingJSON for frontend consumption
- Selector-stable constants ready for component use

---
*Phase: 49-goal-oriented-briefing*
*Completed: 2026-04-11*
