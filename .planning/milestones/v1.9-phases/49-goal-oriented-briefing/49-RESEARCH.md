# Phase 49: Goal-Oriented Briefing - Research

**Researched:** 2026-04-11
**Domain:** Briefing pipeline (Rust backend scoring + LLM prompt + React frontend rendering)
**Confidence:** HIGH

## Summary

Phase 49 restructures the daily briefing to organize around goals and deadlines rather than generic project status. The change spans three tightly coupled systems: (1) the Rust scoring engine that computes data, (2) the LLM system prompt that generates structured JSON, and (3) the React components that render the briefing. The existing architecture is well-suited for this evolution -- the scoring engine already computes busy_score, meeting counts, and per-project tags, and the frontend already renders structured BriefingJSON cards.

The primary challenge is that new data needs to flow through all three layers in lockstep: goal data and carryover queries in Rust, schema evolution for the LLM prompt and BriefingJSON type, and new React components for the four new sections (CarryoverSection, GoalSummaryDashboard, DeadlineRiskBanner, enriched project cards). The existing hardcoded 480-minute (8-hour) workday denominator in `scoring.rs` must become configurable. The UI spec is detailed and complete, reducing ambiguity.

**Primary recommendation:** Build bottom-up in three plans: (1) Rust data layer changes (scoring engine + carryover query + configurable workday + new Tauri commands), (2) LLM prompt evolution + BriefingJSON schema extension + frontend type updates, (3) React component implementation following the UI spec.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Hybrid layout -- goal summary dashboard section at the top, followed by enriched project cards below. Not a full replacement of project cards, but an addition of goal context.
- **D-02:** Goal summary section shows each goal with name, progress percentage, and days remaining. Also shows inline time context: meeting count and available hours ("3 meetings today - ~4.5 hrs available").
- **D-03:** Project cards are enriched with goal name and progress bar, linking each project to its active goal.
- **D-04:** Projects without active goals get a compact "Other projects" treatment at the bottom.
- **D-05:** Yesterday's unfinished scheduled tasks appear as a prominent "Carried Over" section at the very top of the briefing, before the goal summary. This is a new structured section, not LLM-generated prose.
- **D-06:** Carryover looks back exactly one day (yesterday only). Older unfinished work is handled by the catch-up flow in Phase 47 (GOAL-03).
- **D-07:** A "Deadline Risk" alert banner appears between the goal summary and project cards, only when conflicts exist. Hidden on days without conflicts.
- **D-08:** Conflict threshold: available time today < estimated remaining work for goals with deadlines within 3 days. Uses estimated_minutes on tasks and the available hours calculation.
- **D-09:** Available time = configurable workday hours minus calendar event durations. Not hardcoded to 8 hours -- user can set their workday length in settings.
- **D-10:** A new settings field for workday hours is needed (default: 8 hours). Simple numeric input.

### Claude's Discretion
- The LLM summary text can weave in additional time/goal context naturally alongside the structured sections
- Order of project cards within the briefing (priority scoring logic)
- Exact wording of conflict warning messages
- Whether to show "wins" section when there are no recent completions

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| BRIEF-01 | Daily briefing reflects awareness of available time and meeting load when making recommendations | Scoring engine already computes busy_score, total_meetings. Needs configurable workday hours (D-09/D-10) to compute available hours. TimeContext struct feeds both the LLM prompt and the GoalSummaryDashboard header. |
| BRIEF-02 | Daily briefing is organized around goals and deadlines, not generic project status | Phase 47 provides goal_deadline on projects and progress computation. Scoring engine needs to join goal data. BriefingJSON schema extends with goals[] and goalName/goalProgressPercent on projects. |
| BRIEF-03 | Yesterday's unfinished scheduled tasks are carried forward prominently in the briefing | New SQL query against scheduled_blocks + tasks table for yesterday's incomplete work blocks. Returns structured CarryoverItem[] -- NOT LLM-generated. Rendered as top section. |
| BRIEF-04 | User gets a warning when meeting load conflicts with goal deadlines | Existing heartbeat risk.rs has `calculate_daily_capacity` and `assess_deadline_risks` that do this computation. Adapt for today-only, goal-level aggregation with 3-day deadline threshold (D-08). DeadlineRiskBanner renders conflicts. |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

