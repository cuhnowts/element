# Phase 47: Goal Model Foundation - Research

**Researched:** 2026-04-10
**Domain:** Tauri desktop app -- Zustand state, SQLite data model, React UI components (shadcn/ui)
**Confidence:** HIGH

## Summary

Phase 47 adds three capabilities to an existing Tauri + React + Zustand desktop app: (1) a deadline field on project goals with date picker and urgency coloring, (2) active-phase progress computation displayed on GoalHeroCard and GoalsTreeNode, and (3) a catch-up flow for bulk-managing overdue/stale tasks.

The codebase is well-established with clear patterns for DB migrations (numbered SQL files in `src-tauri/src/db/sql/`), Tauri commands (`#[tauri::command]` in `src-tauri/src/commands/`), Zustand slices, and shadcn/ui components. All required UI primitives (Calendar, Popover, Dialog, ScrollArea, Badge) already exist. The main complexity is the catch-up flow which needs a new cross-project task query API that does not exist yet.

**Primary recommendation:** Build bottom-up -- migration first, then Tauri commands, then store actions, then UI components. The catch-up flow is the riskiest piece and should be last.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- D-01: Deadline appears inline on the GoalHeroCard, same row as the goal text -- a clickable date chip to the right that opens a date picker popover
- D-02: Three-tier urgency coloring reusing existing pattern: normal (muted), due soon (amber, within 3 days), overdue (red)
- D-03: When no deadline is set, show a subtle "Set deadline" clickable link in the date chip position that opens the date picker
- D-04: Progress percentage = completed / total tasks in the active phase only (not all phases). Matches GOAL-02 requirement wording.
- D-05: Progress bar appears on the GoalHeroCard (thin bar below goal text and deadline) AND in the hub goals tree
- D-06: In the goals tree, replace the existing ProgressDot with a percentage text (e.g., "37%"). Remove the dot.
- D-07: Triggered by a dismissible banner at the top of the hub when overdue/stale tasks exist: "You have N overdue tasks across M projects. [Catch up] [Dismiss]"
- D-08: Three actions per task: Skip (new 'skipped' status), Reschedule (default to today, small calendar icon to pick different date), Keep (leave as-is)
- D-09: Bulk actions at the top: "Reschedule all to today" and "Skip all"
- D-10: Staleness criteria: overdue due dates OR tasks untouched for 7+ days (in-progress or pending, no activity)
- D-11: Renders as a modal/dialog overlay over the hub. Focused experience -- deal with overdue work, then dismiss back to hub.
- D-12: Tasks grouped by project in the catch-up dialog. Per-project headers with project-level bulk actions.
- D-13: "Skipped" is a new task status. Does not count toward progress. Distinguishes intentionally dropped work from completed work.
- D-14: Reschedule defaults to today. Small calendar icon next to each task allows picking a different date.
- D-15: Deadline shown as compact date text after the progress percentage, using three-tier urgency colors (normal/amber/red). No deadline = nothing shown.
- D-16: Goals tree sorted by deadline urgency -- most urgent first. Projects without deadlines go to the bottom.
- D-17: Expanded phase rows within a project show an "active" badge on the current phase to indicate what's driving progress.

### Claude's Discretion
- Exact date picker component choice (can reuse existing due date picker pattern or use shadcn DatePicker)
- Database migration approach for the deadline column (TEXT ISO date, nullable)
- "Active phase" detection heuristic (first non-complete phase by sort order is reasonable)
- 7-day staleness threshold -- exact implementation of "untouched" (updated_at field or separate activity tracking)
- Whether the catch-up banner reappears after dismissal (next app launch vs never)

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| GOAL-01 | User can set a deadline on their project goal | Requires: DB migration adding `goal_deadline` to projects table, Tauri command `update_project_goal_deadline`, DeadlineChip component with Calendar popover, store action. All patterns established in codebase. |
| GOAL-02 | User sees a progress bar (% complete) on every project, computed from active-phase tasks | Requires: Active phase detection heuristic, progress computation scoped to active phase only (excluding 'skipped' tasks per D-13), ProgressBar on GoalHeroCard, percentage text on GoalsTreeNode. `computeProgress` helper exists in ProjectDetail.tsx but needs scoping to active phase. |
| GOAL-03 | User can "catch up" after a break -- bulk-skip or reschedule overdue/stale work to start fresh from today | Requires: New 'skipped' TaskStatus, new cross-project query API (`list_overdue_stale_tasks`), CatchUpBanner, CatchUpDialog with grouped task rows and bulk actions. This is the largest piece -- no cross-project task query exists yet. |
</phase_requirements>

