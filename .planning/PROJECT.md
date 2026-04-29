# Element

## What This Is

Element is a desktop project management platform with an AI-first approach — it structures work into themes, projects, phases, and tasks, then orchestrates execution through external AI tools (Claude Code, CLIs, agents). A central AI agent manages across all projects: planning at the right complexity level, auto-executing what it can, and notifying the user when human input is needed. Built with Tauri 2.x (Rust backend) + React 19 (TypeScript frontend) + SQLite (local-first storage).

## Core Value

The AI agent must reliably orchestrate project work — planning, executing, and monitoring across all projects so the user focuses on decisions, not mechanics.

## Current Milestone: v1.10 Ship to Windows

**Goal:** Make Element deployable on Windows and self-onboarding so new users (starting with the creator at work) can get productive without hand-holding.

**Target features:**
- Windows build + deployment (runs reliably on work Windows machine)
- Onboarding wizard (first-run experience that configures the app end-to-end)
- Test scenarios (seedable demo states for dogfooding and reproducible bug reports)

**Key context:** Original 2026-04-12 deadline just missed; dogfooding at work depends on this milestone. Windows is a long-standing Future requirement now being promoted to Active.

## Current State

**Shipped:** v1.9 Don't Lose the Plot (2026-04-13) — 5 phases, 16 plans. Delivered: goal-first project view with deadlines and progress, catch-up flow for overdue tasks, goal-oriented and conversational briefings, meeting-aware smart scheduling with auto execution tiers.

**Shipped previously:** v1.7 Test Foundations (2026-04-06)
**Codebase:** ~170K LOC across 200+ files (Rust + TypeScript)
**Tech stack:** Tauri 2.x, React 19, SQLite, Zustand, shadcn/ui, Tailwind CSS, xterm.js, tauri-plugin-pty, reqwest, tokio, keyring

v1.0 delivered: task/project CRUD, multi-panel workspace, time-aware today view, global-hotkey quick-capture, multi-step workflows with cron scheduling, plugin system with credential vault, calendar integration (Google/Outlook OAuth), model-agnostic AI assistance, and intelligent time-block scheduling.

v1.1 delivered: theme system with DnD reorder, project phases with directory linking, file explorer with live updates and gitignore filtering, embedded PTY terminal, AI plan review with inline editing, "Open AI" button that seeds full project context into terminal, and per-project workspace state restore.

v1.2 delivered: Tiered AI planning (Quick/Medium/GSD), adaptive context builder with token budgets, configurable CLI tool, .planning/ folder sync with live file watcher, and AI product orientation context. Projects auto-detect GSD when directory is linked.

v1.3 Phase 17 complete: Zero TypeScript compiler errors, orphaned files removed, Open AI navigation bug fixed (startPlanWatcher error handling with toast).

v1.3 Phase 18 complete: Sidebar left-click navigates directly, theme sections collapse with persistence, terminal is default drawer tab, AI button state machine with dynamic labels ("Plan Project"/"Check Progress"/"Open AI"), DirectoryLink on same row as AI button, task detail simplified with accordion sections.

v1.3 Phase 19 complete: Multi-terminal sessions with per-project isolation, named tabs (SessionTabBar), mount-all/show-one rendering for scroll preservation, graceful PTY cleanup (SIGTERM+3s+SIGKILL), refresh AI context dialog, sidebar session indicator, app-quit cleanup hook.

v1.4 delivered: 3-column daily hub replacing TodayView with goals tree (project/phase hierarchy, progress dots, chores checkboxes), AI daily briefing (CLI-powered, CEO-style formatting, 30-min cache), conversational hub chat with markdown rendering and multi-turn context, bot skill system (action registry, search_tasks, shell allowlist, MCP write tools), CLI AI provider fallback, and column minimize/expand ribbons.

v1.5 delivered: Google Calendar OAuth sync with .env-based credentials, Outlook-style calendar day/week view with event blocks, due date picker with three-tier urgency visuals (overdue/due-soon/normal), daily planning with scheduled task blocks and due date suggestions, calendar MCP tools (5 handlers for events and work blocks), heartbeat deadline risk engine, and work block CRUD via hub chat.

