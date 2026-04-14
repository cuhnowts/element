# Phase 51: Smart Scheduling & Execution Routing - Research

**Researched:** 2026-04-11
**Domain:** Scheduling engine enhancement, auto tier selection, capacity projection UI
**Confidence:** HIGH

## Summary

This phase extends the existing scheduling engine with three capabilities: (1) meeting-aware task filtering that surfaces only tasks fitting available time blocks on heavy meeting days, (2) automatic execution tier selection (Quick/Medium/GSD) derived from goal complexity and task count at execution time, and (3) a capacity projection stat row on GoalHeroCard showing days remaining, hours available, and hours needed.

The codebase already has all the primitives needed. `find_open_blocks()` computes available time after meetings, `calculate_daily_capacity()` aggregates capacity across date ranges, `assign_tasks_to_blocks()` handles task-to-block assignment with splitting, and `assess_deadline_risks()` compares needed vs available capacity. The work is primarily integration and filtering logic -- no new algorithmic ground to break.

**Primary recommendation:** Build from the inside out -- backend scheduling filter and capacity calculation functions first (pure Rust, fully testable), then Tauri commands to expose them, then frontend components and briefing integration last.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** "Heavy meeting day" = meetings consume >50% of configured work hours. Percentage-based threshold scales naturally with different work hour configs.
- **D-02:** On heavy days, filter schedulable tasks by `estimated_minutes` -- only suggest tasks that fit within available time blocks. Tasks without estimates default to 30 minutes (matches existing scheduler behavior).
- **D-03:** Tasks that don't fit available blocks are hidden with a collapsed summary: "N larger tasks deferred -- not enough time today". Clean, focused view.
- **D-04:** Tier is determined automatically from goal complexity + task count. Few tasks with clear scope = Quick, multi-step work = Medium, complex multi-phase = GSD. Uses goal model from Phase 47.
- **D-05:** Auto-selected tier is visible as a small badge (Quick/Medium/GSD) on the task but not manually editable. User sees what approach the AI will take.
- **D-06:** Tier selection happens at execution time (when AI is about to work on the task), not at task creation. This allows current goal state, remaining work, and available time to influence the choice.
- **D-07:** Capacity projection appears on the GoalHeroCard, below the progress bar. Natural home alongside goal name, deadline, and progress.
- **D-08:** Hours needed uses 30-minute default for unestimated tasks, with a warning annotation: "18hrs needed (3 tasks unestimated)" so user knows the number is approximate.
- **D-09:** Visual treatment is a compact stat row: "5d left . 12h available . 18h needed" with color coding (green = on track, amber = tight, red = over capacity).
- **D-10:** Meeting-aware task suggestions surface through the daily briefing (Phase 49). No new UI surface -- briefing says "Heavy meeting day -- here are 3 quick tasks that fit your gaps."
- **D-11:** Morning snapshot only -- no mid-day re-evaluation. Briefing runs once based on current calendar state. Matches existing briefing model (30-min cache).

### Claude's Discretion
No areas deferred to Claude's discretion in this phase.

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SCHED-01 | Scheduling suggests smaller tasks on heavy meeting days based on available time blocks | `find_open_blocks()` already computes available blocks after meetings. Add filtering in `assign_tasks_to_blocks()` or a new `filter_tasks_for_blocks()` that drops tasks whose `estimated_minutes` exceeds any available block. Need `is_heavy_meeting_day()` helper using WorkHoursConfig total minutes vs meeting minutes (D-01: >50% threshold). |
| SCHED-02 | AI auto-selects execution tier (Quick/Medium/GSD) based on goal complexity without user intervention | Project model already has `planning_tier` field and `set_planning_tier()`. Tier selection logic needs new `determine_execution_tier()` function that reads goal complexity + task count from Phase 47's goal model. TierSelectionDialog becomes view-only badge. Auto-selection at execution time (D-06). |
| SCHED-03 | User sees goal-level capacity projection ("5 days left, 12hrs available, 18hrs needed") | `calculate_daily_capacity()` and `assess_deadline_risks()` already compute all needed data. Need new Tauri command `get_capacity_projection(project_id)` returning struct with days_left, hours_available, hours_needed, unestimated_count. GoalHeroCard gets stat row with color coding. |
</phase_requirements>

## Architecture Patterns

### Recommended Project Structure

Follows existing separation:

