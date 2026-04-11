---
id: SEED-003
status: dormant
planted: 2026-04-10
planted_during: v1.9 milestone start
trigger_when: UX/branding milestone, identity pass, consumer polish
scope: Large
---

# SEED-003: Personality & Soul — customizable AI identity with voice, themes, and character

## Why This Matters

The AI assistant should feel alive — not like a generic chatbot. Users should be able to give it a name, pick a voice, choose a color theme, and shape its personality. This is what turns a productivity tool into *your* assistant. It's the difference between "I use Element" and "I talk to [name]."

Voice chat especially changes the relationship — you can talk through your day, think out loud, get recommendations conversationally. Combined with the conversational briefing (BRIEF-05), this creates a fundamentally different experience from reading a text summary.

## When to Surface

**Trigger:** When doing a dedicated UX/branding/identity milestone.

This seed should be presented during `/gsd:new-milestone` when the milestone scope matches any of these conditions:
- UX polish or consumer-facing identity work
- Branding, theming, or visual customization
- Voice/audio features or accessibility
- "Make it feel like a consumer app" initiatives

## Scope Estimate

**Large** — Full milestone. Involves:
- **Personality engine:** Named assistant, configurable tone/style (formal, casual, playful), persistent personality prefs
- **Voice chat:** TTS (text-to-speech) for AI responses, STT (speech-to-text) for user input, voice selection, push-to-talk or always-on
- **Visual theming:** Color schemes, accent colors, light/dark beyond current toggle, possibly animated elements
- **Character customization:** Avatar/icon for the assistant, greeting style, conversation tone presets
- **Integration with briefing:** Voice briefing option — hear your daily briefing instead of reading it

## Breadcrumbs

Related code and decisions in the current codebase:
- `src/` — Current dark/light mode theming (Tailwind CSS)
- Hub chat (`HubChat.tsx`) — Where the AI personality would be most visible
- Briefing panel (`BriefingPanel.tsx`, `BriefingContent.tsx`) — Voice briefing target
- AI gateway (`src-tauri/src/ai/gateway.rs`) — System prompt is where personality tone gets injected
- `src-tauri/src/commands/ai_commands.rs` — Streaming response pipeline that would need voice output
- Memory: feedback_ux_seamless.md — "UX must feel like consumer app, not developer tool"

## Notes

This is about soul — making Element feel personal and alive. The conversational briefing in v1.9 (BRIEF-05) is the foundation. Voice and personality are what turn that foundation into something people form a relationship with. Think Jarvis, not Siri.
