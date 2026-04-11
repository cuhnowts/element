---
id: SEED-002
status: dormant
planted: 2026-04-10
planted_during: v1.9 milestone start
trigger_when: automation/integration work, plugin hosting, external service connectors. OpenClaw is optional — just another plugin, not a dependency.
scope: Large
---

# SEED-002: Automation Gateway — OpenClaw integration or self-hosted harness for external services

## Why This Matters

Element currently builds direct integrations for each external service (Google Calendar OAuth, Outlook OAuth, etc.). Each new service means more OAuth flows, more API-specific code, more maintenance. A gateway pattern — one integration layer that wraps N services — would let Element talk to a single harness instead of managing each connection directly.

OpenClaw is an open-source AI assistant harness — a persistent local daemon (WebSocket control plane) with skills/plugins for external service integration, community registry (ClawHub), and self-hosted architecture. Element could connect to OpenClaw's Gateway as an optional integration layer, gaining access to its ecosystem of service skills (100+) without maintaining each adapter. Alternatively, build a custom lightweight gateway in Rust. Either way, the goal is: Element talks to one automation layer, not N direct integrations.

## When to Surface

**Trigger:** When building workflow automation, external service integrations, or plugin hosting/runtime infrastructure.

This seed should be presented during `/gsd:new-milestone` when the milestone scope matches any of these conditions:
- Adding new external service integrations (email, Slack, GitHub, etc.)
- Building plugin marketplace or plugin runtime infrastructure
- Revisiting calendar sync architecture or adding calendar write-back
- Working on workflow automation or orchestration patterns

## Scope Estimate

**Large** — This is a full milestone. Involves evaluating/building a self-hosted gateway, defining the plugin-to-gateway protocol, migrating existing calendar integrations to use the gateway pattern, and potentially hosting infrastructure.

## Breadcrumbs

Related code and decisions found in the current codebase:

- `src-tauri/src/plugins/core/calendar.rs` — Current direct Google/Outlook calendar integration
- `src-tauri/src/ai/gateway.rs` — Existing gateway pattern (for AI providers) that could inform the service gateway design
- `src-tauri/src/plugins/mod.rs` — Plugin system that would host gateway plugins
- `src-tauri/src/commands/plugin_commands.rs` — Plugin command infrastructure
- `src-tauri/build.rs` — OAuth credential loading (option_env! pattern)
- PROJECT.md Key Decision: "OAuth client IDs via option_env!" marked ⚠️ Revisit
- PROJECT.md Future: "Push events to Google/Outlook (write back to external calendar)"
- PROJECT.md Future: "Pulse system: ingest calendar/email signals into structured daily work"

## Notes

**Core metaphor:** Element is the car (UX, dashboard, interface). OpenClaw is the engine (always-on daemon, 24/7 agent runtime). Element has the axles and wheels — OpenClaw powers it.

This solves the context rot problem directly: OpenClaw's Gateway runs as a persistent daemon even when Element isn't open. Calendar agents, goal-tracking agents, carry-forward agents all run continuously, writing structured artifacts. When Element opens (or context resets), it reads the latest state — no catch-up needed because the engine never stopped.

The agent-tree architecture (SEED context: feedback_agent_native_briefing.md) maps naturally to OpenClaw's session/skill model. Each briefing agent becomes an OpenClaw skill. The Gateway's WebSocket control plane becomes Element's real-time data bus.
