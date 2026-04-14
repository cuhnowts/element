# Phase 48: Simplified Project View - Context

**Gathered:** 2026-04-10
**Status:** Ready for planning

<domain>
## Phase Boundary

Replace the phase-centric default project view with a goal-first view. Users see goal name, deadline, progress bar, and a flat task list from the current active phase. GSD phase internals are hidden by default but available on demand via a "Technical Details" accordion.

</domain>

<decisions>
## Implementation Decisions

### Default View Layout
- **D-01:** Flat task list replaces the Phases section as the default view. Each task row shows: checkbox + title + priority dot. No due date inline, no phase indicator.
- **D-02:** Task ordering: priority first, then creation order within the active phase.
- **D-03:** Completed tasks remain visible with strikethrough + dimmed styling (not hidden, not in a separate section).
- **D-04:** Empty state shows both options: AI-driven task generation as primary action ("No tasks yet — use AI to break down your goal"), with subtle "+ Add task manually" link below.

### Goal Hero Redesign
- **D-05:** GoalHeroCard gains a progress bar and deadline display inside the existing Card component. Goal text + inline edit stays; progress bar added below goal text; deadline displayed alongside.
- **D-06:** Deadline shows as relative text with urgency coloring: "3 days left" / "Due tomorrow" / "Overdue by 2 days". Reuse the three-tier urgency visual pattern from v1.5 (overdue/due-soon/normal).
- **D-07:** Progress bar label shows fraction format: "4/12 tasks". No percentage.

### Technical Details Toggle
- **D-08:** Full phase/task tree (existing PhaseRow components with DnD, collapsible task lists, progress bars) moves into a "Technical Details" Accordion at the bottom of the project view. Collapsed by default.
- **D-09:** Reuse the existing Accordion component pattern (already used for the Details section in ProjectDetail).
- **D-10:** All existing phase editing capabilities (rename, delete, add phase, DnD reorder, task assignment) remain functional inside the accordion — no feature removal.

### Active Phase Logic
- **D-11:** Active phase = first phase by sort order that has at least one incomplete task. Automatic, no user action required.
- **D-12:** No phase indicator on task rows in the flat list. Phase context is available only inside Technical Details.
- **D-13:** When all tasks in the active phase are complete, silently auto-advance to the next incomplete phase. No "phase complete" toast or ceremony — user just sees fresh tasks appear.

### Claude's Discretion
- Sort order tie-breaking within the flat task list (priority → creation date is the intent; exact implementation details are Claude's call)
- Transition animation between phase auto-advances (if any)
- Exact styling of the priority dot (color scheme, size)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md` — VIEW-01 (goal + progress + flat task list), VIEW-02 (expandable Technical Details)

### Existing Components
- `src/components/center/ProjectDetail.tsx` — Current project view to be restructured
- `src/components/center/GoalHeroCard.tsx` — Goal card to be enhanced with deadline + progress bar
- `src/components/center/PhaseRow.tsx` — Phase rows moving into Technical Details accordion
- `src/components/center/TaskRow.tsx` — Existing task row component (may be reused or adapted for flat list)

### Patterns
- `src/components/ui/accordion.tsx` — Accordion component for Technical Details toggle
- `src/components/center/PhaseRow.tsx:154-163` — Existing progress bar pattern (thin bar + fraction label)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `GoalHeroCard` — Already renders goal text with inline edit; extend with progress bar and deadline
- `PhaseRow` — Fully functional phase component with DnD, progress bars, collapsible task lists — moves directly into accordion
- `TaskRow` — Existing task row; may need a simplified variant for the flat list (checkbox + title + priority dot)
- `computeProgress()` / `tasksForPhase()` — Helper functions in ProjectDetail.tsx for progress calculation and phase filtering
- `Accordion` / `AccordionItem` / `AccordionTrigger` / `AccordionContent` — shadcn/ui accordion already in use
- Three-tier urgency visuals from v1.5 — overdue (red), due-soon (amber), normal styling pattern

### Established Patterns
- State management via Zustand store selectors (`useStore`)
- Auto-save with debounced timers (800ms pattern in GoalHeroCard, ProjectDetail)
- shadcn/ui components throughout (Card, Badge, Button, Input)
- Tailwind CSS for all styling

### Integration Points
- Phase 47 (Goal Model Foundation) adds deadline and progress computation to the data model — this phase consumes those
- `useStore` phases/tasks selectors provide the data needed for active phase detection
- `useWorkspaceStore` for task selection click-through

</code_context>

<specifics>
## Specific Ideas

- Consumer-app feel — the default view should feel like a todo list, not a project management tool
- The "hide GSD" principle is paramount: phases are implementation details the AI manages, not something the user navigates daily
- Priority dot gives quick visual scan without clutter; clicking a task opens full TaskDetail for due dates and other metadata

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 48-simplified-project-view*
*Context gathered: 2026-04-10*
