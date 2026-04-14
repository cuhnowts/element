---
phase: 50-conversational-briefing
plan: 01
subsystem: briefing-stores-and-prompt
tags: [stores, system-prompt, briefing, zustand, tdd]
dependency_graph:
  requires: []
  provides: [briefing-collapse-state, pending-input-state, briefing-system-prompt]
  affects: [HubChat, HubCenterPanel, PinnedBriefingCard, BriefingChips]
tech_stack:
  added: []
  patterns: [zustand-state-extension, optional-parameter-extension, tdd-red-green]
key_files:
  created:
    - src/stores/__tests__/useBriefingStore.test.ts
  modified:
    - src/stores/useBriefingStore.ts
    - src/stores/useHubChatStore.ts
    - src/types/chat.ts
    - src/components/hub/buildSystemPrompt.ts
    - src/components/hub/__tests__/buildSystemPrompt.test.ts
decisions:
  - "refreshBriefingData uses invoke('get_cached_briefing') for lightweight re-query, not full LLM re-briefing"
  - "briefingData parameter is optional with null union for backward compatibility"
  - "formatBriefingContext is internal (not exported) to keep API surface minimal"
metrics:
  duration: 5m
  completed: "2026-04-11T22:06:17Z"
  tasks_completed: 2
  tasks_total: 2
  test_count: 22
  test_pass: 22
---

# Phase 50 Plan 01: Store & Prompt Foundations Summary

Zustand stores extended with collapse/pendingInput state and buildSystemPrompt extended with optional BriefingJSON injection for executive assistant tone.

## What Was Done

### Task 1: Store Extensions (TDD)
- Added `isCollapsed` / `toggleCollapse` to `useBriefingStore` for briefing card collapse state (D-01)
- Added `refreshBriefingData` action that calls `invoke("get_cached_briefing")` for lightweight backend re-query without triggering a full LLM briefing cycle (D-08)
- Added `pendingInput` / `setPendingInput` to `useHubChatStore` for chat input injection from chips and suggested prompts (D-04, D-09, D-10)
- Updated `HubChatState` type in `src/types/chat.ts` with new fields
- Updated `clearChat` to reset `pendingInput`
- 8 new tests covering all new state fields and actions

### Task 2: buildSystemPrompt BriefingJSON Injection (TDD)
- Extended `buildSystemPrompt` signature with optional `briefingData?: BriefingJSON | null` parameter
- Added internal `formatBriefingContext` helper that structures project data with tags, blockers, deadlines, wins
- Injected "Today's Briefing Context" section between project status and actions sections
- Included executive assistant tone instruction (D-05, D-11)
- Backward compatible: existing callers without briefingData parameter continue to work unchanged
- 7 new tests covering undefined, null, and valid briefingData scenarios

## Commits

| Hash | Message |
|------|---------|
| ba410d0 | test(50-01): add failing tests for briefing store collapse, pendingInput, and refreshBriefingData |
| 916001b | feat(50-01): extend stores with collapse, pendingInput, and refreshBriefingData state |
| 40cc5df | test(50-01): add failing tests for buildSystemPrompt briefingData injection |
| b6bc417 | feat(50-01): extend buildSystemPrompt with BriefingJSON injection |

## Verification

- `npx vitest run src/stores/__tests__/useBriefingStore.test.ts` -- 8/8 pass
- `npx vitest run src/components/hub/__tests__/buildSystemPrompt.test.ts` -- 14/14 pass
- `npx vitest run src/stores/__tests__/useHubChatStore.test.ts` -- 13/13 pass (no regressions)
- Full suite: 480 pass, 1 pre-existing failure (HubChat dispatch test), 5 pre-existing mcp-server import failures

## Deviations from Plan

None -- plan executed exactly as written.

## Known Stubs

None -- all new state fields are functional with real implementations.

## Self-Check: PASSED

All 6 key files exist. All 4 commit hashes verified.
