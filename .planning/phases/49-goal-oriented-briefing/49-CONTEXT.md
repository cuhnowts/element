# Phase 49: Goal-Oriented Briefing - Context

**Gathered:** 2026-04-10
**Status:** Ready for planning

<domain>
## Phase Boundary

Rewrite the daily briefing pipeline to organize around goals and deadlines, factor in available time and meeting load, surface yesterday's carryover tasks, and warn when meeting load conflicts with approaching deadlines. The briefing currently speaks per-project — this phase makes it speak per-goal with time awareness.

Requirements: BRIEF-01, BRIEF-02, BRIEF-03, BRIEF-04

</domain>

<decisions>
## Implementation Decisions

### Briefing Structure
- **D-01:** Hybrid layout — goal summary dashboard section at the top, followed by enriched project cards below. Not a full replacement of project cards, but an addition of goal context.
- **D-02:** Goal summary section shows each goal with name, progress percentage, and days remaining. Also shows inline time context: meeting count and available hours ("3 meetings today - ~4.5 hrs available").
- **D-03:** Project cards are enriched with goal name and progress bar, linking each project to its active goal.
- **D-04:** Projects without active goals get a compact "Other projects" treatment at the bottom.

### Carryover Presentation
- **D-05:** Yesterday's unfinished scheduled tasks appear as a prominent "Carried Over" section at the very top of the briefing, before the goal summary. This is a new structured section, not LLM-generated prose.
- **D-06:** Carryover looks back exactly one day (yesterday only). Older unfinished work is handled by the catch-up flow in Phase 47 (GOAL-03).

### Conflict Warnings
- **D-07:** A "Deadline Risk" alert banner appears between the goal summary and project cards, only when conflicts exist. Hidden on days without conflicts.
- **D-08:** Conflict threshold: available time today < estimated remaining work for goals with deadlines within 3 days. Uses estimated_minutes on tasks and the available hours calculation.

### Available Time Calculation
- **D-09:** Available time = configurable workday hours minus calendar event durations. Not hardcoded to 8 hours — user can set their workday length in settings.
- **D-10:** A new settings field for workday hours is needed (default: 8 hours). Simple numeric input.

### Claude's Discretion
- The LLM summary text can weave in additional time/goal context naturally alongside the structured sections
- Order of project cards within the briefing (priority scoring logic)
- Exact wording of conflict warning messages
- Whether to show "wins" section when there are no recent completions

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Briefing Pipeline (Rust backend)
- `src-tauri/src/commands/manifest_commands.rs` — generate_briefing command, LLM system prompt, JSON parsing, heartbeat risk injection
- `src-tauri/src/models/scoring.rs` — ScoringResult, ScoredProject, compute_scores, busy_score, tag computation
- `src-tauri/src/models/manifest.rs` — build_manifest_string for context manifest

### Briefing UI (React frontend)
- `src/types/briefing.ts` — BriefingJSON, BriefingProject, BriefingTag type definitions
- `src/stores/useBriefingStore.ts` — Zustand store for briefing state
- `src/hooks/useBriefingStream.ts` — Tauri event listener for briefing data
- `src/components/hub/BriefingPanel.tsx` — Main briefing container, auto-refresh logic
- `src/components/hub/BriefingContent.tsx` — Content rendering (currently ReactMarkdown-based)
- `src/components/hub/BriefingSummaryCard.tsx` — Summary card component
- `src/components/hub/BriefingProjectCard.tsx` — Project card with tags, sections
- `src/components/hub/BriefingCardSection.tsx` — Collapsible section within cards

### Scheduling & Calendar
- `src-tauri/src/commands/scheduling_commands.rs` — generate_schedule command
- `src-tauri/src/scheduling/types.rs` — ScheduleBlock type
- `src-tauri/src/heartbeat/mod.rs` — HeartbeatState, deadline risk assessment

### Requirements
- `.planning/REQUIREMENTS.md` — BRIEF-01 through BRIEF-04 acceptance criteria

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **ScoringResult/ScoredProject** (scoring.rs): Already computes busy_score (0-1), total_meetings, total_tasks_due, per-project tags (overdue, approaching-deadline, blocked, on-track, recently-completed). Goal data will need to be added here.
- **BriefingProjectCard** (React): Existing card component with tag badges, collapsible sections for blockers/deadlines/wins. Can be enriched with goal name + progress bar.
- **BriefingSummaryCard** (React): Simple summary card — can be replaced/extended for goal dashboard.
- **HeartbeatState** (heartbeat/mod.rs): Already computes deadline risk assessments. Can feed conflict warning data.
- **busy_score calculation** (scoring.rs): Uses 480 min (8hr) denominator — needs to become configurable per D-09/D-10.
- **DailyPlanSection + ScheduleBlock** (React): Already renders schedule blocks in the briefing UI.

### Established Patterns
- **Tauri event-based pipeline**: Rust computes data → emits event → React listens and renders. Briefing uses "briefing-data" event with JSON payload.
- **Non-streaming LLM call**: generate_briefing uses provider.complete() (not streaming), parses JSON response, emits once.
- **Zustand store with selector stability**: useBriefingStore follows the pattern of module-level empty constants to avoid new refs.
- **30-minute stale check**: BriefingPanel auto-regenerates if lastRefreshedAt > 30 min.

### Integration Points
- **Phase 47 dependency**: Goal model (deadlines, progress computation) must exist before this phase can query goal data. Scoring engine needs to join goals table.
- **Settings store**: A new "workday hours" setting needs to be stored and read. Existing settings pattern in the app should be followed.
- **Carryover query**: New SQL query needed — scheduled_blocks from yesterday where associated task is not complete.
- **BriefingJSON schema evolution**: Must remain backward-compatible or migrate cleanly. New fields: goals[], carryover[], conflicts[].

</code_context>

<specifics>
## Specific Ideas

- Goal summary header format: "3 meetings today - ~4.5 hrs available" inline with goal list
- Carryover section shows task name + parent goal in parentheses: "Write API docs (Ship v2.0)"
- Conflict warning explicitly states hours needed vs available: "Ship v2.0 needs ~6hrs but only 2hrs available today"
- Projects without goals get minimal treatment — don't clutter the briefing

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 49-goal-oriented-briefing*
*Context gathered: 2026-04-10*