v1.6 Phase 32 complete: Hub layout overhaul — single full-width center view (CommandHub) replacing 3-column ResizablePanelGroup, slide-over overlay panels for Calendar (left) and Goals (right) with CSS transform animations, HubToolbar with toggle buttons, action buttons (Run Daily Briefing, Organize Calendar, Organize Goals), DayPulse placeholder, and JumpToTop with IntersectionObserver.

v1.6 Phase 35 complete: Bug fixes & polish — calendar "Today" highlight uses local timezone (date-fns format) instead of UTC, overdue detection confirmed deterministic across all rendering paths, workflows sidebar section collapsible with persisted state.

v1.6 Phase 34 complete: Goal-first project detail — GoalHeroCard with inline editing and auto-save, WorkspaceButton replacing separate Open AI + Directory Link, ProjectDetail restructured to goal-first layout with details accordion.

v1.7 Phase 38 complete: Error logger — console.error interceptor with re-entrancy guard and 500ms buffered flush, Rust log_errors Tauri command writing JSON lines to .element/errors.log with 1MB truncation, full pipeline wired from main.tsx initialization through App.tsx project directory binding.

v1.7 Phase 40 complete: Testing MCP server — 3 MCP tools (discover_tests, run_tests, check_coverage_gaps) composing secure spawn-based runner and output parsers for Vitest JSON, cargo test text, and Istanbul coverage. 40 tests, stdio transport, esbuild bundle.

v1.7 Phase 39 complete: Claude Code hooks — PreToolUse pre-commit gate (biome format + lint + test, exit 2 on failure), PostToolUse test-on-save (vitest for TS, cargo test for Rust), 300s timeouts, SKIP_HOOKS=1 bypass.

v1.8 Phase 42 complete: Knowledge Engine Core — SkillHandler trait and SkillHandlerRegistry for dynamic plugin skill dispatch, KnowledgeSkillHandler wrapping KnowledgeEngine (ingest/query/lint), "core-knowledge" registered as core plugin with 3 skills, 2 MCP tools, 1 owned directory (.knowledge/), enable/disable lifecycle hooks, dispatch_plugin_skill wired to registry, 4 hardcoded knowledge Tauri commands removed.

v1.8 Phase 44 complete: MCP Plugin Tool Bridge — DB-based plugin-tools.ts reads plugin_mcp_tools SQLite table for tool discovery, CORE_HANDLERS map dispatches core-knowledge:wiki_query and wiki_ingest to built-in handlers, dynamic import fallback for user plugins. Wired into index.ts ListTools/CallTools. Old filesystem plugin-loader.ts deleted. 11 new tests, 69 total passing.

v1.8 Phase 43 complete: Hub Chat Wiki Integration — plugin tool registry (pluginToolRegistry.ts) with PluginToolDefinition type and dispatch, usePluginTools hook for mount-time skill loading, ActionConfirmCard wiki entries (BookPlus icon, "Add to Wiki"), HubChat refactored with dynamic system prompt generation from both ACTION_REGISTRY and plugin tools, plugin dispatch routing with confirmation for destructive and LLM feedback for read-only tools.

v1.8 Phase 46 complete: Bug Fixes — TaskDetail.tsx black screen crash fixed (error recovery on loadTaskDetail/fetchExecutionHistory, null coalescing on description/context, optional chaining on tags), CalendarAccounts and PhaseRow modal overlays now dismissable via Escape key (useRef + useEffect auto-focus + tabIndex on backdrop div).

v1.9 Phase 47 complete: Goal Model Foundation — goal_deadline DB column with Tauri commands, progress computation (findActivePhase, computeActivePhaseProgress excluding skipped tasks), DeadlineChip with calendar popover and 3-tier urgency coloring, GoalHeroCard progress bar, GoalsTree percentage/deadline/sorting/active badge, catch-up flow (CatchUpBanner + CatchUpDialog with per-task and bulk skip/reschedule/keep actions).

