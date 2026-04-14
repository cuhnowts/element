---
phase: 48
slug: simplified-project-view
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-10
---

# Phase 48 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.1.0 + @testing-library/react |
| **Config file** | vitest.config.ts |
| **Quick run command** | `npx vitest run --reporter=verbose src/components/center/__tests__/ProjectDetail.test.tsx src/components/center/__tests__/GoalHeroCard.test.tsx src/components/center/__tests__/FlatTaskList.test.tsx` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose src/components/center/__tests__/ProjectDetail.test.tsx src/components/center/__tests__/GoalHeroCard.test.tsx src/components/center/__tests__/FlatTaskList.test.tsx`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 48-01-01 | 01 | 1 | VIEW-01 | unit | `npx vitest run src/components/center/__tests__/ProjectDetail.test.tsx -t "findActivePhase"` | ❌ W0 | ⬜ pending |
| 48-01-02 | 01 | 1 | VIEW-01 | unit | `npx vitest run src/components/center/__tests__/ProjectDetail.test.tsx -t "sortTasksForFlatList"` | ❌ W0 | ⬜ pending |
| 48-01-03 | 01 | 1 | VIEW-01 | unit | `npx vitest run src/components/center/__tests__/GoalHeroCard.test.tsx -t "deadlineDisplay"` | ❌ W0 | ⬜ pending |
| 48-02-01 | 02 | 1 | VIEW-01 | unit | `npx vitest run src/components/center/__tests__/GoalHeroCard.test.tsx -t "progress"` | ❌ W0 | ⬜ pending |
| 48-03-01 | 03 | 1 | VIEW-01 | unit | `npx vitest run src/components/center/__tests__/FlatTaskList.test.tsx` | ❌ W0 | ⬜ pending |
| 48-03-02 | 03 | 1 | VIEW-01 | unit | `npx vitest run src/components/center/__tests__/FlatTaskList.test.tsx -t "strikethrough"` | ❌ W0 | ⬜ pending |
| 48-04-01 | 04 | 2 | VIEW-02 | unit | `npx vitest run src/components/center/__tests__/ProjectDetail.test.tsx -t "Technical Details"` | ❌ W0 | ⬜ pending |
| 48-04-02 | 04 | 2 | VIEW-01 | unit | `npx vitest run src/components/center/__tests__/ProjectDetail.test.tsx -t "auto-advance"` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/components/center/__tests__/FlatTaskList.test.tsx` — stubs for FlatTaskList + SimplifiedTaskRow tests
- [ ] Tests for `findActivePhase` and `sortTasksForFlatList` pure functions in ProjectDetail.test.tsx
- [ ] Tests for `deadlineDisplay` in GoalHeroCard.test.tsx
- [ ] Update existing ProjectDetail tests to account for layout restructuring

*Existing test infrastructure (Vitest + RTL) covers framework needs.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Priority dot visual color | VIEW-01 | CSS class visual verification | Inspect rendered SimplifiedTaskRow, verify urgent=red, high=orange, medium=amber dots |
| Deadline urgency coloring | VIEW-01 | CSS class visual verification | Set deadline to past/tomorrow/future, verify red/amber/muted text colors |
| Technical Details accordion animation | VIEW-02 | Animation visual verification | Click accordion trigger, verify smooth expand/collapse |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
