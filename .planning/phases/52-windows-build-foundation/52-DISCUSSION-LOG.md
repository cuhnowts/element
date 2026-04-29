# Phase 52: Windows Build Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-29
**Phase:** 52-windows-build-foundation
**Areas discussed:** Dev/test loop, WebView2 install strategy, Build artifact distribution, Bundle identifier rename

---

## Dev/Test Loop

| Option | Description | Selected |
|--------|-------------|----------|
| Local VM | Parallels/UTM/VMware Fusion on your Mac. Fastest feedback (build locally on Win VM), but ~30 min setup and licensing cost (Parallels). | ✓ |
| CI-only | Push to GitHub, wait ~10-15 min for windows-latest job, download artifact, test in VM or work machine. Slow feedback but zero local setup. | |
| Cloud Windows VM | Azure/AWS/Windows365. Always-on, beefy, but costs $20-100/mo and adds latency. | |
| Hybrid: VM + CI | Local VM for tight loop, CI as source of truth for installer artifact. Best of both, slightly more setup overhead. | |

**User's choice:** Local VM (recommended option).

### VM Tool follow-up

| Option | Description | Selected |
|--------|-------------|----------|
| UTM | Free, Apple Silicon native, runs Win 11 ARM well. Best for an indie/personal setup. | ✓ |
| Parallels Desktop | Paid (~$100/yr), but the most polished Win-on-Mac experience. | |
| VMware Fusion | Free for personal use as of 2024, decent ARM support. | |
| I'll figure it out | Skip recommending a specific tool. | |

**User's choice:** UTM.

**Notes:** Win 11 ARM transparently runs x64 binaries via emulation, so a single x64 NSIS installer covers both local VM testing and the actual x64 work machine. No arm64 Windows target needed for v1.10.

---

## WebView2 Install Strategy

| Option | Description | Selected |
|--------|-------------|----------|
| downloadBootstrapper | Small installer (~200KB extra). Detects + downloads WebView2 if missing, no-ops if present. Per WIN-03 in REQUIREMENTS.md. | ✓ |
| Offline embed | Ships ~150MB WebView2 redistributable in installer. Works offline at install time. Bulletproof on locked-down corporate networks. | |
| Skip (assume present) | Smallest installer. Works on Win 11 today but fails on Win 10 or stripped images. | |

**User's choice:** downloadBootstrapper (recommended option).

**Notes:** Matches the WIN-03 spec exactly. Win 11 ships WebView2 preinstalled, so the bootstrapper is a no-op in the dogfood case but covers the edge case of a stripped image.

---

## Build Artifact Distribution

| Option | Description | Selected |
|--------|-------------|----------|
| GitHub Releases | Draft release per build, public/private toggle. Phase 56 auto-updater can point at /releases/latest/download/. Persistent, free, easy to share. | ✓ |
| GitHub Actions artifacts | Free, but expire in 90 days, only collaborators can download. Bad fit for dogfood install link or auto-updater. | |
| Self-hosted (S3 / R2 / Vercel) | Full control, custom domain. Requires CDN setup. Overkill for v1.10. | |
| Decide later | Phase 52 just produces the artifact in CI; wire distribution in Phase 56. | |

**User's choice:** GitHub Releases (recommended option).

### Release Trigger follow-up

| Option | Description | Selected |
|--------|-------------|----------|
| Draft on every push | Each push to milestone branch creates/updates a draft release. Publish manually when ready to dogfood. | ✓ |
| Published on git tag only | CI only releases when you tag (e.g., v1.10.0-rc.1). Cleaner but slower iteration. | |
| Manual workflow_dispatch | Click "Run workflow" in GitHub Actions UI. Most control, most friction. | |

**User's choice:** Draft on every push.

**Notes:** Phase 56's `tauri-plugin-updater` will resolve the manifest URL from GitHub Releases later. No special updater plumbing needed in Phase 52.

---

## Bundle Identifier Rename

| Option | Description | Selected |
|--------|-------------|----------|
| Rename to com.element.desktop | Cheap to fix now (single Mac user). One-time data migration. Removes Tauri warning. | ✓ |
| Rename to com.element.element | Same upside but identifier reads odd. | |
| Keep com.element.app | Defer. Accept Tauri warning. Will bite at code-signing time later. | |

**User's choice:** Rename to com.element.desktop (recommended option).

### Migration Strategy follow-up

| Option | Description | Selected |
|--------|-------------|----------|
| One-time migrate | On first launch under new ID, copy DB + settings from old dir if present. | ✓ |
| Fresh start | Just rename. User manually deletes old dir or leaves it. | |
| Manual instructions | Print toast/log telling user about the rename and pointing at old data. | |

**User's choice:** One-time migrate.

**Notes:** Migration code must ship in the same release as the rename so the next `npm run tauri build` + reinstall preserves the user's existing dogfood DB.

---

## Done Check

| Option | Description | Selected |
|--------|-------------|----------|
| I'm ready for context | Write CONTEXT.md and move to plan-phase. | ✓ |
| Explore more gray areas | Continue discussing additional decisions. | |

**User's choice:** Ready for context.

---

## Claude's Discretion

The following implementation details were not asked because they are technical mechanics with clear-cut answers, captured under "Claude's Discretion" in CONTEXT.md:
- `notify` macos_fsevent feature flag fix approach (conditional on `cfg(target_os = "macos")`)
- Path-separator audit mechanism (grep + integration test + manual review)
- `icon.ico` generation pipeline (parallel to existing `.icns` flow)
- `.gitattributes` LF enforcement scope (source extensions only)
- Long-path manifest wiring (Tauri config or custom manifest resource)
- Start Menu / AUMID setup (Tauri NSIS bundle config)

## Deferred Ideas

- arm64 Windows builds — defer until a real ARM Windows user appears
- Code signing — locked deferred for v1.10 per STATE.md
- Custom self-hosted updater CDN — GitHub Releases sufficient through v1.10
- Higher-resolution 1024×1024 source icon — polish, not blocking
- Windows 10 support — locked deferred per STATE.md
- Automated UI smoke test in Windows VM — out of scope; manual verification fine for v1.10