## Standard Stack

### Core (already in project)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react | 19.2.4 | UI framework | Project standard |
| zustand | (installed) | State management | Project uses slice pattern |
| date-fns | 4.1.0 | Date manipulation | Already used in date-utils.ts |
| react-day-picker | 9.14.0 | Calendar component | Powers existing shadcn Calendar |
| shadcn/ui | (base-nova preset) | UI primitives | Calendar, Popover, Dialog, Badge, ScrollArea all already installed |
| Tauri | 2.x | Desktop framework | Project standard |
| rusqlite | (installed) | SQLite | Backend data layer |

### Supporting (no new dependencies needed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| lucide-react | 0.577.0 | Icons | AlertTriangle for banner, CalendarDays for deadline chip |
| tailwindcss | 4.x | Styling | All component styling |

### Alternatives Considered
No new dependencies needed. Everything required is already installed.

## Architecture Patterns

### Recommended Change Structure
```
src-tauri/src/db/sql/015_goal_deadline_skipped.sql  -- DB migration
src-tauri/src/models/project.rs                      -- Add goal_deadline field
src-tauri/src/models/task.rs                         -- Add Skipped variant to TaskStatus
src-tauri/src/commands/project_commands.rs            -- Add update_project_goal_deadline command
src-tauri/src/commands/task_commands.rs               -- Add list_overdue_stale_tasks command
src/lib/types.ts                                     -- Add goalDeadline to Project, 'skipped' to TaskStatus
src/lib/tauri.ts                                     -- Add API bindings
src/lib/date-utils.ts                                -- Add isDueSoonDeadline (3-day threshold vs 2-day)
src/lib/progress.ts                                  -- NEW: active phase detection + progress computation
src/stores/projectSlice.ts                           -- Add deadline update action
src/stores/taskSlice.ts                              -- Add catch-up actions (skip, reschedule)
src/components/shared/DeadlineChip.tsx                -- NEW
src/components/center/GoalHeroCard.tsx                -- Modified (add DeadlineChip + ProgressBar)
src/components/hub/GoalsTreeNode.tsx                  -- Modified (replace ProgressDot, add sorting)
src/components/hub/GoalsTreePanel.tsx                 -- Modified (sort projects by deadline urgency)
src/components/hub/CatchUpBanner.tsx                  -- NEW
src/components/hub/CatchUpDialog.tsx                  -- NEW
src/components/hub/CatchUpProjectGroup.tsx            -- NEW
src/components/hub/CatchUpTaskRow.tsx                 -- NEW
src/components/hub/HubCenterPanel.tsx                 -- Modified (add CatchUpBanner above content)
```

### Pattern 1: Database Migration
**What:** Add nullable `goal_deadline TEXT` column to projects table. No default needed.
**When to use:** Following the exact pattern of `012_project_goal.sql`.
**Example:**
```sql
-- 015_goal_deadline_skipped.sql
ALTER TABLE projects ADD COLUMN goal_deadline TEXT;
```

### Pattern 2: Tauri Command with Debounced Auto-Save
**What:** GoalHeroCard already uses a debounced auto-save pattern (800ms timer). The deadline should use the identical approach.
**When to use:** For the deadline save -- same as the existing goal text save flow.
**Example:**
```typescript
// Same pattern as handleGoalSave in GoalHeroCard.tsx
const handleDeadlineSave = (date: string | null) => {
  if (deadlineTimer.current) clearTimeout(deadlineTimer.current);
  deadlineTimer.current = setTimeout(async () => {
    await api.updateProjectGoalDeadline(projectId, date);
    await useStore.getState().loadProjects();
  }, 800);
};
```

### Pattern 3: Active Phase Detection
**What:** Determine which phase is "active" (driving progress) for a project.
**When to use:** For progress computation (D-04) and "active" badge (D-17).
**Logic:** First phase by sortOrder where NOT all tasks are complete or skipped. If all phases complete, use last phase.
```typescript
function findActivePhase(phases: Phase[], tasks: Task[]): Phase | null {
  const sorted = [...phases].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const phase of sorted) {
    const phaseTasks = tasks.filter(t => t.phaseId === phase.id);
    if (phaseTasks.length === 0) return phase; // Empty phase = active (not complete)
    const allDone = phaseTasks.every(t => t.status === 'complete' || t.status === 'skipped');
    if (!allDone) return phase;
  }
  return sorted[sorted.length - 1] ?? null; // All complete, show last
}
```

