# Phase 49: Goal-Oriented Briefing - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-10
**Phase:** 49-goal-oriented-briefing
**Areas discussed:** Briefing structure, Carryover presentation, Conflict warnings, Available time display

---

## Briefing Structure

### Q1: How should the briefing be organized around goals?

| Option | Description | Selected |
|--------|-------------|----------|
| Goal-first cards | Each card is a goal (not a project). Shows goal name, deadline, progress bar, and relevant tasks/blockers underneath. Projects without active goals get a compact 'other projects' section. | |
| Hybrid: goal summary + project cards | Top section summarizes goals and deadlines. Below that, keep existing project cards but enrich them with goal context (goal name + progress shown on each card). | ✓ |
| You decide | Claude picks the best approach based on existing patterns and v1.9 vision | |

**User's choice:** Hybrid: goal summary + project cards
**Notes:** User selected the preview showing a goals dashboard header followed by enriched project cards with goal/progress info.

### Q2: Should the goal summary section include available time context?

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, inline | Goal summary shows time awareness right there: meeting count + available hours. Ties goals directly to capacity. | ✓ |
| Separate section | Available time is its own section, not mixed into the goal list | |
| Just in the LLM summary text | The AI weaves time awareness into its summary naturally, no explicit numbers section | |

**User's choice:** Yes, inline
**Notes:** Selected preview showing "3 meetings today - ~4.5 hrs available" above goal list.

---

## Carryover Presentation

### Q3: How should yesterday's unfinished tasks appear in the briefing?

| Option | Description | Selected |
|--------|-------------|----------|
| Top banner | Carryover tasks appear as a prominent section at the very top of the briefing, before goals. Makes them unmissable. | ✓ |
| Inside goal cards | Carryover tasks shown within their respective goal/project cards, marked with a 'carried over' badge. | |
| LLM decides placement | Include carryover data in the LLM input, let the AI decide how prominently to surface them. | |

**User's choice:** Top banner
**Notes:** Selected preview showing "Carried Over" section with task list above Goals Dashboard.

### Q4: How far back should carryover look for unfinished scheduled tasks?

| Option | Description | Selected |
|--------|-------------|----------|
| Yesterday only | Only tasks scheduled for yesterday that weren't completed. Clean and focused — older stuff handled by catch-up flow (Phase 47 GOAL-03). | ✓ |
| Last 3 days | Looks back 3 days. Catches weekend gaps but may surface stale items. | |
| Since last briefing | Looks back to whenever user last viewed a briefing. Adapts to irregular usage. | |

**User's choice:** Yesterday only
**Notes:** None.

---

## Conflict Warnings

### Q5: How should meeting-vs-deadline conflict warnings appear?

| Option | Description | Selected |
|--------|-------------|----------|
| Alert banner below goals | A distinct warning section between the goal summary and project cards. Only appears when conflicts exist. | ✓ |
| Inline on goal summary | The goal line itself gets a warning icon and color change when conflicted. | |
| In LLM summary text only | The AI mentions conflicts in its natural language summary. No structured warning UI. | |

**User's choice:** Alert banner below goals
**Notes:** Selected preview showing "Deadline Risk" card with hours-needed-vs-available comparison.

### Q6: What should trigger a deadline conflict warning?

| Option | Description | Selected |
|--------|-------------|----------|
| Available time < estimated remaining work | Compare available hours today vs estimated hours needed for goals due within 3 days. Uses estimated_minutes on tasks and busy_score. | ✓ |
| Busy score > 0.8 and deadline within 3 days | Simpler threshold: just checks if the day is packed AND a deadline is close. | |
| You decide | Claude picks a reasonable threshold based on available data | |

**User's choice:** Available time < estimated remaining work
**Notes:** None.

---

## Available Time Display

### Q7: How should available time be calculated?

| Option | Description | Selected |
|--------|-------------|----------|
| 8hr workday minus meetings | Available = 8 hours minus calendar event durations. Simple, already computed in scoring.rs. | |
| Configurable workday hours | Let user set their workday length in settings. More accurate for non-standard schedules. | ✓ |
| Calendar-based (start to end) | Infer workday from first-to-last calendar event, then subtract meetings. | |

**User's choice:** Configurable workday hours
**Notes:** User chose configurability over the simpler hardcoded 8-hour approach.

---

## Claude's Discretion

- LLM summary text tone and additional context weaving
- Project card ordering within the briefing
- Conflict warning message wording
- Whether to show "wins" section when empty

## Deferred Ideas

None — discussion stayed within phase scope.
