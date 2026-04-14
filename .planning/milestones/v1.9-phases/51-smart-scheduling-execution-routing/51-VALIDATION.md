---
phase: 51
slug: smart-scheduling-execution-routing
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-11
---

# Phase 51 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (frontend) + cargo test (Rust backend) |
| **Config file** | vitest.config.ts / Cargo.toml |
| **Quick run command** | `npx vitest run --reporter=verbose && cargo test -p element` |
| **Full suite command** | `npx vitest run --reporter=verbose && cargo test -p element` |
| **Estimated runtime** | ~45 seconds |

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
| 51-00-T1 | 00 | 1 | SCHED-01, SCHED-02, SCHED-03 | stub | `cd src-tauri && cargo test -p element -- --ignored compute_meeting_load determine_execution_tier filter_tasks capacity_projection 2>&1 \| tail -10` | W0 creates | pending |
| 51-00-T2 | 00 | 1 | SCHED-02, SCHED-03 | stub | `npx vitest run src/components/shared/__tests__/SchedulingBadges.test.tsx src/components/center/__tests__/GoalHeroCard.test.tsx --reporter=verbose 2>&1 \| tail -20` | W0 creates | pending |
| 51-01-T1 | 01 | 2 | SCHED-01 | unit (TDD) | `cd src-tauri && cargo test -p element compute_meeting_load -- --nocapture && cargo test -p element filter_tasks_for_available -- --nocapture` | W0 stubs | pending |
| 51-01-T2 | 01 | 2 | SCHED-02, SCHED-03 | unit (TDD) | `cd src-tauri && cargo test -p element determine_execution_tier -- --nocapture && cargo test -p element compute_capacity_projection -- --nocapture` | W0 stubs | pending |
| 51-02-T1 | 02 | 3 | SCHED-01, SCHED-02, SCHED-03 | integration | `cd src-tauri && cargo test -p element generate_schedule -- --nocapture 2>&1 \| tail -5 && cargo build 2>&1 \| tail -3` | exists | pending |
| 51-02-T2 | 02 | 3 | SCHED-01, SCHED-03 | build | `cd src-tauri && cargo build 2>&1 \| tail -3` | exists | pending |
| 51-02-T3 | 02 | 3 | SCHED-02 | build | `cd src-tauri && cargo build 2>&1 \| tail -3` | exists | pending |
| 51-03-T1 | 03 | 4 | SCHED-02, SCHED-03 | unit + type-check | `npx tsc --noEmit 2>&1 \| tail -5 && npx vitest run src/components/shared/__tests__/SchedulingBadges.test.tsx --reporter=verbose 2>&1 \| tail -15` | W0 stubs | pending |
| 51-03-T2 | 03 | 4 | SCHED-02, SCHED-03 | unit + type-check | `npx tsc --noEmit 2>&1 \| tail -5 && npx vitest run src/components/center/__tests__/GoalHeroCard.test.tsx --reporter=verbose 2>&1 \| tail -15` | W0 stubs | pending |
| 51-03-T3 | 03 | 4 | SCHED-02, SCHED-03 | checkpoint | `npx tsc --noEmit 2>&1 \| tail -3` | N/A (visual) | pending |

*Status: pending / green / red / flaky*

---

## Wave 0 Requirements

- [ ] Test stubs for meeting-aware scheduling (SCHED-01)
- [ ] Test stubs for auto-tier selection (SCHED-02)
- [ ] Test stubs for capacity projection UI (SCHED-03)

*Existing vitest infrastructure covers framework setup.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Heavy meeting day shows smaller tasks in briefing | SCHED-01 | Requires calendar integration + briefing render | 1. Add 5+ hours of meetings to test calendar 2. Check briefing shows only quick-fit tasks |
| Tier badge displays correctly on task card | SCHED-02 | Visual rendering | 1. Create task under goal with known complexity 2. Verify Quick/Medium/GSD badge appears |
| Capacity stat row color coding | SCHED-03 | Visual rendering | 1. Set goal with tight deadline 2. Verify amber/red color on capacity row |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