v1.9 Phase 48 complete: Simplified Project View — projectDetailUtils.ts pure functions (findActivePhase, sortTasksForFlatList, deadlineDisplay), shared StatusIcon component, GoalHeroCard enhanced with progress bar + fraction label + deadline urgency, FlatTaskList with SimplifiedTaskRow showing active phase tasks in priority order, ProjectDetail restructured to goal-first default view with Technical Details accordion hiding phases.

v1.9 Phase 49 complete: Goal-Oriented Briefing — Rust scoring engine enriched with goal fields (goalName, goalDeadline, goalProgressPercent), carryover computation from yesterday's incomplete blocks, time context from configurable work hours + calendar events, deadline conflict detection. Four new React components (CarryoverSection, GoalSummaryDashboard, GoalSummaryRow, DeadlineRiskBanner) wired into HubCenterPanel. BriefingProjectCard enriched with goal subtitle and progress bar. TypeScript types extended (BriefingGoal, CarryoverItem, DeadlineConflict, TimeContext).

## Requirements

### Validated

- ✓ Workflow engine: define, run, monitor, and compose workflows — v1.0
- ✓ Structured list-based workflow editor (step-by-step builder) — v1.0
- ✓ Plugin system: local file drop-in workflow packages — v1.0
- ✓ Model-agnostic AI layer (Claude, GPT, local models) — v1.0
- ✓ Status panel, output panel, and tools panel in the UI — v1.0
- ✓ CRON-scheduled report delivery — v1.0
- ✓ Theme system: top-level categories organizing projects and standalone tasks — v1.1
- ✓ Project entity: directory-linked projects with phases, tasks, and progress tracking — v1.1
- ✓ AI project onboarding: AI generates phases/tasks, user reviews with inline editing — v1.1
- ✓ Project workspace: file tree with gitignore, live updates, external editor launch — v1.1
- ✓ Project workspace: embedded PTY terminal with project-aware CWD — v1.1
- ✓ Task-project linking: tasks belong to projects or standalone within themes — v1.1
- ✓ "Open AI" button: one-click context seeding into terminal with project state — v1.1
- ✓ Per-project workspace state: center tab and drawer state restore on switch — v1.1
- ✓ Configurable CLI tool with pre-flight validation — v1.2
- ✓ Tiered AI planning: Quick (flat tasks), Medium (phases), GSD (full workflow) — v1.2
- ✓ Adaptive context builder: state-aware, tier-aware, token-budgeted — v1.2
- ✓ "What's next?" execution mode with progress and blockers — v1.2
- ✓ .planning/ folder sync: ROADMAP.md parsing, live file watcher, auto-sync on link — v1.2
- ✓ AI product orientation in context file — v1.2
- ✓ Tech debt cleanup: zero TS errors, orphaned files removed, Open AI navigation bug fixed — v1.3
- ✓ UI polish: sidebar direct nav, collapsible themes, smart AI button, task accordion — v1.3
- ✓ Multi-terminal sessions with per-project isolation — v1.3
- ✓ Notification system: SQLite persistence, OS-native, Sonner toasts — v1.3
- ✓ MCP server sidecar with 10 tools and file-based agent queue — v1.3
- ✓ Agent lifecycle, panel UI, and bidirectional queue watcher — v1.3

- ✓ Hub UI: 3-column layout replacing TodayView with goals tree, AI briefing + chat, calendar placeholder — v1.4
- ✓ AI daily briefing: CLI-powered LLM summary aggregating all project priorities — v1.4
- ✓ Hub chat: conversational interface to central orchestrator with markdown rendering — v1.4
- ✓ Bot skills: orchestrator tools for commands, file creation, and full app entity access — v1.4
- ✓ Central context manifest: auto-generated project status for orchestrator consumption — v1.4
- ✓ CLI AI provider: fallback to configured CLI tool when no API keys available — v1.4

