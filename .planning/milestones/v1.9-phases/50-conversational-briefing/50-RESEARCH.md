# Phase 50: Conversational Briefing - Research

**Researched:** 2026-04-11
**Domain:** Interactive chat UX, system prompt injection, collapsible card layout, Zustand state management
**Confidence:** HIGH

## Summary

Phase 50 converts the static daily briefing into an interactive dialogue. The existing infrastructure is remarkably well-suited: `useHubChatStore` already handles multi-turn chat with streaming, tool use, and a 20-turn cap; `useBriefingStore` already manages BriefingJSON data and caching; `buildSystemPrompt.ts` is the exact injection point for structured briefing context; and `ActionChipBar` provides the chip pattern for quick-reply actions.

The primary work is (1) restructuring `HubCenterPanel.tsx` to render a collapsible pinned briefing card above the chat thread, (2) extending `buildSystemPrompt.ts` to inject BriefingJSON as structured data, (3) adding quick-reply chips and contextual suggested prompts that feed into the existing chat input, and (4) wiring briefing card re-render on schedule mutations. No new stores, no new Tauri commands, no new streaming infrastructure needed -- this phase is a layout refactor plus system prompt extension on top of well-tested primitives.

**Primary recommendation:** Refactor `HubCenterPanel.tsx` into a pinned-briefing-above-chat layout, extend `buildSystemPrompt.ts` with BriefingJSON injection, and add chip/prompt components that inject text into the existing hub chat input. Keep all conversation logic in `useHubChatStore` unchanged.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- D-01: Briefing content appears as collapsible sticky pinned card at top of hub chat area. Chat flows below. Briefing is NOT a chat message -- separate visual element that updates in place.
- D-02: Briefing auto-generates on first hub visit of the day. Result cached, persists across hub navigation. Refreshable on demand or by schedule.
- D-03: When briefing refreshes, pinned card updates in place. Conversation thread below preserved.
- D-04: Reuse existing `useHubChatStore` for conversation. Briefing conversation IS the hub chat. All tool use, action dispatch, plugin skills work naturally.
- D-05: Structured BriefingJSON data injected into system prompt via `buildSystemPrompt.ts`. Every chat reply is briefing-aware.
- D-06: Memory is session-only. Chat thread provides in-session memory (20-turn cap). Cross-session persistence is plugin concern.
- D-07: Push-back uses existing hub chat tools (reschedule_day, work block CRUD, task actions via ACTION_REGISTRY). ScheduleChangeCard and ActionConfirmCard handle confirmation UX.
- D-08: Pinned briefing card updates to reflect state after schedule mutations via store/DB re-query, NOT full LLM re-briefing.
- D-09: Quick-reply action chips on briefing items. Clicking injects pre-formed message into chat input. Builds on ActionChipBar pattern.
- D-10: Contextual suggested prompts below briefing when no conversation exists (2-3 prompts from briefing content). Disappear after first user message.
- D-11: Executive assistant tone -- professional, concise, proactive.

### Claude's Discretion
- Exact chip labels and suggested prompt text -- generate from briefing content dynamically
- Collapsed briefing summary format (one-line representation)
- Animation/transition for briefing collapse/expand
- How the system prompt structures the BriefingJSON injection

### Deferred Ideas (OUT OF SCOPE)
- Cross-session preference memory -- plugin system concern
- User-configured briefing refresh schedule -- may need settings UI, could be Phase 51 or backlog
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| BRIEF-05 | Daily briefing is conversational -- AI discusses the day, learns user preferences, and makes personalized recommendations | Achieved by: (1) collapsible pinned briefing card + chat layout in HubCenterPanel, (2) BriefingJSON injection into buildSystemPrompt, (3) quick-reply chips + suggested prompts for interaction affordances, (4) existing tool use for real schedule changes |
</phase_requirements>

## Standard Stack

