# Phase 47: Goal Model Foundation - Context

**Gathered:** 2026-04-10
**Status:** Ready for planning

<domain>
## Phase Boundary

Users can set deadlines on project goals, see real progress (percentage), and recover cleanly after time away via a catch-up flow. This phase adds the goal deadline field, progress computation, and catch-up mode. It does NOT change the project view layout (Phase 48) or briefing pipeline (Phase 49).

</domain>

<decisions>
## Implementation Decisions

### Deadline UX
- **D-01:** Deadline appears inline on the GoalHeroCard, same row as the goal text -- a clickable date chip to the right that opens a date picker popover
- **D-02:** Three-tier urgency coloring reusing existing pattern: normal (muted), due soon (amber, within 3 days), overdue (red)
- **D-03:** When no deadline is set, show a subtle "Set deadline" clickable link in the date chip position that opens the date picker

### Progress Computation
- **D-04:** Progress percentage = completed / total tasks in the **active phase only** (not all phases). Matches GOAL-02 requirement wording.
- **D-05:** Progress bar appears on the GoalHeroCard (thin bar below goal text and deadline) AND in the hub goals tree
- **D-06:** In the goals tree, replace the existing ProgressDot with a percentage text (e.g., "37%"). Remove the dot.

### Catch-up Flow
- **D-07:** Triggered by a dismissible banner at the top of the hub when overdue/stale tasks exist: "You have N overdue tasks across M projects. [Catch up] [Dismiss]"
- **D-08:** Three actions per task: Skip (new 'skipped' status), Reschedule (default to today, small calendar icon to pick different date), Keep (leave as-is)
- **D-09:** Bulk actions at the top: "Reschedule all to today" and "Skip all"
- **D-10:** Staleness criteria: overdue due dates OR tasks untouched for 7+ days (in-progress or pending, no activity)
- **D-11:** Renders as a modal/dialog overlay over the hub. Focused experience -- deal with overdue work, then dismiss back to hub.
- **D-12:** Tasks grouped by project in the catch-up dialog. Per-project headers with project-level bulk actions.
- **D-13:** "Skipped" is a new task status. Does not count toward progress. Distinguishes intentionally dropped work from completed work.
- **D-14:** Reschedule defaults to today. Small calendar icon next to each task allows picking a different date.

### Deadline in Goals Tree
- **D-15:** Deadline shown as compact date text after the progress percentage, using three-tier urgency colors (normal/amber/red). No deadline = nothing shown.
- **D-16:** Goals tree sorted by deadline urgency -- most urgent first. Projects without deadlines go to the bottom.
- **D-17:** Expanded phase rows within a project show an "active" badge on the current phase to indicate what's driving progress.

### Claude's Discretion
- Exact date picker component choice (can reuse existing due date picker pattern or use shadcn DatePicker)
- Database migration approach for the deadline column (TEXT ISO date, nullable)
- "Active phase" detection heuristic (first non-complete phase by sort order is reasonable)
- 7-day staleness threshold -- exact implementation of "untouched" (updated_at field or separate activity tracking)
- Whether the catch-up banner reappears after dismissal (next app launch vs never)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Existing Components
- `src/components/center/GoalHeroCard.tsx` -- Current goal card, needs deadline field added inline
- `src/components/shared/ProgressBar.tsx` -- Reusable progress bar component (0-100 value)
- `src/components/hub/GoalsTreeNode.tsx` -- Goals tree with ProgressDot, needs percentage + deadline + sorting
- `src/components/hub/ProgressDot.tsx` -- Being replaced by percentage text
- `src/components/center/ProjectDetail.tsx` -- Has computeProgress helper, GoalHeroCard usage

### Data Model
- `src-tauri/src/models/project.rs` -- Project model with goal field, needs deadline column
- `src-tauri/src/db/sql/012_project_goal.sql` -- Prior migration that added goal column (pattern to follow)
- `src/lib/types.ts` -- TypeScript Project interface, needs deadline field

### Date Utilities
- `src/lib/date-utils.ts` -- isOverdue, isBacklogPhase utilities
- `src/components/shared/SchedulingBadges.tsx` -- Three-tier urgency visual pattern to reuse

### Task Model
- `src/lib/types.ts` -- TaskStatus type needs 'skipped' added

No external specs -- requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ProgressBar` component: Already accepts 0-100 value, thin bar with primary color. Can be used directly on GoalHeroCard.
- `isOverdue()` utility: Date comparison for overdue detection. Reusable for deadline urgency.
- `SchedulingBadges`: Three-tier urgency color pattern (normal/amber/red). Reference for deadline chip styling.
- `computeProgress()` in ProjectDetail: Already counts complete/total tasks. Needs scoping to active phase only.
- GoalHeroCard auto-save pattern: Debounced save on change (800ms timer). Same pattern for deadline saves.

### Established Patterns
- State management: Zustand slices with async actions calling Tauri API
- DB migrations: SQL files in `src-tauri/src/db/sql/` numbered sequentially, ALTER TABLE for new columns
- Tauri commands: `#[tauri::command]` functions in `src-tauri/src/commands/`, registered in `lib.rs`
- UI components: shadcn/ui primitives (Card, Button, Input, Dialog), Tailwind CSS

### Integration Points
- GoalHeroCard: Add deadline chip to existing flex row
- GoalsTreeNode: Replace ProgressDot with percentage text + deadline date, change sorting logic
- Hub (CommandHub): Add catch-up banner above existing content
- Project store: Add deadline field to project loading, add catch-up actions
- Task store: Add 'skipped' status handling, update progress computation

</code_context>

<specifics>
## Specific Ideas

- Catch-up dialog should feel decisive and fast -- user should be able to clear 10+ tasks in under a minute using bulk actions
- Banner should appear automatically on hub load when overdue work exists, not require navigation
- The "active" badge on phase rows is a small touch that helps users understand what's in flight

</specifics>

<deferred>
## Deferred Ideas

None -- discussion stayed within phase scope

</deferred>

---

*Phase: 47-goal-model-foundation*
*Context gathered: 2026-04-10*