- ✓ Calendar "Today" label: timezone-safe local date detection — v1.6
- ✓ Overdue detection: deterministic date comparison across all rendering paths — v1.6
- ✓ Workflows section: collapsible with persisted state — v1.6

- ✓ Calendar sync: Google OAuth with token refresh, 410 recovery, background auto-sync — v1.5
- ✓ Calendar MCP tools: 5 tools for reading events, managing work blocks — v1.5
- ✓ Hub calendar view: day/week time grid with Outlook-style event blocks — v1.5
- ✓ Daily planning skill: prioritized daily plan with due date suggestions — v1.5
- ✓ Due date enforcement: date picker, three-tier urgency visuals, backlog exemption — v1.5
- ✓ Heartbeat core: deadline risk calculation, background evaluation loop — v1.5
- ✓ Schedule negotiation: reschedule_day action, calendar-aware work block CRUD — v1.5

- ✓ Plugin MCP tool registration: Plugins register MCP tools callable by hub chat and external agents — v1.8
- ✓ Plugin skill registration: Plugins register named skills that appear in hub chat — v1.8
- ✓ Hub chat wiki integration: Wiki queried and managed through hub chat commands — v1.8

### Active

- [x] Goal-first project model: each project has one active goal with deadline, goals = milestones with user-friendly presentation — Validated in Phase 47
- [x] Simplified project view: hide GSD phase internals, show goal + progress bar + plain-language tasks — Validated in Phase 48
- [ ] Smart execution routing: AI picks quick/medium/GSD based on goal complexity
- [x] Improved daily briefing: oriented around goals, available time, and unfinished work — Validated in Phase 49
- [ ] Meeting-aware scheduling: factor real calendar load into task prioritization
- [ ] Windows support: app builds, installs, and runs on Windows with feature parity
- [ ] Onboarding wizard: first-run experience configures AI CLI, OAuth, plugins, and seeds demo state
- [ ] Test scenarios: reproducible seedable app states for dogfooding and bug reports

### Future

- [ ] Plugin-owned directories: Plugins can declare and manage filesystem locations (e.g. `.knowledge/`)
- [ ] Knowledge engine plugin: Three-layer wiki system (raw/, wiki/, schema.md) with ingest, query, lint, index operations
- [ ] LLM-maintained index: index.md as search engine, no vectorization at MVP
- [ ] Push events to Google/Outlook (write back to external calendar)
- [ ] Hub urgency scoring — AI-driven priority scoring for tasks and projects
- [ ] Hub email signal ingestion — email context fed into daily briefing
- [ ] Pulse system: ingest calendar/email signals into structured daily work
- [ ] Reporting pipelines on cron schedules (news, spending, analytics)
- [ ] Ad-hoc workflow creation with pattern detection for automation suggestions
- [ ] Memory system: full context model that learns user preferences, habits, and patterns
- [ ] Code + GUI workflow definition (developers write code, GUI for visual building)
- [ ] Plugin marketplace with paid workflow plugins

### Out of Scope

- Full node-graph visual editor — structured list covers 90% of use cases at 20% engineering cost
- Built-in work execution runtime — Element orchestrates, external tools execute
- Mobile app — desktop-first, mobile notifications via existing channels
- Real-time collaboration — personal work OS is personal, single-user focus
- Built-in calendar/email clients — ingest signals via plugins, don't replicate source apps

## Context

- The creator develops on macOS but also needs Windows support for work
- Comparable to n8n conceptually but AI-native and focused on personal work orchestration
- Execution model inspired by BSD-style piping: workflows compose by passing documents between stages
- The app should feel like Discord or Outlook — a native desktop experience, not a web page
- Business model: open source core + paid workflow plugins (marketplace)
- Signals to ingest are flexible/plugin-based — Outlook calendar, Gmail, Slack, GitHub, etc.
- Data is local-first — user owns all their data, stored on device
- v1.0 shipped in 7 days with 155 commits across 6 phases
- v1.1 shipped in 10 days with 6 phases, 17 plans, +16.7K lines across 137 files