### Core (already in project)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| zustand | existing | State for briefing collapse, chat messages, briefing data | Already used for all stores; stable selector pattern enforced |
| react | existing | Component rendering, hooks | Project framework |
| lucide-react | existing | Icons for collapse/expand, chips | Project icon library |
| react-markdown + remark-gfm | existing | Markdown rendering in chat messages | Already used in HubChat |

### Supporting (already in project)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @tauri-apps/api | existing | Tauri IPC (invoke, listen) | Briefing generation, chat send |
| tailwindcss | existing | Styling for pinned card, chips, transitions | All component styling |

### Alternatives Considered
None -- all decisions lock to existing infrastructure. No new libraries needed.

## Architecture Patterns

### Current Layout (HubCenterPanel.tsx)
```
HubCenterPanel
  - Fixed: BriefingGreeting + ActionChipBar
  - Scrollable:
    - Briefing cards (BriefingSummaryCard, BriefingProjectCard[])
    - HubChat (below)
```

### Target Layout (Phase 50)
```
HubCenterPanel
  - Fixed: BriefingGreeting (keep)
  - Pinned (sticky top of scroll area):
    - PinnedBriefingCard (collapsible)
      - Expanded: BriefingSummaryCard + BriefingProjectCard[]
      - Collapsed: one-line summary
      - Quick-reply chips per briefing item
      - Refresh button
  - Scrollable (below pinned):
    - SuggestedPrompts (2-3 contextual, disappear after first message)
    - HubChat (unchanged component, just repositioned)
```

### Pattern 1: Collapsible Pinned Briefing Card
**What:** A sticky card at top of scroll area that holds all briefing content, with expand/collapse toggle. Uses `sticky top-0 z-10` CSS positioning within the scrollable container.
**When to use:** Always -- this is the core layout change.
**Implementation approach:**
```typescript
// New state in useBriefingStore
interface BriefingState {
  // ... existing fields ...
  isCollapsed: boolean;
  toggleCollapse: () => void;
}

// Collapsed summary: derive from briefingData
function getCollapsedSummary(data: BriefingJSON): string {
  const projectCount = data.projects.length;
  const urgent = data.projects.filter(p => 
    p.tags.includes('overdue') || p.tags.includes('approaching-deadline')
  ).length;
  return urgent > 0 
    ? `${projectCount} projects, ${urgent} need attention`
    : `${projectCount} projects on track`;
}
```

### Pattern 2: BriefingJSON System Prompt Injection
**What:** Extend `buildSystemPrompt.ts` to accept BriefingJSON and serialize it into the system prompt so every chat message is briefing-aware.
**When to use:** Every chat message send when briefing data is available.
**Implementation approach:**
```typescript
// Extended signature
export function buildSystemPrompt(
  manifest: string,
  builtinActions: ActionDefinition[],
  pluginTools: PluginToolDefinition[],
  briefingData?: BriefingJSON | null, // NEW parameter
): string {
  // ... existing prompt ...
  
  // Inject briefing context when available
  const briefingSection = briefingData 
    ? formatBriefingContext(briefingData)
    : '';
    
  return `${SYSTEM_PREAMBLE}
## Current Project Status
${manifest || "(No projects yet)"}
${briefingSection}
## Taking Actions
...`;
}

function formatBriefingContext(data: BriefingJSON): string {
  return `## Today's Briefing Context

The user has received their daily briefing. Below is the structured data. Use this to make specific, informed recommendations. Reference project names and deadlines precisely.

Summary: ${data.summary}

Projects:
${data.projects.map(p => `- ${p.name} [${p.tags.join(', ')}]
  Blockers: ${p.blockers.length ? p.blockers.join('; ') : 'none'}
  Deadlines: ${p.deadlines.length ? p.deadlines.join('; ') : 'none'}
  Wins: ${p.wins.length ? p.wins.join('; ') : 'none'}`).join('\n')}

