# Phase 52: Windows Build Foundation - Context

**Gathered:** 2026-04-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 52 delivers a downloadable NSIS `.exe` installer that builds in GitHub Actions and launches Element on a clean Windows 11 machine. This phase is about *crossing the Windows compile barrier and producing a runnable artifact* — runtime parity (PTY, OAuth, secrets) is Phase 53, onboarding is Phase 55, work-machine acceptance is Phase 56.

Concretely in scope:
- Fix `notify` macos_fsevent leak and any other macOS-only `cfg` leaks so `cargo check --target x86_64-pc-windows-msvc` is green
- GitHub Actions `windows-latest` job producing a downloadable NSIS `.exe` artifact
- Installer launches Element on a fresh Windows 11 VM (WebView2 bootstrapper, Start Menu shortcut, uninstaller, AUMID, `icon.ico`)
- Path-separator and line-ending audit (no hardcoded `/`, `.gitattributes` LF, long-path manifest)
- Bundle identifier rename + one-time Mac data migration

Concretely out of scope (later phases):
- ConPTY / shell / file-watcher Windows behavior — Phase 53
- OAuth on Windows / Credential Manager / `%LOCALAPPDATA%` — Phase 53
- MCP sidecar Node bundling on Windows — Phase 53
- Test scenario seeders — Phase 54
- First-run onboarding wizard — Phase 55
- `tauri-plugin-updater` self-hosted manifest — Phase 56
- Code signing — deferred past v1.10

</domain>

<decisions>
## Implementation Decisions

### Dev/Test Loop
- **D-01:** Iterate on Windows-only bugs in a **local UTM VM** running Windows 11 ARM. Apple Silicon Macs run Win 11 ARM natively and Win 11 ARM transparently runs x64 binaries via emulation, so the same x64 NSIS installer used for distribution can be tested locally without an x64 VM.
- **D-02:** GitHub Actions `windows-latest` builds **x64 only** for v1.10. No arm64 target — the work machine is x64 and Win 11 ARM emulates x64. Add arm64 later if/when needed.

### WebView2 Install Strategy
- **D-03:** WebView2 install via `downloadBootstrapper` (per WIN-03). Small installer (~200KB overhead), detects WebView2 and downloads if missing, no-ops if present. Acceptable for the work-machine scenario since Win 11 ships with WebView2 preinstalled — bootstrapper only matters on stripped/older images.

### Build Artifact Distribution
- **D-04:** Distribute via **GitHub Releases**. Phase 56 auto-updater can point at `/releases/latest/download/` URLs. Persistent, free, easy to share install link with the work machine.
- **D-05:** Release trigger = **draft release per push to milestone branch** (the branch where Phase 52 work lands — Plan to settle this in plan-phase, see "Open for planner"). Each push creates/updates the draft; we publish manually when ready to dogfood. Tight feedback loop, no tag friction during development. Tags can be added later for stable cuts.

### Bundle Identifier Rename
- **D-06:** Rename bundle ID from `com.element.app` → `com.element.desktop`. Removes the Tauri `.app`-suffix warning, future-proofs for code-signing and App Store later.
- **D-07:** **One-time migration** on first launch under the new identifier: if `~/Library/Application Support/com.element.app/` exists and `~/Library/Application Support/com.element.desktop/` does not, copy DB + settings over. No data loss for existing dogfood install. Equivalent migration for Windows (`%APPDATA%\com.element.app` → `%APPDATA%\com.element.desktop`) when WIN-05 lands in Phase 53.

### Claude's Discretion
- **Fix approach for `notify` macos_fsevent leak** — make the feature flag conditional on `cfg(target_os = "macos")` rather than removing or wrapping. Keep using `notify` v8 for cross-platform file watching.
- **Path audit mechanism** — combine grep for `"/"` literals in path joins + a Rust integration test that compiles only on Windows targets, plus manual review of `engine/`, `commands/`, and any `.join("...")` calls.
- **`icon.ico` generation** — derive from the same source that produced `icon.icns` (the `128x128@2x.png` upscaled set). Use ImageMagick or `sips` + Tauri's `cargo tauri icon` if it can backfill `.ico`. Quality may be soft at large taskbar sizes — known limitation, candidate for real 1024×1024 source later.
- **`.gitattributes` LF enforcement** — `text=auto eol=lf` for source extensions (`*.rs`, `*.ts`, `*.tsx`, `*.js`, `*.json`, `*.md`, `*.toml`, `*.yml`, `*.html`, `*.css`); leave binary assets and Windows-specific files (`*.bat`, `*.ps1`) alone.
- **Long-path manifest** — set `<longPathAware>true</longPathAware>` in the Windows manifest via Tauri config if exposed, else custom `.manifest` resource.
- **Start Menu / AUMID** — use Tauri's NSIS bundle config for shortcut + uninstaller; AUMID derived from the new bundle ID.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Roadmap & Requirements
- `.planning/ROADMAP.md` §"Phase 52: Windows Build Foundation" — Goal, success criteria, gate definition
- `.planning/REQUIREMENTS.md` — Requirements WIN-01, WIN-02, WIN-03, WIN-04, WIN-06, WIN-07
- `.planning/STATE.md` — Locked scope decisions for v1.10 (NSIS, Win 11 only, unsigned, bundled Node, five scenarios)