No CLAUDE.md found at project root. Standard project patterns observed from codebase inspection:
- Zustand selectors must never return new object/array refs -- use module-level constants
- Tests written alongside features using Vitest + RTL
- shadcn/ui components with Tailwind CSS
- Tauri commands registered in lib.rs invoke_handler
- SQL migrations numbered sequentially in src-tauri/src/db/sql/

## Architecture Patterns

### Three-Layer Briefing Pipeline

The briefing flows through three coupled layers that must evolve together:

```
Layer 1: Rust scoring engine (compute_scores in scoring.rs)
    -> Produces ScoringResult with projects[], busy_score, totals
    -> Serialized as JSON user_message for LLM

Layer 2: LLM prompt + response (manifest_commands.rs)
    -> System prompt defines output JSON schema
    -> LLM generates BriefingJSON response
    -> Parsed and emitted as "briefing-data" event

Layer 3: React rendering (HubCenterPanel.tsx)
    -> useBriefingStream listens for "briefing-data"
    -> useBriefingStore.setBriefingData stores parsed JSON
    -> HubCenterPanel renders BriefingSummaryCard + BriefingProjectCards
```

### Key Architectural Decision: Structured Data vs LLM Generation

The CONTEXT.md decisions make a critical split:
- **Structured (computed in Rust, rendered directly):** CarryoverSection, GoalSummaryDashboard, DeadlineRiskBanner, TimeContext
- **LLM-generated:** summary prose text, per-project blockers/deadlines/wins descriptions

This means the carryover, goals, conflicts, and time context data must be computed in Rust and emitted alongside (or separately from) the LLM response. Two approaches:

**Approach A: Extend the briefing-data event payload.** Add goals, carryover, conflicts, timeContext fields to the emitted JSON. The LLM still generates summary + projects, but Rust appends the structured data to the parsed response before emitting. This is simpler and keeps the single-event architecture.

**Approach B: Separate Tauri commands.** New commands for carryover, goals, conflicts called from the frontend independently. More decoupled but adds complexity to the refresh flow.

**Recommendation:** Approach A. The existing `generate_briefing` command already post-processes the LLM response (see `merge_project_ids`). Adding structured data fields follows the same pattern. The frontend already expects a single `briefing-data` event.

### Current Data Flow (to modify)

```
HubCenterPanel mount
  -> invoke("generate_context_summary")   // Template-based greeting
  -> invoke("build_context_manifest")      // Build manifest
  -> invoke("generate_briefing")           // Triggers LLM call
       -> compute_scores(&db)              // Scoring engine
       -> HeartbeatState.latest_assessment // Risk data
       -> provider.complete(request)       // LLM call
       -> merge_project_ids()             // Post-process
       -> emit("briefing-data", json)     // Single event
  -> useBriefingStream catches event
  -> useBriefingStore.setBriefingData(parsed)
  -> HubCenterPanel re-renders
```

### Modified Data Flow (Phase 49)

```
HubCenterPanel mount
  -> invoke("generate_context_summary")   // Template-based greeting
  -> invoke("build_context_manifest")      // Build manifest
  -> invoke("generate_briefing")           // Triggers LLM call
       -> compute_scores_with_goals(&db)   // MODIFIED: joins goal data
       -> compute_carryover(&db)           // NEW: yesterday's incomplete blocks
       -> compute_time_context(&db)        // NEW: meetings, available hours
       -> compute_conflicts(&db)           // NEW: deadline risk for today
       -> provider.complete(request)       // LLM call (with goal-enriched prompt)
       -> merge_project_ids()             // Post-process
       -> inject_structured_data()        // NEW: merge carryover/goals/conflicts/time
       -> emit("briefing-data", json)     // Same event, richer payload
  -> useBriefingStream catches event
  -> useBriefingStore.setBriefingData(parsed)  // Extended BriefingJSON type
  -> HubCenterPanel re-renders with new sections
```

### Recommended Project Structure