**Tone:** Be a proactive executive assistant. State priorities directly. Make specific recommendations. Don't hedge or be chatty.`;
}
```

### Pattern 3: Quick-Reply Chips
**What:** Action chips rendered on briefing items that inject pre-formed text into the chat input. NOT auto-sending -- user sees the text and can edit before sending.
**When to use:** On each BriefingProjectCard when briefing is expanded.
**Implementation approach:**
```typescript
// Chip click handler injects into input, doesn't send
interface BriefingChipProps {
  label: string;
  prompt: string;
  onInject: (text: string) => void;
}

// Generate chips from briefing project data
function generateChips(project: BriefingProject): { label: string; prompt: string }[] {
  const chips: { label: string; prompt: string }[] = [];
  if (project.tags.includes('overdue') || project.tags.includes('blocked')) {
    chips.push({ label: 'What should I do?', prompt: `What should I do about ${project.name}?` });
  }
  chips.push({ label: 'Focus on this', prompt: `I want to focus on ${project.name} today` });
  chips.push({ label: 'Defer', prompt: `Defer ${project.name} tasks to tomorrow` });
  return chips;
}
```

### Pattern 4: Suggested Prompts
**What:** 2-3 contextual prompts shown below pinned briefing when no conversation exists. Disappear after first user message.
**When to use:** When `messages.length === 0` and briefingData is present.
**Implementation approach:**
```typescript
// Derive from briefing content
function generateSuggestedPrompts(data: BriefingJSON): string[] {
  const prompts: string[] = [];
  const hasUrgent = data.projects.some(p => 
    p.tags.includes('overdue') || p.tags.includes('approaching-deadline')
  );
  if (hasUrgent) prompts.push("What's most urgent today?");
  prompts.push("Reschedule my afternoon");
  if (data.projects.some(p => p.blockers.length > 0)) {
    prompts.push("Help me unblock stalled projects");
  }
  return prompts.slice(0, 3);
}
```

### Pattern 5: Mutation-Driven Briefing Re-render
**What:** After schedule mutations (via tool dispatch in chat), the pinned briefing card re-renders from fresh store/DB data. NOT a full LLM re-briefing call.
**When to use:** After any schedule-mutating action completes.
**Implementation approach:**
```typescript
// After action dispatch succeeds, re-fetch briefing data
// The briefing cards already render from useBriefingStore.briefingData
// We just need to re-query the underlying data

// Option A: Re-invoke the Tauri command that produces BriefingJSON (lightweight, no LLM)
// Option B: If BriefingJSON is derived from project/task state, just let Zustand reactivity handle it

