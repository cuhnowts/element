---
status: issues_found
phase: 49-goal-oriented-briefing
depth: standard
files_reviewed: 16
findings:
  critical: 1
  warning: 5
  info: 4
  total: 10
reviewed_at: 2026-04-11
---

# Phase 49 Code Review: Goal-Oriented Briefing

## Summary

16 files reviewed across 3 Rust backend files and 13 TypeScript/React frontend files. One critical logic bug in the notification storm-cap code. Five warnings covering null-safety, key stability, missing error handling, and a type mismatch at the TS/Rust boundary. Four informational notes on style and minor robustness issues.

---

## Findings

### CR-1: Storm-cap overflow notification never fires

**File:** `src-tauri/src/heartbeat/mod.rs:107`
**Severity:** critical
**Description:** The overflow summary notification is guarded by `if new_count > 5`, but `new_count` is incremented unconditionally inside the same loop — including for the 6th, 7th, ... entries that were intentionally not given individual notifications. However, the individual notification block is `if new_count < 5` (strict), so the 5th risk (index 4) is also skipped: only risks 0–4 (indices 0–3) receive a notification — that is, only **4** notifications are created, not 5. Then after the loop `new_count` equals the total new risks. The overflow calculation `new_count - 5` is therefore wrong: it over-counts the "overflow" by 1. For example with 6 new risks, only 4 get individual notifications, `new_count == 6`, overflow is reported as 1, but the actual unnotified count is 2.

The root cause is using strict `< 5` for the cap while the comment and the test assert the cap is 5. Fix by using `<= 4` (or `< 5`) and changing the overflow guard/subtraction consistently, or switching to `if new_count < 5` with the count only incremented for actually-notified risks.

```rust
// Current (buggy):
if new_count < 5 {          // only notifies for new_count == 0,1,2,3 (4 items)
    create notification
}
update_risk_fingerprint
new_count += 1;
...
if new_count > 5 {          // overflow fires, but subtraction is off by 1
    let overflow = new_count - 5;
```

**Suggestion:** Change the guard to `if notified_count < 5` using a separate counter that only increments when a notification is actually created, and use `new_count - notified_count` for the overflow message.

---

### WR-1: Duplicate `goalName` key in `GoalSummaryDashboard` — collisions silently lose rows

**File:** `src/components/hub/GoalSummaryDashboard.tsx:33`
**Severity:** warning
**Description:** `GoalSummaryRow` elements use `key={goal.goalName}`. If two projects share the same goal name (which is user-controlled text, not a unique ID), React will silently drop one row and produce a key-collision warning. `BriefingGoal` has no `id` field.
**Suggestion:** Add an `id` field to `BriefingGoal` in `src/types/briefing.ts` (populated from `project_id` on the backend) and use it as the key, or use a composite `${goal.goalName}-${goal.projectName}` as a short-term fallback.

---

### WR-2: `DeadlineRiskBanner` uses `goalName` as map key — same collision risk

**File:** `src/components/hub/DeadlineRiskBanner.tsx:20`
**Severity:** warning
**Description:** `key={c.goalName}` in the conflicts list. A goal could theoretically appear twice in `conflicts` (e.g., two projects under the same goal, each with insufficient capacity). `DeadlineConflict` has no stable unique field.
**Suggestion:** Use a composite key such as `${c.goalName}-${c.hoursNeeded}` or add an `id`/`projectId` field to `DeadlineConflict`.

---

### WR-3: `compute_conflicts` passes `available_minutes_f64` derived from rounded hours — double-rounding error

**File:** `src-tauri/src/commands/manifest_commands.rs:214-215`
**Severity:** warning
**Description:** `time_context.available_hours` is already rounded to 1 decimal place (`(available_minutes as f64 / 60.0 * 10.0).round() / 10.0`). It is then multiplied back by 60 to get `available_minutes_f64` for `compute_conflicts`. This re-multiplication introduces a rounding error: e.g., 127 actual minutes → 2.1 hrs → 126.0 minutes used for conflict detection. For marginal cases (hours_needed just above hours_available) this can give a false positive conflict.

**Suggestion:** Pass the raw `available_minutes: i32` from `open_blocks` directly to `compute_conflicts` instead of routing through the rounded `available_hours` field.

---

### WR-4: `HubCenterPanel` — `onClick` on `<li>` without keyboard accessibility

