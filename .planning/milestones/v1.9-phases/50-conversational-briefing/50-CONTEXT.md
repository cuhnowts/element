# Phase 50: Conversational Briefing - Context

**Gathered:** 2026-04-10
**Status:** Ready for planning

<domain>
## Phase Boundary

The daily briefing becomes an interactive dialogue rather than a static report. After the initial briefing renders, users can ask follow-up questions, push back on recommendations, and reshape their day plan through conversation. The AI adapts recommendations based on user responses within the session.

This phase does NOT add: new briefing content types (Phase 49 handles goal-oriented content), cross-day memory persistence (plugin concern), new scheduling algorithms (Phase 51), or new calendar features.

</domain>

<decisions>
## Implementation Decisions

### Briefing-to-Chat Transition
- **D-01:** Briefing content appears as a collapsible sticky pinned card at the top of the hub chat area. Chat conversation flows below it. The briefing is NOT a chat message — it's a separate visual element that updates in place when refreshed.
- **D-02:** Briefing auto-generates on the first hub visit of the day. Result is cached so it persists across hub navigation. Refreshable on demand (manual button) or by user-configured schedule.
- **D-03:** When briefing refreshes, the pinned card updates in place. The conversation thread below is preserved — it doesn't reset.
- **D-04:** Reuse the existing `useHubChatStore` for the conversation thread. Briefing conversation IS the hub chat. All existing tool use, action dispatch, and plugin skills work naturally in this context.

### Conversation Context
- **D-05:** Structured BriefingJSON data (goals, deadlines, tasks, schedule blocks, carryover) injected into the system prompt via `buildSystemPrompt.ts`. Every chat reply is briefing-aware with precise structured data, not just the rendered text.
- **D-06:** Memory is session-only within Phase 50 scope. The chat thread itself provides in-session memory (20-turn cap via existing store). Cross-session preference persistence is a plugin concern — not hardcoded here.

### Recommendation Reshaping
- **D-07:** When user pushes back on recommendations, AI uses existing hub chat tools (reschedule_day, work block CRUD, task actions via ACTION_REGISTRY) to make real schedule changes. ScheduleChangeCard and ActionConfirmCard already handle confirmation UX.
- **D-08:** The pinned briefing card updates to reflect current state after schedule mutations. Implementation: re-render from store/DB on mutation (lightweight re-query), NOT a full LLM re-briefing call. The LLM briefing is only for initial generation and manual refresh.

### Interaction Patterns
- **D-09:** Quick-reply action chips on briefing items (e.g., "Defer", "Focus on this", "Tell me more"). Clicking a chip injects a pre-formed message into the chat input. Builds on existing ActionChipBar pattern.
- **D-10:** Contextual suggested prompts shown below the briefing when no conversation exists yet (2-3 prompts based on briefing content, e.g., "Reschedule my afternoon", "What's most urgent?", "Skip carryover tasks"). Disappear after the first user message.
- **D-11:** Executive assistant tone — professional, concise, proactive. The AI states priorities directly and makes specific recommendations. Not casual/chatty.

### Claude's Discretion
- Exact chip labels and suggested prompt text — generate from briefing content dynamically
- Collapsed briefing summary format (one-line representation when collapsed)
- Animation/transition for briefing collapse/expand
- How the system prompt structures the BriefingJSON injection (format within buildSystemPrompt.ts)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Briefing System
- `src/stores/useBriefingStore.ts` — Briefing state management (BriefingJSON, status, caching)
- `src/hooks/useBriefingStream.ts` — Tauri event listeners for briefing data/complete/error
- `src/components/hub/BriefingContent.tsx` — Current static briefing renderer (to be replaced/refactored)
- `src/components/hub/BriefingSummaryCard.tsx` — Briefing summary card component
- `src/components/hub/BriefingGreeting.tsx` — Greeting component
- `src/components/hub/BriefingProjectCard.tsx` — Per-project briefing card
- `src/types/briefing.ts` — BriefingJSON type definition

### Hub Chat System
- `src/stores/useHubChatStore.ts` — Chat state (messages, streaming, 20-turn cap)
- `src/hooks/useHubChatStream.ts` — Tauri event listeners for chat streaming
- `src/components/hub/HubChat.tsx` — Chat component with tool use, action dispatch, plugin skills
- `src/components/hub/buildSystemPrompt.ts` — Dynamic system prompt generation (injection point for briefing data)
- `src/lib/actionRegistry.ts` — Action registry for chat tool dispatch
- `src/lib/pluginToolRegistry.ts` — Plugin tool registry for chat

### Hub Layout
- `src/components/hub/HubCenterPanel.tsx` — Parent component rendering briefing + chat (primary refactor target)
- `src/components/hub/ActionChipBar.tsx` — Existing action chip pattern (reuse for briefing chips)
- `src/components/hub/ScheduleChangeCard.tsx` — Schedule change confirmation UX
- `src/components/hub/ActionConfirmCard.tsx` — Action confirmation card

### Scheduling Tools
- `src/lib/tauri-commands.ts` — Tauri command bindings (hubChatSend, hubChatStop, etc.)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `useHubChatStore` — Full chat state management with streaming, tool use parsing, 20-turn cap. Reuse directly for briefing conversation.
- `ActionChipBar` — Action chip bar component. Extend pattern for briefing quick-reply chips.
- `ScheduleChangeCard` / `ActionConfirmCard` — Confirmation UX for schedule changes and actions. Already wired into HubChat.
- `buildSystemPrompt.ts` — Dynamic system prompt from action registry + plugin tools. Extend to inject BriefingJSON.
- `useBriefingStore` — BriefingJSON data, status tracking, caching guard. Extend with collapsible state and re-query trigger.
- `JumpToTop` component — Exists for scroll-back. May complement collapsible briefing.

### Established Patterns
- Zustand stores with stable selectors (never return new object refs — use constants or useMemo)
- Tauri event-based streaming (listen for chunks, finalize on complete, handle errors)
- Tool use parsing in HubChat (JSON tool_use format + CLI ACTION: format)
- Action dispatch with confirmation flow (useActionDispatch hook)

### Integration Points
- `HubCenterPanel.tsx` — Primary refactor target. Currently renders BriefingGreeting, BriefingProjectCard, BriefingSummaryCard, and HubChat as siblings. Needs restructuring to pinned briefing + chat layout.
- `buildSystemPrompt.ts` — Injection point for BriefingJSON structured data into system prompt.
- `useBriefingStore` — Needs collapsible state, auto-trigger on first visit, and mutation-driven re-render.

</code_context>

<specifics>
## Specific Ideas

- Briefing as collapsible sticky: always at top, collapses to one-line summary, chat scrolls below
- Auto-generate on first hub visit of the day with caching — similar to current `lastRefreshedAt` pattern but with day-level granularity
- Quick-reply chips injecting pre-formed messages into chat input (not auto-sending)
- Contextual suggested prompts that disappear after first user message
- Schedule mutations trigger lightweight store re-render, not full LLM re-call

</specifics>

<deferred>
## Deferred Ideas

- Cross-session preference memory — belongs to memory plugin system, not hardcoded
- User-configured briefing refresh schedule — may need a settings UI or cron-like configuration (could be Phase 51 or backlog)

</deferred>

---

*Phase: 50-conversational-briefing*
*Context gathered: 2026-04-10*