// Per D-08: lightweight re-query, not full LLM re-briefing
async function refreshBriefingData() {
  try {
    const data = await invoke<string>("get_cached_briefing");
    // Or derive from updated task/schedule stores
    useBriefingStore.getState().setBriefingData(JSON.parse(data));
  } catch {
    // Non-critical -- briefing may be slightly stale
  }
}
```

### Anti-Patterns to Avoid
- **Creating a new store for briefing conversation:** The chat IS the hub chat. D-04 explicitly says reuse `useHubChatStore`.
- **Making briefing a chat message:** The briefing is a pinned card, not a message in the thread. D-01 is clear.
- **Auto-sending chip text:** Chips inject text into input for user review. Don't auto-submit.
- **Full LLM re-briefing on mutations:** Only lightweight store re-render. D-08 is explicit.
- **Returning new object refs from Zustand selectors:** Project memory enforces stable selector pattern.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Chat state management | Custom chat state | `useHubChatStore` (existing) | Already handles streaming, tool use, 20-turn cap |
| Tool dispatch | Custom action execution | `useActionDispatch` + `ACTION_REGISTRY` (existing) | Already wired with confirmation flow |
| System prompt | Custom prompt builder | Extend `buildSystemPrompt.ts` (existing) | Already handles actions + plugin tools |
| Markdown rendering | Custom renderer | `ReactMarkdown + remarkGfm` (existing) | Already used in HubChat |
| Sticky positioning | Custom scroll tracking | CSS `sticky` with Tailwind | Browser-native, no JS needed |
| Collapse/expand animation | Custom animation library | Tailwind `transition-all` + `max-height` | Lightweight, no dependencies |

**Key insight:** This phase is almost entirely about rearranging existing components and extending one function (`buildSystemPrompt`). The conversational infrastructure already exists.

## Common Pitfalls

### Pitfall 1: Chat Input Reference Across Components
**What goes wrong:** Quick-reply chips and suggested prompts need to inject text into HubChat's input, but the input is local state inside HubChat.
**Why it happens:** The chat input `value` is `useState` in HubChat, not in the store.
**How to avoid:** Either (a) lift input state to `useHubChatStore` (add `pendingInput` / `setPendingInput`), or (b) use a callback prop from HubCenterPanel that HubChat exposes via a ref. Option (a) is cleaner -- adding one field to the store.
**Warning signs:** Chips do nothing when clicked; input doesn't update.

### Pitfall 2: Sticky Card Breaks Scroll Context
**What goes wrong:** The sticky briefing card takes up too much space, leaving little room for chat on small screens.
**Why it happens:** Expanded briefing with multiple project cards can be hundreds of pixels tall.
**How to avoid:** Auto-collapse briefing after first chat message (or when user scrolls past it). Collapsed state shows one-line summary. Ensure collapsed height is predictable (e.g., 48px).
**Warning signs:** Chat area feels cramped; user has to scroll past briefing every time.

### Pitfall 3: Briefing Data Missing When Chat Sends
**What goes wrong:** System prompt doesn't include briefing data because it wasn't available when chat was first rendered, or it was cleared.
**Why it happens:** `buildSystemPrompt` is called with manifest that was fetched on mount. BriefingJSON may arrive later.
**How to avoid:** Read briefingData from `useBriefingStore.getState()` at send time (in `handleSubmit`), not at mount time. Pass it fresh to `buildSystemPrompt` on every send.
**Warning signs:** AI doesn't reference briefing content; gives generic responses.

### Pitfall 4: Auto-Generate Race Condition
**What goes wrong:** Multiple hub visits trigger concurrent briefing generations.
**Why it happens:** "First visit of the day" check races with navigation.
**How to avoid:** The existing `requestBriefing` guard (checks `briefingStatus !== 'streaming' && !== 'loading'`) already handles this. For day-level caching, compare `lastRefreshedAt` to start-of-today timestamp.
**Warning signs:** Duplicate briefings; loading state gets stuck.

### Pitfall 5: Zustand Selector Instability
**What goes wrong:** Components re-render excessively because selectors return new object references.
**Why it happens:** Project memory warns: "Never return new object/array refs from Zustand selectors."
**How to avoid:** Select individual primitives (`isCollapsed`, `briefingData`). For derived data (collapsed summary text), compute in the component with `useMemo`, not in a selector that returns a new string each time.
**Warning signs:** Visible re-renders; flashing content; performance degradation.

## Code Examples

### Auto-Generate on First Visit of Day
```typescript
// In HubCenterPanel, extend the existing onRunBriefing pattern
const lastRefreshedAt = useBriefingStore((s) => s.lastRefreshedAt);
const briefingStatus = useBriefingStore((s) => s.briefingStatus);

useEffect(() => {
  // Auto-trigger on first hub visit of the day
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  
  const needsRefresh = !lastRefreshedAt || lastRefreshedAt < todayStart.getTime();
  const isIdle = briefingStatus === 'idle' || briefingStatus === 'complete';
  
  if (needsRefresh && isIdle) {
    onRunBriefing();
  }
}, [lastRefreshedAt, briefingStatus, onRunBriefing]);
```

### Lifting Chat Input to Store
```typescript
// Addition to useHubChatStore
pendingInput: '',
setPendingInput: (text: string) => set({ pendingInput: text }),

// Chips and suggested prompts call:
useHubChatStore.getState().setPendingInput("I want to focus on ProjectX today");