## Constraints

- **Platform**: macOS primary, Windows secondary — must be cross-platform desktop
- **Data**: Local-first storage — no cloud dependency for core functionality
- **AI**: Model-agnostic — must abstract AI layer to support multiple providers
- **Plugins**: File-based plugin system — drop workflow files into a directory
- **Business**: Open source core — architecture must support paid plugin ecosystem

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Structured list over node graph | Simpler, more focused UX — not building a visual programming tool | ✓ Good — WorkflowBuilder works well |
| Local-first data | User data sovereignty, no cloud dependency | ✓ Good — SQLite performs well |
| Model-agnostic AI layer | Avoid vendor lock-in, let users choose their AI provider | ✓ Good — 4 providers implemented |
| Workflow engine as core (not Pulse) | Everything else depends on the engine working — it's the foundation | ✓ Good — engine is solid |
| Desktop app (not web) | Native experience like Discord/Outlook, local-first aligns with desktop | ✓ Good — Tauri delivers |
| Open source + paid plugins | Community builds the ecosystem, revenue from premium workflows | — Pending |
| Code + GUI workflow definition | Power users write code, others use the GUI builder | — Pending |
| Tauri 2.x + Rust + React 19 | Research recommended for cross-platform native desktop | ✓ Good |
| JSON over YAML for workflows | serde-yaml deprecated; serde_json is stable | ✓ Good |
| Arc<Mutex<Database>> for async | Required for tokio::spawn in workflow execution | ✓ Good |
| SecretStore trait for keychain | KeychainStore for prod, InMemoryStore for tests | ✓ Good |
| OAuth client IDs via option_env! | Users supply their own OAuth apps | ⚠️ Revisit — needs better UX |
| Themes as top-level categories | Projects and tasks organized under user-defined themes (Business, Dev, Personal) | ✓ Good — sidebar grouping works well |
| Per-project AI mode removed | Replaced with simpler "Open AI" button — user controls when to invoke AI | ✓ Good — less ceremony |
| Simplified workspace (not full IDE) | File tree + terminal, external editing — 90% value at 20% cost | ✓ Good — file tree + terminal delivered |
| AI-driven project onboarding | Structured entry fields + AI questioning for project breakdown | ✓ Good — AiPlanReview with DnD |
| Hardcoded claude CLI | Use `claude --dangerously-skip-permissions` for now, configurable later | ✓ Resolved — Phase 12 added settings UI, Phase 16 wires it into context |
| Tiered planning over one-size-fits-all | Quick for same-week, Medium for multi-week, GSD for complex | ✓ Good — scales to project complexity |
| One-way .planning/ sync | Disk → DB only, bidirectional deferred | ✓ Good — avoids sync conflicts |
| Auto-detect GSD on directory link | If .planning/ROADMAP.md exists, auto-sync and set GSD tier | ✓ Good — seamless onboarding |

## Known Tech Debt

- Calendar events not wired to scheduler (`scheduling_commands.rs:94-97` passes empty vec)
- OAuth placeholder client IDs need runtime guard or setup documentation
- Phase 2 sidebar removed ProjectList — projects not loaded on startup
- File > New Task menu event handler is empty (Cmd+N works)
- 3 pre-existing TS errors in ThemeSidebar.tsx and UncategorizedSection.tsx (runtime unaffected)
- Orphaned files: ScopeInputForm.tsx, OnboardingWaitingCard.tsx (zero importers after Phase 11)
- ~~CLI tool hardcoded~~ — resolved in v1.2
- Single terminal session kills previous on "Open AI" (v1.3 Phase 19)
- Terminal not scoped per-project (v1.3 Phase 19)
- Central AI agent concept: persistent orchestrator that manages across all projects, feeds context to project AI sessions, auto-executes safe actions, notifies for human input (v1.3 Phase 21)

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd:transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-04-13 — Milestone v1.10 "Ship to Windows" started*