### Pattern 4: Cross-Project Task Query (New)
**What:** The catch-up flow needs tasks from ALL projects, not just the selected one. No such API exists.
**When to use:** CatchUpBanner (counting overdue/stale), CatchUpDialog (listing them).
**Implementation:** New Rust function `list_overdue_stale_tasks()` that queries tasks WHERE:
  - `status NOT IN ('complete', 'skipped')` AND
  - (`due_date < date('now')` OR `updated_at < datetime('now', '-7 days')`)
  - JOIN projects to get project name for grouping
  - Exclude backlog phases (sort_order >= 999)

### Pattern 5: Staleness via updated_at
**What:** D-10 says "untouched for 7+ days." The Task model already has `updated_at` which is updated on any change.
**When to use:** For catch-up staleness detection.
**Recommendation:** Use `updated_at` directly. It already tracks when a task was last modified. No separate activity tracking needed.

### Anti-Patterns to Avoid
- **Computing progress on every render:** Extract progress computation into a useMemo with stable dependencies. The GoalsTreePanel already fetches tasks per project -- compute progress there, pass it down.
- **N+1 queries in GoalsTreePanel:** GoalsTreePanel already fetches phases and tasks per project in parallel. The catch-up banner should use a single dedicated query, not iterate over projects.
- **New object refs from Zustand selectors:** Per project memory, never return new object/array refs from Zustand selectors. Use constants or useMemo.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Date picker | Custom date picker | shadcn Calendar + Popover (already installed) | react-day-picker v9 with shadcn wrapper already works |
| Date comparison | Custom date math | date-fns `differenceInCalendarDays`, `parseISO`, `startOfDay` | Already used in date-utils.ts |
| Modal dialog | Custom modal overlay | shadcn Dialog component | Focus trap, accessibility, animation built in |
| Scroll container | Custom scroll handling | shadcn ScrollArea | Already used in GoalsTreePanel |
| Urgency colors | New color system | Existing three-tier pattern from SchedulingBadges | `getUrgencyVariant` pattern directly reusable |

**Key insight:** Every UI primitive needed for this phase already exists in the project. Zero new dependencies.

## Common Pitfalls

### Pitfall 1: Deadline Urgency Threshold Mismatch
**What goes wrong:** The existing `isDueSoon()` in date-utils.ts uses a 2-day threshold (`DUE_SOON_THRESHOLD = 2`). D-02 specifies "within 3 days" for deadline urgency.
**Why it happens:** Reusing `isDueSoon()` directly would give the wrong threshold.
**How to avoid:** Create a separate `isDeadlineDueSoon()` function with a 3-day threshold, OR add a parameter to `isDueSoon()`. Do NOT change the global constant -- it would affect existing task due date behavior.
**Warning signs:** Deadline shows amber only 2 days out instead of 3.

### Pitfall 2: TaskStatus Enum Backward Compatibility
**What goes wrong:** Adding 'skipped' to `TaskStatus` in Rust must handle existing DB rows that only have 'pending', 'in-progress', 'complete', 'blocked'.
**Why it happens:** `TaskStatus::from_db_str()` will error on unknown values. The reverse direction (writing 'skipped') is fine.
**How to avoid:** Just add the `Skipped` variant to the enum and update `from_db_str()`. Existing rows are unaffected since they never have 'skipped'.
**Warning signs:** App crashes loading tasks after migration.

### Pitfall 3: Progress Computation Excludes Skipped Tasks
**What goes wrong:** D-13 says skipped tasks "do not count toward progress." Both numerator AND denominator must exclude them.
**Why it happens:** Easy to forget to exclude from the denominator (total count).
**How to avoid:** Filter out skipped tasks before computing: `const countable = tasks.filter(t => t.status !== 'skipped')`.
**Warning signs:** Progress never reaches 100% when tasks are skipped.

### Pitfall 4: GoalsTreePanel Sort Stability
**What goes wrong:** D-16 requires sorting by deadline urgency. If implemented as a comparison function that returns different results on each render (e.g., comparing against `new Date()` inside the comparator), it causes re-render loops.
**Why it happens:** Date comparisons with `new Date()` inside sort comparators.
**How to avoid:** Compute urgency tier for each project once (in a useMemo), then sort by the precomputed tier.
**Warning signs:** GoalsTreePanel flickers or re-renders continuously.

### Pitfall 5: Catch-Up Banner Data Loading
**What goes wrong:** The catch-up banner needs to count overdue/stale tasks across ALL projects on hub load. If done client-side by loading all tasks for all projects, it's N+1 queries.
**Why it happens:** No cross-project task query exists yet.
**How to avoid:** Create a single Tauri command that returns the count and task list in one query. The backend can do `SELECT ... FROM tasks JOIN projects ...` efficiently.
**Warning signs:** Hub load becomes noticeably slow with many projects.