**File:** `src/components/hub/HubCenterPanel.tsx:164`
**Severity:** warning
**Description:** The "Other Projects" list items use `onClick` but are plain `<li>` elements with no `role="button"`, `tabIndex`, or `onKeyDown` handler. Keyboard users cannot activate these items, and screen readers won't announce them as interactive.
**Suggestion:** Either use a `<button>` inside the `<li>`, or add `role="button"`, `tabIndex={0}`, and an `onKeyDown` handler that fires on Enter/Space.

---

### WR-5: `useBriefingStore` — `EMPTY_BRIEFING` constant is misleading; `null` exported as `BriefingJSON | null` type but never re-used

**File:** `src/stores/useBriefingStore.ts:11-12`
**Severity:** warning
**Description:** `EMPTY_BRIEFING` is typed as `BriefingJSON | null` and set to `null`, but is only used inside the store's own `requestBriefing` action. It is not exported (the `export {}` only covers the array constants). This is not a selector-stability risk (it's null), but the naming is misleading — callers checking `briefingData` will test for `null` directly anyway. The more substantive issue is that `EMPTY_GOALS` is imported in `HubCenterPanel` but `EMPTY_CARRYOVER` and `EMPTY_CONFLICTS` are exported but never imported anywhere, suggesting dead exports.
**Suggestion:** Remove `EMPTY_CARRYOVER` and `EMPTY_CONFLICTS` exports if they are unused, or wire them into the component to enforce the selector-stability pattern consistently.

---

### IR-1: `scoring.rs` — `workday_minutes` division by zero if config produces zero

**File:** `src-tauri/src/models/scoring.rs:289`
**Severity:** info
**Description:** `busy_score` is computed as `committed_minutes / workday_minutes`. If a user misconfigures work hours so that start == end, `workday_minutes` is 0, causing a division-by-zero. The result is `f64::NAN` or `f64::INFINITY`, which will serialize to JSON `null` in serde, potentially confusing the frontend.
**Suggestion:** Guard with `if workday_minutes == 0 { 0.0 } else { ... }` before the division, or clamp after: the existing `.clamp(0.0, 1.0)` does not protect against NaN/Infinity.

---

### IR-2: `manifest_commands.rs` — LLM output injected into `briefing-data` event without sanitisation

**File:** `src-tauri/src/commands/manifest_commands.rs:269-290`
**Severity:** info
**Description:** The LLM response (`summary`, `blockers`, `deadlines`, `wins`, project `name`) is parsed from JSON and emitted as-is to the frontend. While these strings are rendered as text content (no `dangerouslySetInnerHTML`), if a future developer adds rich-text rendering, the un-sanitised LLM content could introduce XSS. This is low risk in the current codebase but worth noting for the threat model.
**Suggestion:** Document in a comment that LLM-sourced fields must remain plain-text rendered. Consider a note in the `BriefingJSON` type definition flagging which fields come from the LLM vs. structured data.

---

### IR-3: `GoalSummaryRow` — `getDaysColor` uses `text-destructive-foreground` for overdue, which is a background-contrast colour

**File:** `src/components/hub/GoalSummaryRow.tsx:14`
**Severity:** info
**Description:** `text-destructive-foreground` is intended for text _on top of_ a destructive background (e.g., badge label colour). Using it as standalone text colour on a neutral background may render as nearly invisible white text on a light theme or an unexpected colour on a dark theme. The overdue state should likely use `text-destructive` instead.
**Suggestion:** Change `"text-destructive-foreground"` to `"text-destructive"` for the overdue days label in `getDaysColor`.

---

### IR-4: `HubCenterPanel.test.tsx` — all `initial load`, `unified interface`, `briefing generation`, and `back to top` describes are fully `.todo` — no real coverage

**File:** `src/components/hub/__tests__/HubCenterPanel.test.tsx:95-116`
**Severity:** info
**Description:** 11 of 15 test cases are `.todo` stubs. The Phase 49 tests focus on the layout ordering but leave the core interaction flows (briefing trigger, loading state, error state, scroll) unverified.
**Suggestion:** At minimum, implement the `briefingStatus === "loading"` skeleton test and the error display test, as these are straightforward store-state tests with no async complexity. The `.todo` pattern is appropriate for deferred work but these two are low-effort and high-value for regression protection.
