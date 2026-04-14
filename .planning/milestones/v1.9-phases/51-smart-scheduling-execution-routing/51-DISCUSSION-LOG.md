# Phase 51: Smart Scheduling & Execution Routing - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-10
**Phase:** 51-smart-scheduling-execution-routing
**Areas discussed:** Meeting-aware task sizing, Auto tier selection, Capacity projection UI, Scheduler recommendations

---

## Meeting-Aware Task Sizing

### How should 'heavy meeting day' be determined?

| Option | Description | Selected |
|--------|-------------|----------|
| Percentage threshold | Heavy = meetings consume >50% of work hours. Scales naturally with different work hour configs | ✓ |
| Fixed hour threshold | Heavy = more than N hours of meetings. Simpler but doesn't adapt to different work hour setups | |
| Available block size | Don't define 'heavy' — instead, only suggest tasks that fit the largest available block | |

**User's choice:** Percentage threshold
**Notes:** None

### When a day is meeting-heavy, how should the scheduler handle task suggestions?

| Option | Description | Selected |
|--------|-------------|----------|
| Filter by estimated_minutes | Only suggest tasks whose estimated_minutes fits within available blocks. Default 30min for unestimated | ✓ |
| Rank smaller tasks higher | Boost the score of shorter tasks on heavy days so they bubble up | |
| Split and suggest partials | For tasks too large for any single block, suggest working on a portion | |

**User's choice:** Filter by estimated_minutes
**Notes:** None

### Should the scheduler still show tasks that don't fit available blocks?

| Option | Description | Selected |
|--------|-------------|----------|
| Hide with summary | Show only tasks that fit. Add collapsed section: 'N larger tasks deferred — not enough time today' | ✓ |
| Show all, badge misfit | Show all tasks but badge the ones that don't fit with a warning icon | |
| You decide | Claude picks the best approach during implementation | |

**User's choice:** Hide with summary
**Notes:** None

---

## Auto Tier Selection

### What should drive automatic tier selection for new tasks?

| Option | Description | Selected |
|--------|-------------|----------|
| Goal complexity + task count | Inherit from project's goal: few tasks with clear scope = Quick, multi-step = Medium, complex = GSD | ✓ |
| Task description analysis | AI reads the task title/description and infers complexity. Requires LLM call per task | |
| Project tier inheritance | New tasks inherit the project's existing planning_tier. Simplest but less adaptive | |

**User's choice:** Goal complexity + task count
**Notes:** None

### Should the auto-selected tier be visible to the user?

| Option | Description | Selected |
|--------|-------------|----------|
| Visible but not editable | Show a small badge (Quick/Medium/GSD) on the task, no manual override picker | ✓ |
| Completely hidden | User never sees tier labels — AI just does the right thing | |
| Visible with override | Show the badge and let users change it if they disagree | |

**User's choice:** Visible but not editable
**Notes:** None

### When should tier selection happen?

| Option | Description | Selected |
|--------|-------------|----------|
| At execution time | Tier determined when AI is about to work on the task. Context like goal state and available time influence the choice | ✓ |
| At task creation | Tier set immediately when task is created. Gives early visibility but may be stale | |
| You decide | Claude picks the best timing | |

**User's choice:** At execution time
**Notes:** None

---

## Capacity Projection UI

### Where should the capacity projection appear?

| Option | Description | Selected |
|--------|-------------|----------|
| Goal hero card | Add to GoalHeroCard alongside goal name, deadline, and progress bar | ✓ |
| Hub goals tree | Show inline in the hub goals tree next to each project | |
| Dedicated capacity view | New section or panel specifically for capacity data | |

**User's choice:** Goal hero card
**Notes:** None

### How should 'hours needed' be calculated when tasks lack time estimates?

| Option | Description | Selected |
|--------|-------------|----------|
| Default estimate + warning | Use 30min default for unestimated tasks. Show 'N hrs needed (X tasks unestimated)' | ✓ |
| Exclude unestimated tasks | Only count tasks with explicit estimates. May look misleadingly optimistic | |
| AI estimates from description | Use LLM to estimate task duration from title/description. Adds latency and cost | |

**User's choice:** Default estimate + warning
**Notes:** None

### What visual treatment for the capacity projection?

| Option | Description | Selected |
|--------|-------------|----------|
| Compact stat row | Single row: '5d left · 12h available · 18h needed' with color coding (green/amber/red) | ✓ |
| Mini chart | Small bar chart showing available vs needed hours by day | |
| You decide | Claude picks the best visual approach | |

**User's choice:** Compact stat row
**Notes:** None

---

## Scheduler Recommendations

### How should meeting-aware task suggestions reach the user?

| Option | Description | Selected |
|--------|-------------|----------|
| Briefing integration | Daily briefing recommends with meeting-aware sizing: 'Heavy meeting day — here are 3 quick tasks' | ✓ |
| Schedule view inline | Show suggested tasks directly in calendar/schedule view next to open blocks | |
| Both briefing + schedule | Briefing gives morning overview, schedule shows real-time suggestions | |

**User's choice:** Briefing integration
**Notes:** None

### Should the scheduler update recommendations mid-day?

| Option | Description | Selected |
|--------|-------------|----------|
| Morning snapshot only | Briefing runs once based on current calendar state. No mid-day updates | ✓ |
| Heartbeat-driven updates | Heartbeat re-evaluates when calendar changes and pushes notifications | |
| You decide | Claude picks the best approach | |

**User's choice:** Morning snapshot only
**Notes:** None

---

## Claude's Discretion

No areas deferred to Claude's discretion.

## Deferred Ideas

None — discussion stayed within phase scope.
