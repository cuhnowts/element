# Phase 51: Smart Scheduling & Execution Routing - Context

**Gathered:** 2026-04-10
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase makes the scheduling engine meeting-aware, adds automatic execution tier selection based on goal complexity, and surfaces goal-level capacity projections. The system intelligently sizes tasks to available time and picks the right execution approach without user intervention.

</domain>

<decisions>
## Implementation Decisions

### Meeting-Aware Task Sizing
- **D-01:** "Heavy meeting day" = meetings consume >50% of configured work hours. Percentage-based threshold scales naturally with different work hour configs.
- **D-02:** On heavy days, filter schedulable tasks by `estimated_minutes` — only suggest tasks that fit within available time blocks. Tasks without estimates default to 30 minutes (matches existing scheduler behavior).
- **D-03:** Tasks that don't fit available blocks are hidden with a collapsed summary: "N larger tasks deferred — not enough time today". Clean, focused view.

### Auto Tier Selection
- **D-04:** Tier is determined automatically from goal complexity + task count. Few tasks with clear scope = Quick, multi-step work = Medium, complex multi-phase = GSD. Uses goal model from Phase 47.
- **D-05:** Auto-selected tier is visible as a small badge (Quick/Medium/GSD) on the task but not manually editable. User sees what approach the AI will take.
- **D-06:** Tier selection happens at execution time (when AI is about to work on the task), not at task creation. This allows current goal state, remaining work, and available time to influence the choice.

### Capacity Projection UI
- **D-07:** Capacity projection appears on the GoalHeroCard, below the progress bar. Natural home alongside goal name, deadline, and progress.
- **D-08:** Hours needed uses 30-minute default for unestimated tasks, with a warning annotation: "18hrs needed (3 tasks unestimated)" so user knows the number is approximate.
- **D-09:** Visual treatment is a compact stat row: "5d left · 12h available · 18h needed" with color coding (green = on track, amber = tight, red = over capacity).

### Scheduler Recommendations
- **D-10:** Meeting-aware task suggestions surface through the daily briefing (Phase 49). No new UI surface — briefing says "Heavy meeting day — here are 3 quick tasks that fit your gaps."
- **D-11:** Morning snapshot only — no mid-day re-evaluation. Briefing runs once based on current calendar state. Matches existing briefing model (30-min cache).

### Claude's Discretion
- No areas deferred to Claude's discretion in this phase.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scheduling Engine
- `src-tauri/src/scheduling/types.rs` — ScheduleBlock, CalendarEvent, TaskWithPriority, WorkHoursConfig structs
- `src-tauri/src/scheduling/assignment.rs` — score_task() and assign_tasks_to_blocks() — existing task scoring and block assignment
- `src-tauri/src/scheduling/time_blocks.rs` — find_open_blocks() — open block calculation from work hours minus meetings
- `src-tauri/src/commands/scheduling_commands.rs` — generate_schedule_for_date(), get_available_slots() — Tauri commands with calendar event integration

### Heartbeat & Risk
- `src-tauri/src/heartbeat/risk.rs` — calculate_daily_capacity() and assess_deadline_risks() — existing capacity computation and risk assessment
- `src-tauri/src/heartbeat/mod.rs` — Heartbeat background loop

### Planning Tier System
- `src-tauri/src/models/project.rs` — Project.planning_tier field, set_planning_tier()
- `src-tauri/src/models/onboarding.rs` — Tier-aware context builder (Quick/Medium/GSD prompts)
- `src-tauri/src/commands/onboarding_commands.rs` — Tier determination logic, set_planning_tier command
- `src/components/center/TierSelectionDialog.tsx` — Existing tier selection UI (to be replaced by auto-selection)

### Frontend Components
- `src/components/center/TaskDetail.tsx` — Task detail view (tier badge will appear here)
- `src/stores/schedulingSlice.ts` — Scheduling Zustand store
- `src/components/shared/SchedulingBadges.tsx` — Existing scheduling badge components

### Goal Hero Card (Phase 47 dependency)
- GoalHeroCard component (from v1.6 Phase 34) — capacity projection row will be added here

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `calculate_daily_capacity()` in heartbeat/risk.rs: Already computes available minutes per day factoring in meetings — directly reusable for capacity projections
- `assess_deadline_risks()`: Already compares needed vs available capacity — can feed the on-track/tight/over-capacity color coding
- `find_open_blocks()`: Returns open time blocks after subtracting meetings — drives the task filtering logic
- `assign_tasks_to_blocks()`: Existing task-to-block assignment with split support — extend with filtering
- `WorkHoursConfig`: Configurable work hours with buffer/min block settings — percentage threshold uses this
- `estimated_minutes` field on TaskWithPriority: Already exists, defaults to 30min in assignment

### Established Patterns
- Tauri commands in `commands/` calling into domain logic in `scheduling/` and `heartbeat/` — follow this separation
- Zustand slices for frontend state (`schedulingSlice.ts`) — add capacity projection state here
- SchedulingBadges component pattern — reuse for tier badge
- Heartbeat background loop — already runs periodic evaluations, could run capacity recalculation

### Integration Points
- GoalHeroCard: Add capacity stat row below progress bar (Phase 47 must deliver goal+deadline model first)
- Daily briefing pipeline: Phase 49's briefing content will consume meeting-aware recommendations from this phase's scheduling logic
- Context builder (`onboarding.rs`): Tier auto-selection replaces manual tier picker in the execution flow

</code_context>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches based on the existing patterns.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 51-smart-scheduling-execution-routing*
*Context gathered: 2026-04-10*
