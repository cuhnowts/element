---
phase: 47
slug: goal-model-foundation
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-04-10
---

# Phase 47 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 3.x + React Testing Library |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run --reporter=verbose`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 00-T1 | 47-00 | 1 | GOAL-01/02 | stubs | `npx vitest run src/lib/__tests__/progress.test.ts src/lib/__tests__/date-utils.test.ts` | Created by W0 | pending |
| 00-T2 | 47-00 | 1 | GOAL-01/03 | stubs | `npx vitest run src/components/shared/__tests__/DeadlineChip.test.tsx src/components/hub/__tests__/CatchUpBanner.test.tsx src/components/hub/__tests__/CatchUpDialog.test.tsx` | Created by W0 | pending |
| 01-T1 | 47-01 | 2 | GOAL-01/02/03 | compile | `cargo build --manifest-path src-tauri/Cargo.toml` | n/a (Rust) | pending |
| 01-T2 | 47-01 | 2 | GOAL-01/02 | unit | `npx vitest run src/lib/__tests__/progress.test.ts src/lib/__tests__/date-utils.test.ts` | W0 dep | pending |
| 02-T1 | 47-02 | 3 | GOAL-01/02 | unit | `npx vitest run src/components/shared/__tests__/DeadlineChip.test.tsx src/components/center/__tests__/GoalHeroCard.test.tsx` | W0 dep + existing | pending |
| 02-T2 | 47-02 | 3 | GOAL-02 | unit | `npx vitest run src/components/hub/__tests__/GoalsTreeNode.test.tsx src/components/hub/__tests__/GoalsTreePanel.test.tsx` | existing | pending |
| 03-T1 | 47-03 | 3 | GOAL-03 | compile | `npx tsc --noEmit` | n/a | pending |
| 03-T2 | 47-03 | 3 | GOAL-03 | unit | `npx vitest run src/components/hub/__tests__/CatchUpBanner.test.tsx src/components/hub/__tests__/CatchUpDialog.test.tsx` | W0 dep | pending |

*Status: pending / green / red / flaky*

---

## Wave 0 Requirements

Plan 47-00 creates all test stubs:

- [ ] `src/lib/__tests__/progress.test.ts` -- covers GOAL-02 (active phase + progress computation)
- [ ] `src/lib/__tests__/date-utils.test.ts` -- covers GOAL-01 (deadline urgency with 3-day threshold)
- [ ] `src/components/shared/__tests__/DeadlineChip.test.tsx` -- covers GOAL-01 (deadline interaction)
- [ ] `src/components/hub/__tests__/CatchUpBanner.test.tsx` -- covers GOAL-03 (banner appearance)
- [ ] `src/components/hub/__tests__/CatchUpDialog.test.tsx` -- covers GOAL-03 (dialog actions)

Existing test files (already have stubs, will be extended):
- `src/components/center/__tests__/GoalHeroCard.test.tsx` -- covers GOAL-02 (progress bar)
- `src/components/hub/__tests__/GoalsTreeNode.test.tsx` -- covers GOAL-02 (percentage display)

*Existing vitest infrastructure covers framework needs.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Calendar popover opens on deadline click | GOAL-01 | Browser interaction | Click deadline area on goal hero card, verify popover appears with calendar |
| Progress bar renders correct width | GOAL-02 | Visual rendering | Complete 2/4 tasks, verify bar shows ~50% fill |
| Catch-up banner appears after absence | GOAL-03 | Time-dependent state | Set tasks overdue, reopen app, verify banner appears |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (Plan 47-00)
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter (set, pending W0 execution)

**Approval:** pending (Wave 0 execution)
