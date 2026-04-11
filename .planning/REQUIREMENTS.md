# Requirements: Element

**Defined:** 2026-04-10
**Core Value:** The AI agent must reliably orchestrate project work — planning, executing, and monitoring across all projects so the user focuses on decisions, not mechanics.

## v1.9 Requirements

Requirements for milestone v1.9 "Don't Lose the Plot." Each maps to roadmap phases.

### Goal Model

- [x] **GOAL-01**: User can set a deadline on their project goal
- [x] **GOAL-02**: User sees a progress bar (% complete) on every project, computed from active-phase tasks
- [x] **GOAL-03**: User can "catch up" after a break — bulk-skip or reschedule overdue/stale work to start fresh from today

### Project View

- [ ] **VIEW-01**: User sees goal + progress + flat task list as the default project view (not phases)
- [ ] **VIEW-02**: User can expand a "Technical Details" section to see full phase/task tree when needed

### Daily Briefing

- [ ] **BRIEF-01**: Daily briefing reflects awareness of available time and meeting load when making recommendations
- [ ] **BRIEF-02**: Daily briefing is organized around goals and deadlines, not generic project status
- [ ] **BRIEF-03**: Yesterday's unfinished scheduled tasks are carried forward prominently in the briefing
- [ ] **BRIEF-04**: User gets a warning when meeting load conflicts with goal deadlines
- [ ] **BRIEF-05**: Daily briefing is conversational — AI discusses the day, learns user preferences, and makes personalized recommendations

### Scheduling & Routing

- [ ] **SCHED-01**: Scheduling suggests smaller tasks on heavy meeting days based on available time blocks
- [ ] **SCHED-02**: AI auto-selects execution tier (Quick/Medium/GSD) based on goal complexity without user intervention
- [ ] **SCHED-03**: User sees goal-level capacity projection ("5 days left, 12hrs available, 18hrs needed")

## Future Requirements

### Deferred from v1.9

- **VIEW-03**: Plain-language task descriptions — LLM rewrites technical task titles into user-friendly language
- **GOAL-04**: Goal history and archiving — track completed goals over time, show velocity/patterns
- **GOAL-05**: Cross-project goal dependencies — "Project A's goal blocks Project B"

### From Previous Milestones

- Plugin-owned directories: Plugins can declare and manage filesystem locations (e.g. `.knowledge/`)
- Knowledge engine plugin: Three-layer wiki system (raw/, wiki/, schema.md) with ingest, query, lint, index operations
- LLM-maintained index: index.md as search engine, no vectorization at MVP
- Push events to Google/Outlook (write back to external calendar)
- Hub urgency scoring — AI-driven priority scoring for tasks and projects
- Hub email signal ingestion — email context fed into daily briefing
- Pulse system: ingest calendar/email signals into structured daily work
- Windows support
- Plugin marketplace with paid workflow plugins

## Out of Scope

| Feature | Reason |
|---------|--------|
| Multiple active goals per project | Destroys focus — one active goal enforces "don't lose the plot" |
| Full OKR hierarchy (objectives, key results, initiatives) | Element is personal work OS, not team OKR tool — adds ceremony |
| Manual priority override on briefing | Defeats AI-driven scheduling — use snooze/defer instead |
| Real-time calendar sync (webhooks) | Polling complexity for marginal value; existing 30-min sync sufficient |
| Gantt chart / timeline view | Heavy visualization, breaks simplified view principle |
| Calendar write-back | Significant OAuth complexity, deferred to future milestone |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| GOAL-01 | Phase 47 | Complete |
| GOAL-02 | Phase 47 | Complete |
| GOAL-03 | Phase 47 | Complete |
| VIEW-01 | Phase 48 | Pending |
| VIEW-02 | Phase 48 | Pending |
| BRIEF-01 | Phase 49 | Pending |
| BRIEF-02 | Phase 49 | Pending |
| BRIEF-03 | Phase 49 | Pending |
| BRIEF-04 | Phase 49 | Pending |
| BRIEF-05 | Phase 50 | Pending |
| SCHED-01 | Phase 51 | Pending |
| SCHED-02 | Phase 51 | Pending |
| SCHED-03 | Phase 51 | Pending |

**Coverage:**
- v1.9 requirements: 13 total
- Mapped to phases: 13
- Unmapped: 0

---
*Requirements defined: 2026-04-10*
*Last updated: 2026-04-10 after roadmap creation*