```
src-tauri/src/
  scheduling/
    assignment.rs        # MODIFY: add task filtering for heavy meeting days
    types.rs             # MODIFY: add MeetingLoadSummary, CapacityProjection structs
    time_blocks.rs       # no changes needed
    mod.rs               # re-export new items
  heartbeat/
    risk.rs              # REUSE: calculate_daily_capacity() for projection
  commands/
    scheduling_commands.rs  # ADD: new Tauri commands (capacity projection, meeting load)
    onboarding_commands.rs  # MODIFY: auto-tier selection replaces manual
    manifest_commands.rs    # MODIFY: include meeting-aware recommendations in briefing data

src/
  components/center/
    GoalHeroCard.tsx      # MODIFY: add capacity projection stat row
    TierSelectionDialog.tsx  # REMOVE manual selection, keep as reference
    TaskDetail.tsx        # ADD: tier badge display
  components/shared/
    SchedulingBadges.tsx  # ADD: TierBadge component
  stores/
    schedulingSlice.ts    # ADD: capacity projection state
```

### Pattern 1: Meeting Load Calculation

**What:** Determine if a day is "heavy meeting" and compute available blocks for task filtering
**When to use:** During schedule generation and briefing

```rust
// New struct in types.rs
pub struct MeetingLoadSummary {
    pub total_work_minutes: i32,
    pub meeting_minutes: i32,
    pub meeting_percentage: f64,
    pub is_heavy: bool,          // >50% per D-01
    pub available_blocks: Vec<OpenBlock>,
}

// New function in assignment.rs or new file
pub fn compute_meeting_load(
    work_hours: &WorkHoursConfig,
    events: &[CalendarEvent],
) -> MeetingLoadSummary {
    let total_work = /* parse work_hours start/end, compute total minutes */;
    let open_blocks = find_open_blocks(work_hours, events, work_hours.buffer_minutes, work_hours.min_block_minutes);
    let available: i32 = open_blocks.iter().map(|b| b.duration_minutes).sum();
    let meeting_minutes = total_work - available;
    let pct = meeting_minutes as f64 / total_work as f64;

    MeetingLoadSummary {
        total_work_minutes: total_work,
        meeting_minutes,
        meeting_percentage: pct,
        is_heavy: pct > 0.5,
        available_blocks: open_blocks,
    }
}
```

### Pattern 2: Task Filtering for Heavy Days

**What:** Filter schedulable tasks to only those fitting available blocks
**When to use:** When `is_heavy == true`

```rust
pub fn filter_tasks_for_available_blocks(
    tasks: &[TaskWithPriority],
    blocks: &[OpenBlock],
) -> (Vec<TaskWithPriority>, usize) {
    let max_block = blocks.iter().map(|b| b.duration_minutes).max().unwrap_or(0);
    let fitting: Vec<TaskWithPriority> = tasks
        .iter()
        .filter(|t| t.estimated_minutes.unwrap_or(30) <= max_block)
        .cloned()
        .collect();
    let deferred_count = tasks.len() - fitting.len();
    (fitting, deferred_count)
}
```

Note: The filter checks if a task fits in ANY available block, not the sum. A 90-minute task needs a single 90+ minute block.

### Pattern 3: Capacity Projection

**What:** Compute goal-level capacity stats
**When to use:** GoalHeroCard display

```rust
pub struct CapacityProjection {
    pub days_remaining: i64,
    pub hours_available: f64,
    pub hours_needed: f64,
    pub unestimated_task_count: usize,
    pub status: CapacityStatus,  // OnTrack, Tight, OverCapacity
}

pub enum CapacityStatus {
    OnTrack,       // hours_needed <= hours_available * 0.8
    Tight,         // hours_needed <= hours_available
    OverCapacity,  // hours_needed > hours_available
}
```

Reuses `calculate_daily_capacity()` from heartbeat/risk.rs for the available hours computation.

### Pattern 4: Auto Tier Selection

**What:** Determine execution tier from goal model data
**When to use:** At execution time (D-06), when AI is about to work on a task

```rust
pub fn determine_execution_tier(
    total_tasks: usize,
    completed_tasks: usize,
    has_phases: bool,
    goal_complexity: Option<&str>,  // from Phase 47 goal model
) -> &'static str {
    let remaining = total_tasks - completed_tasks;
    if has_phases && remaining > 5 {
        "full"  // GSD -- complex multi-phase work
    } else if remaining > 2 {
        "medium"  // Multi-step work
    } else {
        "quick"  // Few tasks, clear scope
    }
}
```

### Anti-Patterns to Avoid

- **Filtering at task creation time:** D-06 explicitly says tier selection happens at execution time. Do not pre-compute and store the tier -- compute it fresh.
- **Mutating the task list in place:** The meeting-aware filter produces a new list; the original task list must remain intact for non-filtered views.
- **Creating a new scheduling UI surface:** D-10 says meeting-aware suggestions go through the briefing. No new UI panels.
- **Mid-day re-evaluation:** D-11 says morning snapshot only. Do not add timers or reactive re-computation.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Available time blocks | Custom time subtraction | `find_open_blocks()` in time_blocks.rs | Already handles buffer, clamping, merging overlaps |
| Daily capacity across dates | Manual date iteration | `calculate_daily_capacity()` in heartbeat/risk.rs | Already handles weekday filtering, event maps |
| Task scoring | New priority algorithm | `score_task()` in assignment.rs | Already weights priority + due date urgency |
| Risk assessment | Custom capacity comparison | `assess_deadline_risks()` in heartbeat/risk.rs | Already handles overdue/at-risk/no-estimate cases |
| Date formatting | Manual string manipulation | chrono crate (already in Cargo.toml) | Handles edge cases (weekends, month boundaries) |