New files:
```
src/
  components/hub/
    CarryoverSection.tsx           # NEW: D-05, D-06
    GoalSummaryDashboard.tsx       # NEW: D-01, D-02
    GoalSummaryRow.tsx             # NEW: child of dashboard
    DeadlineRiskBanner.tsx         # NEW: D-07, D-08
  types/
    briefing.ts                    # MODIFIED: extended BriefingJSON

src-tauri/src/
  models/
    scoring.rs                     # MODIFIED: goal-enriched scoring
  commands/
    manifest_commands.rs           # MODIFIED: structured data injection + prompt
```

### Anti-Patterns to Avoid
- **Computing structured data in the LLM prompt:** Carryover, time context, and conflicts must be computed deterministically in Rust, not generated by the LLM. The LLM hallucinates numbers.
- **Breaking backward compatibility on BriefingJSON:** All new fields must be optional. The frontend must render gracefully when fields are absent (e.g., before Phase 47 goal data exists).
- **New Zustand object refs on every render:** All new structured data (goals[], carryover[], conflicts[], timeContext) must follow the module-level empty constant pattern in useBriefingStore.

## Standard Stack

### Core (already in project)

| Library | Purpose | Why Standard |
|---------|---------|--------------|
| Tauri 2.x | Desktop app framework, Rust backend | Already the project framework |
| Zustand | State management for briefing data | Existing store pattern |
| shadcn/ui (base-nova) | UI components (Card, Progress, Badge) | Existing design system |
| Lucide React | Icons (RotateCcw, AlertTriangle) | Existing icon library |
| chrono (Rust) | Date/time computation | Already used in scoring.rs |
| rusqlite | Database queries | Already used throughout |
| serde_json | JSON serialization | Already used for briefing pipeline |

### No new dependencies needed

This phase uses only existing project libraries. No new npm or cargo packages required.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Available time calculation | Custom capacity calculator | Existing `heartbeat/risk.rs::calculate_daily_capacity` | Already computes open blocks minus calendar events. Adapt for today-only. |
| Progress bars | Custom progress component | Existing `src/components/ui/progress.tsx` (base-ui Progress) | Already styled with h-1, rounded, muted track. |
| Deadline urgency colors | Custom color logic | Existing three-tier pattern from SchedulingBadges + Phase 47's `getDeadlineUrgency()` | Consistent urgency visual language. |
| Work hours config | New settings infrastructure | Existing `WorkHoursConfig` in scheduling types + `ScheduleSettings.tsx` pattern | Already has start/end time, work days. Use existing pattern for "workday hours" addition. |
| Date computations | Manual date math | Phase 47's `date-utils.ts` functions (isDeadlineDueSoon, getDeadlineUrgency) | Already handles 3-day threshold. |

**Key insight:** The heartbeat system already does most of the conflict detection work (capacity calculation, risk assessment). Phase 49 needs a simplified, today-focused version of the same computation, not a rebuild.

## Common Pitfalls

### Pitfall 1: Hardcoded 480-Minute Workday
**What goes wrong:** The scoring engine's busy_score uses `(committed_minutes as f64 / 480.0).clamp(0.0, 1.0)` -- hardcoded 8 hours. D-09 requires configurable workday hours.
**Why it happens:** The original scoring engine predated the WorkHoursConfig infrastructure.
**How to avoid:** Read WorkHoursConfig.start_time and end_time to compute workday minutes dynamically. The config already exists in the `work_hours` table.
**Warning signs:** Available hours showing as 8.0 regardless of user's configured work hours.

### Pitfall 2: BriefingContent vs HubCenterPanel Rendering Conflict
**What goes wrong:** There are TWO briefing rendering paths: `BriefingContent.tsx` (string-based, old pattern) and `HubCenterPanel.tsx` (JSON-based, current). BriefingContent still references `briefingContent` which no longer exists on the store.
**Why it happens:** BriefingContent was the original rendering component. HubCenterPanel replaced it but BriefingContent was never fully removed.
**How to avoid:** Build the new sections exclusively in HubCenterPanel.tsx's rendering flow. BriefingContent is legacy code (BriefingPanel.tsx that imports it appears unused -- HubCenterPanel is the active path).
**Warning signs:** Changes to BriefingContent having no visible effect.