// HubChat reads from store instead of local useState:
const pendingInput = useHubChatStore((s) => s.pendingInput);
// Sync to local input state or use directly
```

### Briefing-Aware System Prompt Call
```typescript
// In HubChat.handleSubmit, pass briefingData to buildSystemPrompt
const briefingData = useBriefingStore.getState().briefingData;
await hubChatSend(
  chatMessages,
  buildSystemPrompt(manifest, ACTION_REGISTRY, freshPluginTools, briefingData),
  allTools,
);
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Static briefing text (markdown string) | Structured BriefingJSON | Phase 49 | Enables structured injection into system prompt |
| Briefing and chat as separate features | Briefing as chat context | Phase 50 (this phase) | Unified conversational experience |
| ActionChipBar with fixed buttons | Dynamic chips from briefing content | Phase 50 (this phase) | Context-aware interaction affordances |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.x + @testing-library/react 16.x |
| Config file | `vitest.config.ts` |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| BRIEF-05a | Pinned briefing card renders above chat with collapse/expand | unit | `npx vitest run src/components/hub/__tests__/PinnedBriefingCard.test.tsx -x` | Wave 0 |
| BRIEF-05b | BriefingJSON injected into system prompt | unit | `npx vitest run src/components/hub/__tests__/buildSystemPrompt.test.ts -x` | Wave 0 |
| BRIEF-05c | Quick-reply chips inject text into chat input | unit | `npx vitest run src/components/hub/__tests__/BriefingChips.test.tsx -x` | Wave 0 |
| BRIEF-05d | Suggested prompts render when no messages, disappear after first | unit | `npx vitest run src/components/hub/__tests__/SuggestedPrompts.test.tsx -x` | Wave 0 |
| BRIEF-05e | Briefing auto-generates on first visit of day | unit | `npx vitest run src/components/hub/__tests__/HubCenterPanel.test.tsx -x` | Wave 0 |
| BRIEF-05f | Briefing card re-renders on schedule mutation (no LLM re-call) | unit | `npx vitest run src/stores/__tests__/useBriefingStore.test.ts -x` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/components/hub/__tests__/PinnedBriefingCard.test.tsx` -- covers BRIEF-05a
- [ ] `src/components/hub/__tests__/buildSystemPrompt.test.ts` -- covers BRIEF-05b (extend existing prompt tests if any)
- [ ] `src/components/hub/__tests__/BriefingChips.test.tsx` -- covers BRIEF-05c
- [ ] `src/components/hub/__tests__/SuggestedPrompts.test.tsx` -- covers BRIEF-05d
- [ ] `src/stores/__tests__/useBriefingStore.test.ts` -- covers BRIEF-05f (collapse state, day-level cache check)

## Sources

### Primary (HIGH confidence)
- Direct code inspection of all canonical files listed in CONTEXT.md
- `useHubChatStore.ts` -- verified 20-turn cap, streaming, message management
- `useBriefingStore.ts` -- verified BriefingJSON state, loading guard, caching
- `buildSystemPrompt.ts` -- verified injection architecture, parameter pattern
- `HubCenterPanel.tsx` -- verified current layout structure, briefing+chat rendering
- `HubChat.tsx` -- verified tool dispatch, action confirmation, input handling
- `ActionChipBar.tsx` -- verified chip component pattern
- `types/briefing.ts` -- verified BriefingJSON interface

### Secondary (MEDIUM confidence)
- Zustand selector stability pattern from project memory (`feedback_zustand_selector_stability.md`)
- Executive assistant tone from project memory (`feedback_ux_seamless.md`)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - all libraries already in project, no new deps needed
- Architecture: HIGH - direct code inspection of all integration points; layout refactor is straightforward
- Pitfalls: HIGH - derived from actual code patterns (input state locality, selector stability, race conditions)

**Research date:** 2026-04-11
**Valid until:** 2026-05-11 (stable -- all based on existing codebase patterns)