**Key insight:** Every computational primitive needed already exists in the codebase. This phase is composition and exposure, not algorithm development.

## Common Pitfalls

### Pitfall 1: Empty Calendar Events Bug (Backlog 999.2)
**What goes wrong:** STATE.md notes "scheduling_commands.rs passes empty calendar events to scheduler" -- this is a known bug.
**Why it happens:** The existing `generate_schedule_for_date()` now fetches real calendar events, but the scoring/manifest path may not pass them correctly.
**How to avoid:** Verify that calendar events are actually being fetched before computing meeting load. If empty, the meeting load will always be 0% and SCHED-01 will never trigger.
**Warning signs:** Meeting load always shows 0% even with meetings in calendar. Test with actual calendar data.

### Pitfall 2: Percentage Calculation with Zero Work Hours
**What goes wrong:** Division by zero if `total_work_minutes` is 0 (e.g., non-work day, misconfigured hours).
**Why it happens:** `WorkHoursConfig` could have start_time == end_time or date is a weekend.
**How to avoid:** Guard against zero total work minutes. Already handled partly by the work_days check in `generate_schedule_for_date()`, but the meeting load function must do the same.

### Pitfall 3: Zustand Selector Stability (from project memory)
**What goes wrong:** Re-renders when capacity projection data creates new object refs.
**Why it happens:** Returning `{ daysLeft, hoursAvailable, hoursNeeded }` from a selector creates a new object on every call.
**How to avoid:** Store capacity projection as a single flat object in the slice, and select individual fields or use `useShallow`.

### Pitfall 4: Phase 47 Dependency for Goal Model
**What goes wrong:** Attempting to build capacity projection or auto-tier without Phase 47's deadline and progress features.
**Why it happens:** Phase 47 delivers GOAL-01 (deadlines) and GOAL-02 (progress). Without those, `days_remaining` and task completion counts may not exist.
**How to avoid:** The plan must sequence so that Phase 47 is complete before this phase executes. If Phase 47 is not yet complete, fall back to simpler heuristics.

### Pitfall 5: Task Estimate Default Mismatch
**What goes wrong:** Different parts of the code use different defaults for unestimated tasks.
**Why it happens:** `assign_tasks_to_blocks()` uses 30-min default. D-02 confirms 30-min. D-08 confirms 30-min for capacity. But other code might not.
**How to avoid:** Use a constant `DEFAULT_TASK_ESTIMATE_MINUTES: i32 = 30` defined once in types.rs and referenced everywhere.

## Code Examples

### Meeting Load Calculation (Rust)
```rust
// Source: composition of existing find_open_blocks() pattern
pub fn compute_meeting_load(
    work_hours: &WorkHoursConfig,
    events: &[CalendarEvent],
) -> MeetingLoadSummary {
    let work_start = parse_time(&work_hours.start_time);
    let work_end = parse_time(&work_hours.end_time);
    let total_work = (work_end - work_start).num_minutes() as i32;

    if total_work <= 0 {
        return MeetingLoadSummary {
            total_work_minutes: 0,
            meeting_minutes: 0,
            meeting_percentage: 0.0,
            is_heavy: false,
            available_blocks: vec![],
        };
    }

    let open_blocks = find_open_blocks(
        work_hours, events,
        work_hours.buffer_minutes, work_hours.min_block_minutes,
    );
    let available: i32 = open_blocks.iter().map(|b| b.duration_minutes).sum();
    let meeting_minutes = total_work - available;
    let pct = meeting_minutes as f64 / total_work as f64;

    MeetingLoadSummary {
        total_work_minutes: total_work,
        meeting_minutes,
        meeting_percentage: pct,
        is_heavy: pct > 0.5,
        available_blocks: open_blocks,
    }
}
```

### Capacity Projection Tauri Command (Rust)
```rust
// Source: composition of existing calculate_daily_capacity() + assess_deadline_risks()
#[tauri::command]
pub async fn get_capacity_projection(
    project_id: String,
    state: State<'_, Arc<Mutex<Database>>>,
) -> Result<CapacityProjection, String> {
    let db = state.lock().map_err(|e| e.to_string())?;
    let project = db.get_project(&project_id).map_err(|e| e.to_string())?;

    // Get deadline from project goal (Phase 47)
    // Get tasks for this project
    // Compute days remaining, available hours, needed hours
    // Return CapacityProjection
}
```