### Pitfall 3: Carryover Query Complexity
**What goes wrong:** Joining scheduled_blocks to tasks for "yesterday's incomplete work" requires careful SQL. scheduled_blocks has task_id (nullable, for work blocks) and schedule_date. Need blocks where: schedule_date = yesterday, block_type = 'work', task_id IS NOT NULL, and the referenced task's status is NOT 'complete' and NOT 'skipped'.
**Why it happens:** scheduled_blocks don't carry task status -- must join to tasks table.
**How to avoid:** Write the carryover query as a simple JOIN. Also need goal name, so join through tasks -> projects -> project.goal.
**Warning signs:** Carryover showing completed tasks, or missing tasks that were scheduled but not completed.

### Pitfall 4: LLM Prompt Schema Mismatch
**What goes wrong:** The LLM system prompt defines the expected output JSON schema. If the schema in the prompt doesn't match what the frontend expects, the LLM produces wrong-shaped data.
**Why it happens:** The prompt is a format string in `build_briefing_system_prompt_json()`. Must be updated to include goalName and goalProgressPercent on projects.
**How to avoid:** Update the prompt schema to match the extended BriefingProject type exactly. Add goalName and goalProgressPercent to the project example in the prompt. Do NOT ask the LLM to generate carryover/conflicts/timeContext -- those are injected by Rust post-processing.
**Warning signs:** goalName showing as null on project cards despite goals existing.

### Pitfall 5: Workday Hours Setting Location
**What goes wrong:** D-10 says "a new settings field for workday hours." But WorkHoursConfig already captures start_time and end_time (e.g., 09:00-17:00), which implicitly defines workday hours.
**Why it happens:** The setting already exists in a different form.
**How to avoid:** Compute workday hours from the existing start_time/end_time in WorkHoursConfig. No new DB column needed. Just calculate: `(end_hour * 60 + end_min) - (start_hour * 60 + start_min)` to get workday_minutes. Expose as available_hours = workday_minutes / 60.
**Warning signs:** Adding a redundant "workday hours" field that conflicts with start/end time.

### Pitfall 6: Goal Data Dependency on Phase 47
**What goes wrong:** Phase 49 depends on Phase 47's goal model (goal_deadline, progress computation). If Phase 47 isn't complete, goal fields won't exist.
**Why it happens:** Build dependency between phases.
**How to avoid:** All goal-related fields in BriefingJSON are optional (goals?, goalName?, goalProgressPercent?). Frontend renders sections conditionally. The scoring engine should gracefully handle missing goal_deadline columns. But realistically, Phase 47 must be complete before Phase 49 executes.
**Warning signs:** SQL errors on goal_deadline column, null goal data.

## Code Examples

### Carryover Query Pattern (Rust)
```rust
// Query yesterday's unfinished scheduled work blocks
// Source: adapted from existing scheduled_blocks queries in scoring.rs
fn compute_carryover(db: &Database, yesterday: &str) -> Result<Vec<CarryoverItem>, String> {
    let conn = db.conn();
    let mut stmt = conn.prepare(
        "SELECT t.title, p.goal, t.id
         FROM scheduled_blocks sb
         JOIN tasks t ON sb.task_id = t.id
         JOIN projects p ON t.project_id = p.id
         WHERE sb.schedule_date = ?1
         AND sb.block_type = 'work'
         AND sb.task_id IS NOT NULL
         AND t.status NOT IN ('complete', 'skipped')
         GROUP BY t.id
         ORDER BY p.name, t.title"
    ).map_err(|e| e.to_string())?;
    // ...
}
```

### Available Time Computation Pattern (Rust)
```rust
// Compute available hours from WorkHoursConfig and today's calendar events
// Source: adapted from heartbeat/risk.rs::calculate_daily_capacity
fn compute_time_context(db: &Database, today: NaiveDate) -> Result<TimeContext, String> {
    let work_hours = read_work_hours_config(db)?;
    let events = get_calendar_events_for_today(db, today)?;
    let open_blocks = find_open_blocks(&work_hours, &events, work_hours.buffer_minutes, work_hours.min_block_minutes);
    let available_minutes: i32 = open_blocks.iter().map(|b| b.duration_minutes).sum();
    let meeting_count = events.len() as i32;
    let workday_minutes = parse_time_to_minutes(&work_hours.end_time) - parse_time_to_minutes(&work_hours.start_time);
    
    Ok(TimeContext {
        meeting_count,
        available_hours: available_minutes as f64 / 60.0,
        workday_hours: workday_minutes as f64 / 60.0,
    })
}
```

