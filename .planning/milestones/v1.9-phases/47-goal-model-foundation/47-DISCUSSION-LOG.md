# Phase 47: Goal Model Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md -- this log preserves the alternatives considered.

**Date:** 2026-04-10
**Phase:** 47-goal-model-foundation
**Areas discussed:** Deadline UX, Progress computation, Catch-up flow, Deadline in goals tree

---

## Deadline UX

### Deadline placement on goal hero card

| Option | Description | Selected |
|--------|-------------|----------|
| Inline after goal text | Clickable date chip to the right of goal text, opens date picker popover | ✓ |
| Below goal text | Deadline on own line below goal, with calendar icon | |
| You decide | Claude picks placement | |

**User's choice:** Inline after goal text
**Notes:** Compact, stays on the card. Same row as goal text.

### Urgency visual treatment

| Option | Description | Selected |
|--------|-------------|----------|
| Three-tier urgency | Reuse existing pattern: normal (muted), due soon (amber, 3 days), overdue (red) | ✓ |
| Countdown badge | Shows '5 days left' instead of date within a week | |
| You decide | Claude picks visual treatment | |

**User's choice:** Three-tier urgency
**Notes:** Consistent with existing task due date styling.

### Empty state (no deadline set)

| Option | Description | Selected |
|--------|-------------|----------|
| 'Set deadline' link | Subtle clickable text that opens date picker | ✓ |
| Always show date picker | Date field always visible even when empty | |
| You decide | Claude picks empty state | |

**User's choice:** Empty state with 'Set deadline' link

---

## Progress Computation

### What counts toward progress

| Option | Description | Selected |
|--------|-------------|----------|
| Active phase tasks only | % = completed / total in current active phase | ✓ |
| All tasks across all phases | % = completed / total across all phases | |
| You decide | Claude picks computation model | |

**User's choice:** Active phase tasks only
**Notes:** Matches GOAL-02 requirement wording. Focuses on current work.

### Where progress bar appears

| Option | Description | Selected |
|--------|-------------|----------|
| Goal hero card | Thin bar below goal text | |
| Hub goals tree | Percentage next to each project | |
| Both | Progress bar on card AND percentage in goals tree | ✓ |
| You decide | Claude picks locations | |

**User's choice:** Both

### Goals tree progress display

| Option | Description | Selected |
|--------|-------------|----------|
| Replace dot with percentage | Show '37%' text instead of colored dot | ✓ |
| Keep dot, add percentage | Show both dot and percentage | |
| Mini progress bar | Tiny inline bar instead of text | |

**User's choice:** Replace dot with percentage

---

## Catch-up Flow

### Trigger mechanism

| Option | Description | Selected |
|--------|-------------|----------|
| Banner on hub | Dismissible banner when overdue/stale tasks exist | ✓ |
| Button in daily briefing | Catch-up action within briefing output | |
| Manual from project detail | Per-project catch-up button | |

**User's choice:** Banner on hub when overdue work exists

### Available actions per task

| Option | Description | Selected |
|--------|-------------|----------|
| Skip or Reschedule | Two actions: skip (drop) or reschedule (move date) | |
| Skip, Reschedule, or Keep | Three actions including keeping as-is | ✓ |
| You decide | Claude picks actions | |

**User's choice:** Skip, Reschedule, or Keep

### Staleness criteria

| Option | Description | Selected |
|--------|-------------|----------|
| Overdue due dates only | Only tasks with past due dates | |
| Overdue + untouched 7+ days | Also surface tasks untouched for 7+ days | ✓ |
| You decide | Claude picks criteria | |

**User's choice:** Overdue + untouched for 7+ days

### Catch-up view location

| Option | Description | Selected |
|--------|-------------|----------|
| Modal/dialog overlay | Full-width dialog over the hub | ✓ |
| Inline in hub | Replaces briefing area temporarily | |
| You decide | Claude picks rendering approach | |

**User's choice:** Modal/dialog overlay

### Task grouping

| Option | Description | Selected |
|--------|-------------|----------|
| Grouped by project | Tasks under project headings with per-project bulk actions | ✓ |
| Flat list sorted by date | All tasks in one list sorted oldest first | |
| You decide | Claude picks grouping | |

**User's choice:** Grouped by project

### Reschedule date behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Default to today, allow change | Immediate reschedule to today, calendar icon for different date | ✓ |
| Always prompt for date | Date picker opens on every reschedule | |
| You decide | Claude picks behavior | |

**User's choice:** Default to today, allow change

### Skipped task status

| Option | Description | Selected |
|--------|-------------|----------|
| Mark as 'skipped' status | New status, doesn't count toward progress | ✓ |
| Mark as complete | Treat as done, inflates progress | |
| Delete the task | Remove entirely, loses history | |

**User's choice:** Mark as 'skipped' status

---

## Deadline in Goals Tree

### Deadline display

| Option | Description | Selected |
|--------|-------------|----------|
| Compact date after percentage | Date text with urgency colors next to percentage | ✓ |
| Days remaining instead of date | Show '5d left' or 'overdue' | |
| You decide | Claude picks display | |

**User's choice:** Compact date after percentage

### Sorting behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Keep existing order | Projects stay in theme order, urgency via colors only | |
| Sort by deadline urgency | Most urgent first, no-deadline at bottom | ✓ |
| You decide | Claude picks sorting | |

**User's choice:** Sort by deadline urgency. No-deadline projects at bottom.

### Phase-level deadline info

| Option | Description | Selected |
|--------|-------------|----------|
| No phase-level deadline info | Phase rows stay as-is, deadlines are goal-level | |
| Show 'active' badge on current phase | Mark which phase is driving progress | ✓ |
| You decide | Claude picks based on scope | |

**User's choice:** Show 'active' badge on current phase

---

## Claude's Discretion

- Date picker component choice
- Database migration approach
- Active phase detection heuristic
- Staleness threshold implementation details
- Catch-up banner reappearance behavior

## Deferred Ideas

None -- discussion stayed within phase scope