### Capacity Stat Row (React)
```tsx
// Source: follows SchedulingBadges.tsx pattern
interface CapacityStatRowProps {
  daysLeft: number;
  hoursAvailable: number;
  hoursNeeded: number;
  unestimatedCount: number;
  status: "on-track" | "tight" | "over-capacity";
}

export function CapacityStatRow({ daysLeft, hoursAvailable, hoursNeeded, unestimatedCount, status }: CapacityStatRowProps) {
  const colorClass = status === "on-track" ? "text-green-500"
    : status === "tight" ? "text-amber-500"
    : "text-red-500";

  return (
    <div className={`flex items-center gap-2 text-sm ${colorClass}`}>
      <span>{daysLeft}d left</span>
      <span>·</span>
      <span>{hoursAvailable}h available</span>
      <span>·</span>
      <span>
        {hoursNeeded}h needed
        {unestimatedCount > 0 && (
          <span className="text-muted-foreground ml-1">
            ({unestimatedCount} task{unestimatedCount > 1 ? "s" : ""} unestimated)
          </span>
        )}
      </span>
    </div>
  );
}
```

### Tier Badge (React)
```tsx
// Source: follows SchedulingBadges.tsx Badge pattern
import { Badge } from "@/components/ui/badge";

const TIER_CONFIG = {
  quick: { label: "Quick", variant: "secondary" as const },
  medium: { label: "Medium", variant: "outline" as const },
  full: { label: "GSD", variant: "outline" as const },
};

export function TierBadge({ tier }: { tier: string }) {
  const config = TIER_CONFIG[tier as keyof typeof TIER_CONFIG];
  if (!config) return null;
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
```

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest (frontend) + cargo test (Rust) |
| Config file | vitest.config.ts (frontend), Cargo.toml (Rust) |
| Quick run command | `npm run test -- --run` (frontend), `cargo test -p element` (Rust) |
| Full suite command | `npm run test && cd src-tauri && cargo test` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SCHED-01a | compute_meeting_load returns is_heavy=true when meetings >50% | unit (Rust) | `cargo test -p element compute_meeting_load` | Wave 0 |
| SCHED-01b | filter_tasks_for_available_blocks drops tasks too large for any block | unit (Rust) | `cargo test -p element filter_tasks_for_available` | Wave 0 |
| SCHED-01c | generate_schedule_for_date filters on heavy days | integration (Rust) | `cargo test -p element generate_schedule_heavy` | Wave 0 |
| SCHED-02a | determine_execution_tier returns correct tier for task/phase counts | unit (Rust) | `cargo test -p element determine_execution_tier` | Wave 0 |
| SCHED-02b | TierBadge renders correct label | unit (TS) | `npm run test -- TierBadge` | Wave 0 |
| SCHED-03a | CapacityProjection computes correct hours | unit (Rust) | `cargo test -p element capacity_projection` | Wave 0 |
| SCHED-03b | CapacityStatRow shows correct color coding | unit (TS) | `npm run test -- CapacityStatRow` | Wave 0 |
| SCHED-03c | GoalHeroCard renders capacity row when data present | unit (TS) | `npm run test -- GoalHeroCard` | Existing file, needs new test |

### Sampling Rate
- **Per task commit:** `cargo test -p element -- {module}` for Rust, `npm run test -- {component}` for TS
- **Per wave merge:** `npm run test && cd src-tauri && cargo test`
- **Phase gate:** Full suite green before verify

### Wave 0 Gaps
- [ ] Rust tests for `compute_meeting_load()` -- new function
- [ ] Rust tests for `filter_tasks_for_available_blocks()` -- new function
- [ ] Rust tests for `determine_execution_tier()` -- new function
- [ ] Rust tests for capacity projection calculation -- new command
- [ ] TS test for `TierBadge` component -- new component
- [ ] TS test for `CapacityStatRow` component -- new component
- [ ] Update existing GoalHeroCard tests for capacity row

## Sources

### Primary (HIGH confidence)
- Direct code reading of scheduling/, heartbeat/, commands/ modules in this repository
- CONTEXT.md decisions (D-01 through D-11)
- REQUIREMENTS.md (SCHED-01, SCHED-02, SCHED-03)
- STATE.md (Backlog 999.2 calendar events bug)

### Secondary (MEDIUM confidence)
- GoalHeroCard.tsx and existing Phase 47 goal model structure (Phase 47 not yet complete -- exact data model may differ)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - all code is in-repo, no new libraries needed
- Architecture: HIGH - direct extension of existing patterns with clear canonical references
- Pitfalls: HIGH - identified from direct code reading and STATE.md blocker notes

**Research date:** 2026-04-11
**Valid until:** 2026-04-25 (Phase 47 completion may change goal model details)