### Pitfall 6: Calendar Date Format Mismatch
**What goes wrong:** react-day-picker v9 uses `Date` objects. The DB stores ISO date strings (TEXT). Need to convert between them.
**Why it happens:** shadcn Calendar wraps react-day-picker and passes `Date` objects to onChange handlers.
**How to avoid:** Convert with `format(date, 'yyyy-MM-dd')` from date-fns when saving, `parseISO(dateStr)` when loading. This pattern is already used throughout the app.
**Warning signs:** Deadline saved as full ISO timestamp instead of date-only string.

## Code Examples

### Active Phase Progress Computation
```typescript
// src/lib/progress.ts
import type { Phase, Task } from './types';

export function findActivePhase(phases: Phase[], tasks: Task[]): Phase | null {
  const sorted = [...phases].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const phase of sorted) {
    const phaseTasks = tasks.filter(t => t.phaseId === phase.id);
    if (phaseTasks.length === 0) return phase;
    const allDone = phaseTasks.every(
      t => t.status === 'complete' || t.status === 'skipped'
    );
    if (!allDone) return phase;
  }
  return sorted[sorted.length - 1] ?? null;
}

export function computeActivePhaseProgress(
  phases: Phase[],
  tasks: Task[]
): { percent: number; activePhaseId: string | null } {
  const active = findActivePhase(phases, tasks);
  if (!active) return { percent: 0, activePhaseId: null };

  const phaseTasks = tasks.filter(t => t.phaseId === active.id);
  const countable = phaseTasks.filter(t => t.status !== 'skipped');
  if (countable.length === 0) return { percent: 0, activePhaseId: active.id };

  const complete = countable.filter(t => t.status === 'complete').length;
  const percent = Math.round((complete / countable.length) * 100);
  return { percent, activePhaseId: active.id };
}
```

### Deadline Urgency Classification
```typescript
// Extends src/lib/date-utils.ts
const DEADLINE_DUE_SOON_DAYS = 3; // D-02: "within 3 days"

export function isDeadlineDueSoon(deadline: string): boolean {
  const today = startOfDay(new Date());
  const due = startOfDay(parseISO(deadline));
  const diff = differenceInCalendarDays(due, today);
  return diff >= 0 && diff <= DEADLINE_DUE_SOON_DAYS;
}

export type DeadlineUrgency = 'normal' | 'due-soon' | 'overdue';

export function getDeadlineUrgency(deadline: string): DeadlineUrgency {
  if (isOverdue(deadline)) return 'overdue';
  if (isDeadlineDueSoon(deadline)) return 'due-soon';
  return 'normal';
}
```

### Cross-Project Overdue/Stale Query (Rust)
```rust
// In src-tauri/src/models/task.rs
pub fn list_overdue_stale_tasks(&self) -> Result<Vec<(Task, String)>, rusqlite::Error> {
    let sql = format!(
        "SELECT {}, p.name FROM tasks t
         JOIN projects p ON t.project_id = p.id
         LEFT JOIN phases ph ON t.phase_id = ph.id
         WHERE t.status NOT IN ('complete', 'skipped')
         AND (ph.sort_order IS NULL OR ph.sort_order < 999)
         AND (
           (t.due_date IS NOT NULL AND t.due_date < date('now'))
           OR t.updated_at < datetime('now', '-7 days')
         )
         ORDER BY p.name, t.due_date",
        TASK_COLUMNS.replace("id,", "t.id,")
    );
    // ... execute and collect
}
```

