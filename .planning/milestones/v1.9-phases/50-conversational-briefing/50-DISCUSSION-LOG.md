# Phase 50: Conversational Briefing - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-10
**Phase:** 50-conversational-briefing
**Areas discussed:** Briefing-to-chat transition, Conversation context & memory, Recommendation reshaping, Interaction patterns

---

## Briefing-to-Chat Transition

### How should the briefing become conversational?

| Option | Description | Selected |
|--------|-------------|----------|
| Briefing flows into chat | Briefing content appears as first assistant message in chat thread. One continuous conversation. | |
| Briefing card with reply zone | Briefing stays as styled card. Separate reply input below. | |
| You decide | Claude picks best approach | |

**User's choice:** Briefing flows into chat (selected initially), then refined — briefing should be separate from chat, like a pinned message that updates, with conversation below about that context.

### Auto-generate or on demand?

| Option | Description | Selected |
|--------|-------------|----------|
| Auto on first hub visit of the day | First visit each day auto-generates. Cached. Manual refresh available. | ~partial |
| On demand only | Keep current behavior. | |
| You decide | Claude picks | |

**User's choice:** Auto on first hub visit, cached so it sticks around. Refreshable on demand or by user-configured schedule.

### What happens to chat thread on briefing refresh?

| Option | Description | Selected |
|--------|-------------|----------|
| New briefing replaces thread | Fresh conversation each time. | |
| New briefing appends to thread | Updated briefing as new message. | |

**User's choice:** Briefing should be separate from chat — like a pinned message that updates in place. Conversation continues below about that context.

### Does the pinned briefing scroll away or stay sticky?

| Option | Description | Selected |
|--------|-------------|----------|
| Scrolls with chat | At top of scrollable area. JumpToTop exists. | |
| Sticky header | Always visible, separate scroll zone. | |
| Collapsible sticky | Pinned at top, collapses to one-line summary. Chat scrolls below. | ✓ |

**User's choice:** Collapsible sticky
**Notes:** Briefing pinned at top, can collapse to one-line summary, expands on click.

---

## Conversation Context & Memory

### How far should session memory go?

| Option | Description | Selected |
|--------|-------------|----------|
| Session only | Resets on refresh or next day. Simple. | |
| Persist across days | Remembers patterns. Requires storage system. | |
| You decide | Claude picks for v1.9 | |

**User's choice:** Memory is a plugin concern. For default, there should be a central memory system that holds preferences. Phase 50 scope: session-only via chat thread.
**Notes:** Memory plugin should decide persistence. Not hardcoded.

### Should briefing content be in system prompt?

| Option | Description | Selected |
|--------|-------------|----------|
| Briefing as system prompt context | BriefingJSON injected into system prompt. Every reply is briefing-aware. | ✓ |
| Briefing as first message only | Appears in chat history, not privileged. | |
| Both | System prompt AND first message. | |

**User's choice:** Briefing as system prompt context

### What data format for system prompt?

| Option | Description | Selected |
|--------|-------------|----------|
| Structured data (JSON) | BriefingJSON passed as structured data. Precise reasoning. | ✓ |
| Pre-formatted summary | Rendered briefing text. Same view as user. | |
| You decide | Claude picks | |

**User's choice:** Structured data

### Should chat reuse existing store or have its own?

| Option | Description | Selected |
|--------|-------------|----------|
| Same hub chat store | Reuse useHubChatStore. One conversation thread. All existing tools work. | ✓ |
| Separate briefing chat store | New store. Isolated context. More complex. | |
| You decide | Claude picks | |

**User's choice:** Same hub chat store

---

## Recommendation Reshaping

### What should AI do when user pushes back?

| Option | Description | Selected |
|--------|-------------|----------|
| Verbal + schedule actions | Acknowledges AND uses existing tools to move tasks. Real schedule changes. | ✓ |
| Verbal acknowledgment only | Says "got it" but no data mutation. | |
| Update pinned briefing | Reshapes briefing card content. No schedule mutation. | |

**User's choice:** Verbal + schedule actions

### Should pinned briefing update after changes?

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, reflects current state | Briefing updates after schedule mutations. Single source of truth. | ✓ |
| No, briefing is a snapshot | Shows original morning plan only. | |
| You decide | Claude picks | |

**User's choice:** Yes, briefing reflects current state

### How should briefing detect stale data?

| Option | Description | Selected |
|--------|-------------|----------|
| Re-render from store on mutation | Lightweight re-query from DB. No LLM call. | ✓ |
| Full LLM re-briefing | Re-run LLM call. Accurate but slow/expensive. | |
| You decide | Claude picks | |

**User's choice:** Re-render from store on mutation

---

## Interaction Patterns

### Should briefing have interactive elements?

| Option | Description | Selected |
|--------|-------------|----------|
| Quick-reply chips on briefing items | Action chips like "Defer", "Focus on this". Injects message into chat. | ✓ |
| Free text only | No buttons. More natural but higher friction. | |
| You decide | Claude picks | |

**User's choice:** Quick-reply chips

### What tone for conversational briefing?

| Option | Description | Selected |
|--------|-------------|----------|
| Executive assistant | Professional, concise, proactive. Like a human EA. | ✓ |
| Casual/friendly | Warm, conversational. Like a knowledgeable coworker. | |
| You decide | Claude picks | |

**User's choice:** Executive assistant

### Should chat have suggested prompts?

| Option | Description | Selected |
|--------|-------------|----------|
| Contextual suggestions | 2-3 prompts based on briefing content. Disappear after first message. | ✓ |
| No suggestions | Empty input with placeholder only. | |
| You decide | Claude picks | |

**User's choice:** Contextual suggestions

---

## Claude's Discretion

- Exact chip labels and suggested prompt text (generate from briefing content dynamically)
- Collapsed briefing summary format (one-line representation)
- Animation/transition for collapse/expand
- System prompt BriefingJSON injection format

## Deferred Ideas

- Cross-session preference memory — belongs to memory plugin system
- User-configured briefing refresh schedule — may need settings UI or cron config