### Conflict Detection Pattern (Rust)
```rust
// Check goals with deadlines within 3 days where available time < estimated remaining work
// Source: adapted from heartbeat/risk.rs::assess_deadline_risks
fn compute_conflicts(
    goals: &[BriefingGoal],
    tasks_by_project: &HashMap<String, Vec<Task>>,
    available_minutes: i32,
) -> Vec<DeadlineConflict> {
    goals.iter()
        .filter(|g| g.days_remaining.map(|d| d <= 3 && d >= 0).unwrap_or(false))
        .filter_map(|g| {
            let project_tasks = tasks_by_project.get(&g.project_id)?;
            let remaining_minutes: i32 = project_tasks.iter()
                .filter(|t| t.status != "complete" && t.status != "skipped")
                .filter_map(|t| t.estimated_minutes)
                .sum();
            let hours_needed = remaining_minutes as f64 / 60.0;
            let hours_available = available_minutes as f64 / 60.0;
            if hours_needed > hours_available {
                Some(DeadlineConflict {
                    goal_name: g.goal_name.clone(),
                    hours_needed,
                    hours_available,
                })
            } else {
                None
            }
        })
        .collect()
}
```

### BriefingJSON Schema Extension (TypeScript)
```typescript
// Source: 49-UI-SPEC.md Data Contract
interface BriefingJSON {
  summary: string;                    // existing
  projects: BriefingProject[];        // existing, enriched
  goals?: BriefingGoal[];             // NEW
  carryover?: CarryoverItem[];        // NEW
  conflicts?: DeadlineConflict[];     // NEW
  timeContext?: TimeContext;           // NEW
}
```

### Zustand Store Extension Pattern
```typescript
// Source: existing useBriefingStore.ts pattern
// Module-level empty constants for selector stability
const EMPTY_GOALS: BriefingGoal[] = [];
const EMPTY_CARRYOVER: CarryoverItem[] = [];
const EMPTY_CONFLICTS: DeadlineConflict[] = [];

// In selectors, return constants when data is absent:
const goals = useBriefingStore((s) => s.briefingData?.goals ?? EMPTY_GOALS);
```

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 3.x + React Testing Library |
| Config file | vitest.config.ts (existing) |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| BRIEF-01 | GoalSummaryDashboard shows meeting count and available hours | unit | `npx vitest run src/components/hub/__tests__/GoalSummaryDashboard.test.tsx -x` | Wave 0 |
| BRIEF-01 | TimeContext computed from WorkHoursConfig and calendar events | unit (Rust) | `cd src-tauri && cargo test compute_time_context` | Wave 0 |
| BRIEF-02 | GoalSummaryDashboard renders goal rows with progress and days remaining | unit | `npx vitest run src/components/hub/__tests__/GoalSummaryDashboard.test.tsx -x` | Wave 0 |
| BRIEF-02 | BriefingProjectCard shows goalName and goalProgressPercent | unit | `npx vitest run src/components/hub/__tests__/BriefingProjectCard.test.tsx -x` | Exists (extend) |
| BRIEF-03 | CarryoverSection renders yesterday's unfinished tasks with goal names | unit | `npx vitest run src/components/hub/__tests__/CarryoverSection.test.tsx -x` | Wave 0 |
| BRIEF-03 | Carryover SQL query returns correct incomplete work blocks | unit (Rust) | `cd src-tauri && cargo test compute_carryover` | Wave 0 |
| BRIEF-04 | DeadlineRiskBanner renders when conflicts exist, hidden when none | unit | `npx vitest run src/components/hub/__tests__/DeadlineRiskBanner.test.tsx -x` | Wave 0 |
| BRIEF-04 | Conflict computation fires for goals with deadline <= 3 days | unit (Rust) | `cd src-tauri && cargo test compute_conflicts` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose` (frontend) + `cd src-tauri && cargo test` (backend)
- **Per wave merge:** Full suite
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/components/hub/__tests__/GoalSummaryDashboard.test.tsx` -- covers BRIEF-01, BRIEF-02
- [ ] `src/components/hub/__tests__/CarryoverSection.test.tsx` -- covers BRIEF-03
- [ ] `src/components/hub/__tests__/DeadlineRiskBanner.test.tsx` -- covers BRIEF-04
- [ ] Rust tests for carryover query, time context computation, conflict detection in scoring.rs or manifest_commands.rs

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| String-based briefing (BriefingContent + ReactMarkdown) | Structured JSON briefing (HubCenterPanel + BriefingProjectCard) | v1.8 | BriefingContent.tsx is legacy, HubCenterPanel.tsx is the active rendering path |
| Hardcoded 480min workday | WorkHoursConfig (start/end time) | v1.5 | Heartbeat already uses configurable hours; scoring engine still hardcoded |
| No goal model | Phase 47 adds goal_deadline + progress | v1.9 (in progress) | Goal data will be available on Project model |

