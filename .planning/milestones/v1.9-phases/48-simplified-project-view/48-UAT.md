---
status: testing
phase: 48-simplified-project-view
source: [48-01-SUMMARY.md, 48-02-SUMMARY.md]
started: 2026-04-12T00:00:00Z
updated: 2026-04-12T00:00:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Goal-First Project Layout
expected: Opening a project shows GoalHeroCard at top with progress bar, task fraction (N/M), and deadline urgency text. Below that is a flat task list sorted by priority/date. Phase tree is hidden inside a "Technical Details" accordion.
result: issue
reported: "There are unassigned tasks, but they arent populating here. Break down goal and + add task manually does not work"
severity: major

### 2. Flat Task List Rendering
expected: Tasks show with a status icon, title, and priority dot (red=urgent, orange=high, amber=medium, hidden=low). Clicking a task navigates to task detail. Empty state shows bot icon with "Break down goal" CTA.
result: pass

### 3. Deadline Urgency Text
expected: Below the progress bar, deadline text shows with color coding — normal (muted) when far out, amber when within 3 days, red when overdue.
result: pass

## Summary

total: 3
passed: 2
issues: 1
pending: 0
skipped: 0
blocked: 0

## Gaps

- truth: "Opening a project shows flat task list populated with project tasks, Break down goal and Add task manually CTAs work"
  status: failed
  reason: "User reported: There are unassigned tasks, but they arent populating here. Break down goal and + add task manually does not work"
  severity: major
  test: 1
  artifacts: []
  missing: []