### Rust TaskStatus Addition
```rust
// Add to existing enum in src-tauri/src/models/task.rs
#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum TaskStatus {
    Pending,
    #[serde(rename = "in-progress")]
    InProgress,
    Complete,
    Blocked,
    Skipped,  // NEW -- D-13
}

// Update from_db_str
impl TaskStatus {
    pub fn from_db_str(s: &str) -> Result<Self, String> {
        match s {
            "pending" => Ok(TaskStatus::Pending),
            "in-progress" => Ok(TaskStatus::InProgress),
            "complete" => Ok(TaskStatus::Complete),
            "blocked" => Ok(TaskStatus::Blocked),
            "skipped" => Ok(TaskStatus::Skipped),
            _ => Err(format!("Invalid task status: {}", s)),
        }
    }
}

// Update Display
impl fmt::Display for TaskStatus {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            // ... existing ...
            TaskStatus::Skipped => write!(f, "skipped"),
        }
    }
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| ProgressDot (color dot) | Percentage text + deadline | This phase (D-06) | GoalsTreeNode shows "37%" instead of colored dot |
| Per-project task listing | Cross-project task query | This phase (catch-up) | New API needed for catch-up banner/dialog |
| 4 task statuses | 5 task statuses (+ skipped) | This phase (D-13) | All progress computations must account for 'skipped' |

## Open Questions

1. **Catch-up banner reappearance timing**
   - What we know: D-07 says "dismissible banner." Claude's discretion on when it reappears.
   - What's unclear: Should it reappear next app launch, or after a period of time?
   - Recommendation: Reappear on next app launch (simple session-level state via React useState in HubCenterPanel). No persistence needed. If user dismisses, it's gone for the session.

2. **Migration numbering**
   - What we know: Latest migration is `014_secrets.sql`.
   - What's unclear: Whether other in-flight work might claim 015.
   - Recommendation: Use `015_goal_deadline_skipped.sql`. If collision occurs, renumber at merge time.

3. **Catch-up query performance**
   - What we know: The app has a modest number of projects/tasks (personal productivity tool).
   - What's unclear: Whether the cross-project query needs an index.
   - Recommendation: No index needed for MVP. SQLite handles small datasets efficiently. Add index later if performance measured.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest (via vitest.config.ts) |
| Config file | vitest.config.ts (root) |
| Quick run command | `npm test -- --run` |
| Full suite command | `npm test -- --run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| GOAL-01 | Deadline CRUD via DeadlineChip | unit | `npx vitest run src/components/shared/__tests__/DeadlineChip.test.tsx` | Wave 0 |
| GOAL-01 | Deadline urgency coloring | unit | `npx vitest run src/lib/__tests__/date-utils.test.ts` | Wave 0 |
| GOAL-02 | Active phase detection | unit | `npx vitest run src/lib/__tests__/progress.test.ts` | Wave 0 |
| GOAL-02 | Progress excludes skipped tasks | unit | `npx vitest run src/lib/__tests__/progress.test.ts` | Wave 0 |
| GOAL-02 | GoalHeroCard shows progress bar | unit | `npx vitest run src/components/center/__tests__/GoalHeroCard.test.tsx` | Wave 0 |
| GOAL-02 | GoalsTreeNode shows percentage | unit | `npx vitest run src/components/hub/__tests__/GoalsTreeNode.test.tsx` | Exists (todo stubs) |
| GOAL-03 | CatchUpBanner appears when overdue tasks exist | unit | `npx vitest run src/components/hub/__tests__/CatchUpBanner.test.tsx` | Wave 0 |
| GOAL-03 | CatchUpDialog skip/reschedule/keep actions | unit | `npx vitest run src/components/hub/__tests__/CatchUpDialog.test.tsx` | Wave 0 |
| GOAL-03 | Skipped status in TaskStatus type | unit | `npx vitest run src/lib/__tests__/types.test.ts` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npm test -- --run`
- **Per wave merge:** `npm test -- --run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/lib/__tests__/progress.test.ts` -- covers GOAL-02 (active phase + progress computation)
- [ ] `src/lib/__tests__/date-utils.test.ts` -- covers GOAL-01 (deadline urgency with 3-day threshold)
- [ ] `src/components/shared/__tests__/DeadlineChip.test.tsx` -- covers GOAL-01 (deadline interaction)
- [ ] `src/components/center/__tests__/GoalHeroCard.test.tsx` -- covers GOAL-02 (progress bar display)
- [ ] `src/components/hub/__tests__/CatchUpBanner.test.tsx` -- covers GOAL-03 (banner appearance)
- [ ] `src/components/hub/__tests__/CatchUpDialog.test.tsx` -- covers GOAL-03 (dialog actions)

Note: `GoalsTreeNode.test.tsx` exists with todo stubs -- these should be implemented alongside the percentage/deadline changes.

## Sources

### Primary (HIGH confidence)
- Direct codebase inspection of all referenced files
- Existing patterns: migration 012, GoalHeroCard auto-save, SchedulingBadges urgency, date-utils.ts
- shadcn Calendar component wrapping react-day-picker v9.14.0

### Secondary (MEDIUM confidence)
- react-day-picker v9 API (verified via installed Calendar component using `mode`, `selected`, `onSelect` props)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already installed, versions verified via package.json
- Architecture: HIGH -- all patterns observed directly in codebase, following established conventions
- Pitfalls: HIGH -- identified from direct code inspection of threshold constants, enum handling, query patterns

**Research date:** 2026-04-10
**Valid until:** 2026-05-10 (stable -- no external dependency changes expected)
