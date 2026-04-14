# Phase 48: Simplified Project View - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-10
**Phase:** 48-simplified-project-view
**Areas discussed:** Default view layout, Goal hero redesign, Technical Details toggle, Active phase logic

---

## Default View Layout

### Task Row Content

| Option | Description | Selected |
|--------|-------------|----------|
| Minimal — checkbox + title | Clean, focused. Status implicit from checkbox. | |
| Title + due date | Checkbox + title + due date badge on right. | |
| Title + due date + priority dot | More info density — checkbox, title, priority dot, due date. | |

**User's choice:** Checkbox + title + priority dot (no due date inline)
**Notes:** User specified checkbox + title + priority dot specifically, dropping the due date from the densest option.

### Empty State

| Option | Description | Selected |
|--------|-------------|----------|
| Prompt to use AI | "No tasks yet — use AI to break down your goal" with WorkspaceButton flow. | |
| Add task manually | Simple "+ Add task" prompt. | |
| Both options | AI suggestion primary, subtle "or add manually" link below. | ✓ |

**User's choice:** Both options
**Notes:** None

### Completed Tasks Visibility

| Option | Description | Selected |
|--------|-------------|----------|
| Show with strikethrough | Completed tasks visible but muted (strikethrough + dimmed). | ✓ |
| Hide completed | Only pending/in-progress shown. | |
| Collapsible section | Completed grouped at bottom in collapsible "Done" section. | |

**User's choice:** Show with strikethrough
**Notes:** None

---

## Goal Hero Redesign

### Progress Bar Placement

| Option | Description | Selected |
|--------|-------------|----------|
| Inside the card | Progress bar below goal text inside GoalHeroCard. | ✓ |
| Separate below card | Standalone progress bar below GoalHeroCard. | |
| Replace card with hero section | Ditch Card wrapper, goal as heading with progress below. | |

**User's choice:** Inside the card
**Notes:** None

### Deadline Display

| Option | Description | Selected |
|--------|-------------|----------|
| Relative text | "3 days left" / "Due tomorrow" / "Overdue by 2 days" with urgency coloring. | ✓ |
| Absolute date | "Due Apr 15" — simple, unambiguous. | |
| Both | "Due Apr 15 (3 days left)" — full info. | |

**User's choice:** Relative text
**Notes:** None

### Progress Bar Label

| Option | Description | Selected |
|--------|-------------|----------|
| Fraction only | "4/12 tasks" next to bar. Matches existing PhaseRow pattern. | ✓ |
| Percentage only | "33%" next to bar. | |
| Both | "4/12 (33%)" — full detail. | |

**User's choice:** Fraction only
**Notes:** None

---

## Technical Details Toggle

### Expand Style

| Option | Description | Selected |
|--------|-------------|----------|
| Accordion at bottom | Reuse Accordion component. "Technical Details" below flat list, collapsed by default. | ✓ |
| Toggle button in toolbar | "Show phases" toggle near top, swaps flat list for phase tree. | |
| Inline expand per phase | Each task has phase indicator, clicking expands that phase's tree inline. | |

**User's choice:** Accordion at bottom
**Notes:** None

### Accordion Contents

| Option | Description | Selected |
|--------|-------------|----------|
| Full phase tree as-is | Existing PhaseRow with DnD, collapsible tasks, progress bars. Just moved into accordion. | ✓ |
| Read-only phase summary | Phase names + progress bars only. No task expansion or DnD. | |
| Phase tree + add phase | Full tree plus "+ Add phase" button. | |

**User's choice:** Full phase tree as-is
**Notes:** None

---

## Active Phase Logic

### Phase Selection

| Option | Description | Selected |
|--------|-------------|----------|
| First incomplete phase | Auto-pick first phase (by sort order) with incomplete tasks. | ✓ |
| All phases merged | All tasks from all phases in one flat list. | |
| User-selected active phase | User explicitly marks one phase as "active." | |

**User's choice:** First incomplete phase
**Notes:** None

### Phase Indicator on Tasks

| Option | Description | Selected |
|--------|-------------|----------|
| No phase indicator | Tasks stand alone — phase available in Technical Details only. | ✓ |
| Subtle phase label | Small muted text/badge showing phase name on each task row. | |

**User's choice:** No phase indicator
**Notes:** None

### Phase Completion Behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Auto-advance to next phase | Silently show next incomplete phase's tasks. No ceremony. | ✓ |
| Show completion + advance | Brief "Phase done!" before advancing. | |
| Empty state until refresh | "All tasks complete" state. Manual trigger for next batch. | |

**User's choice:** Auto-advance to next phase
**Notes:** None

---

## Claude's Discretion

- Sort order tie-breaking within flat task list
- Transition animation between phase auto-advances
- Exact priority dot styling

## Deferred Ideas

None — discussion stayed within phase scope