## Open Questions

1. **BriefingPanel vs HubCenterPanel**
   - What we know: Both exist. HubCenterPanel imports from useBriefingStore and renders the JSON-based briefing. BriefingPanel imports BriefingContent which references a non-existent `briefingContent` property.
   - What's unclear: Whether BriefingPanel is still mounted anywhere or is dead code.
   - Recommendation: Build exclusively on HubCenterPanel. Verify BriefingPanel is not imported elsewhere. If dead code, ignore it.

2. **Goal-to-project mapping for scoring**
   - What we know: Phase 47 adds `goal_deadline` to the projects table. Each project has one goal with one optional deadline.
   - What's unclear: Whether Phase 47 adds a `computeActivePhaseProgress` result to the Rust layer or only the TypeScript layer.
   - Recommendation: The scoring engine (Rust) needs progress data. If Phase 47 only adds it in TypeScript, the Rust scoring engine must independently compute progress from the DB (active phase tasks complete/total). This is straightforward SQL.

3. **Enriched project data for LLM prompt**
   - What we know: The LLM receives ScoringResult JSON. It generates project-level descriptions.
   - What's unclear: How much goal context to inject into the LLM prompt vs compute structurally.
   - Recommendation: Add goalName, goalDeadline, goalProgressPercent to the ScoredProject struct. The LLM can then weave goal context into its summary prose. Structural sections (dashboard, carryover, conflicts) are NOT LLM-generated.

## Sources

### Primary (HIGH confidence)
- `src-tauri/src/commands/manifest_commands.rs` -- full briefing pipeline, LLM prompt, event emission
- `src-tauri/src/models/scoring.rs` -- scoring engine, busy_score computation, 480-min hardcode
- `src-tauri/src/heartbeat/risk.rs` -- calculate_daily_capacity, assess_deadline_risks
- `src-tauri/src/heartbeat/mod.rs` -- work hours config reading, calendar event querying
- `src-tauri/src/scheduling/types.rs` -- WorkHoursConfig, ScheduleBlock, CalendarEvent types
- `src/components/hub/HubCenterPanel.tsx` -- active briefing rendering path
- `src/stores/useBriefingStore.ts` -- Zustand store with selector stability pattern
- `src/types/briefing.ts` -- current BriefingJSON type
- `.planning/phases/49-goal-oriented-briefing/49-UI-SPEC.md` -- complete visual/interaction/data contract
- `.planning/phases/49-goal-oriented-briefing/49-CONTEXT.md` -- user decisions D-01 through D-10
- `.planning/phases/47-goal-model-foundation/47-CONTEXT.md` -- upstream goal model decisions
- `.planning/phases/47-goal-model-foundation/47-01-PLAN.md` -- data layer plan showing exact types

### Secondary (MEDIUM confidence)
- `src-tauri/src/db/sql/006_ai_scheduling.sql` -- scheduled_blocks table schema
- `src/components/settings/ScheduleSettings.tsx` -- work hours settings UI pattern

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already in use, no new dependencies
- Architecture: HIGH -- existing pipeline well-understood, extension points clear
- Pitfalls: HIGH -- identified from direct code reading of hardcoded values and legacy code paths

**Research date:** 2026-04-11
**Valid until:** 2026-05-11 (stable -- internal project architecture)