### Project Context
- `.planning/PROJECT.md` — Tech stack (Tauri 2.x + Rust + React 19 + SQLite), constraints (cross-platform desktop, local-first, model-agnostic AI)

### Existing Code
- `src-tauri/Cargo.toml` — Where the `notify = { features = ["macos_fsevent"] }` leak lives
- `src-tauri/src/path_fixer.rs` — Just-added macOS PATH fix; serves as a pattern for `cfg(unix)` / `cfg(not(unix))` splits
- `src-tauri/tauri.conf.json` — Bundle config (productName, identifier, icons, bundle.targets)
- `src-tauri/src/lib.rs` — App entry point and `pub fn run()`

### External Refs (no specific ADRs yet)
- Tauri 2.x Windows bundle docs (NSIS, WebView2 bootstrapper modes) — researcher to query Context7/Tauri docs
- GitHub Actions `windows-latest` runner image notes — researcher to confirm preinstalled toolchain

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `path_fixer.rs` — Pattern for `cfg(unix)` / `cfg(not(unix))` module split. The same shape (no-op on Windows, real impl on Unix) applies to any other Mac-only init code.
- Existing `.icns` generation pipeline (sips + iconutil) — can be paralleled with ImageMagick or sips for `.ico`.
- `tauri.conf.json` already has a `bundle` block with PNG icons; adding `.ico` is a one-line addition.

### Established Patterns
- 20+ Rust files use `#[cfg(...)]` for platform-specific code. Conventions are inconsistent — some use `cfg(target_os = "macos")`, others `cfg(unix)`. Phase 52 should establish a convention (recommend: `cfg(target_os = "macos")` for Mac-specific, `cfg(target_os = "windows")` for Windows-specific, `cfg(unix)` only for "not Windows" guards).
- `tauri-plugin-pty` and `tauri-plugin-global-shortcut` are cross-platform — no work needed in this phase.
- App data dir is resolved via Tauri's `app_data_dir()` — already platform-aware. The bundle-ID rename will flow through automatically.

### Integration Points
- `src-tauri/Cargo.toml` for the `notify` feature fix
- `src-tauri/tauri.conf.json` for: bundle ID, NSIS config, WebView2 bootstrapper flag, `.ico` icon, long-path manifest
- New file: `.github/workflows/windows-build.yml` for the CI job
- New file: `.gitattributes` (or update existing) for LF enforcement
- New migration code: probably in `src-tauri/src/db/connection.rs` or alongside it — first-launch detection of old app-data dir under `com.element.app`

### Open for planner
- Branch strategy for the milestone (current branch is `gsd/v1.9-don-t-lose-the-plot` — not `v1.10`-named). The "milestone branch" referenced in D-05 needs to be created/named in plan-phase. Recommend cutting `v1.10/windows` from main when planning starts.
- Whether to add Windows job to existing macOS CI (if any) or split files. Currently `.github/workflows/` doesn't exist — fresh start.

</code_context>

<specifics>
## Specific Ideas

- The user is dogfooding a release build from `/Applications/Element.app` (memory: `project_dogfooding_release_build.md`). The bundle-ID rename **will affect the running dogfood install** — the migration code needs to ship before the rename, and the next `npm run tauri build` + reinstall will trigger the migration on the user's Mac. Plan-phase should sequence this correctly.
- The 2026-04-12 work-machine deadline already slipped 17 days. Phase 52 is the unblock — keep scope tight, don't over-engineer.

</specifics>

<deferred>
## Deferred Ideas

- **arm64 Windows builds** — defer until a real ARM Windows user appears. v1.10 ships x64 only.
- **Code signing** — locked deferred for v1.10 (per STATE.md). Will revisit when SmartScreen friction becomes a real blocker.
- **Custom self-hosted updater CDN** — GitHub Releases is enough through v1.10. Revisit if download/bandwidth becomes a problem.
- **Higher-resolution app icon (1024×1024 source)** — current `.icns`/`.ico` are upscaled from 256×256. Tracked as polish.
- **Windows 10 support** — deferred per STATE.md. Win 11 only for v1.10.
- **Automated UI smoke test in the Windows VM** — out of scope; manual verification is fine for v1.10. Phase 56 is the dogfood gate.

</deferred>

---

*Phase: 52-windows-build-foundation*
*Context gathered: 2026-04-29*
