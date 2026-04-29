# Roadmap — v1.10 "Ship to Windows"

**Milestone:** v1.10 Ship to Windows
**Granularity:** standard
**Phases:** 5 (Phase 52 → Phase 56)
**Requirements mapped:** 35 / 35

## Phases

- [ ] **Phase 52: Windows Build Foundation** — App compiles and ships as an installer that runs on Windows 11
- [ ] **Phase 53: Runtime Parity on Windows** — PTY, shell, file-watcher, OAuth, and secrets work identically to macOS
- [ ] **Phase 54: Test Scenario Registry** — Five named seedable scenarios power dogfooding and bug-report resets
- [ ] **Phase 55: First-Run Onboarding Wizard** — New users reach a working app through a gated 5-step modal
- [ ] **Phase 56: Auto-Update & Work-Machine Acceptance** — Creator uses Element end-to-end on the real work Windows machine

## Phase Details

### Phase 52: Windows Build Foundation
**Goal**: A downloadable Windows installer builds in CI and launches Element on a clean Windows 11 machine.
**Depends on**: Nothing (milestone entry point)
**Requirements**: WIN-01, WIN-02, WIN-03, WIN-04, WIN-06, WIN-07
**Success Criteria** (what must be TRUE):
  1. `cargo check --target x86_64-pc-windows-msvc` completes with zero errors (the `notify` macos_fsevent leak and any other cfg leaks are fixed)
  2. GitHub Actions `windows-latest` job produces a downloadable NSIS `.exe` artifact on every push to the milestone branch
  3. Installing the `.exe` on a fresh Windows 11 VM launches Element (WebView2 bootstrapper auto-installs if missing) and shows the hub
  4. A Start Menu shortcut with `icon.ico`, a working uninstaller, and a registered AUMID appear after install
  5. No `/` path separators remain in path-join code; `.gitattributes` enforces LF on source + `.md`; long-path manifest flag is set
**Plans**: TBD
**Gate**: Installer runs on a Windows 11 VM (VM is sufficient at this phase; real-machine install is deferred to Phase 56).

### Phase 53: Runtime Parity on Windows
**Goal**: Every core runtime subsystem — terminal, shell, file-watcher, OAuth, secrets, sidecar — behaves correctly on Windows.
**Depends on**: Phase 52
**Requirements**: WIN-05, PTY-01, PTY-02, PTY-03, PTY-04, PTY-05, PTY-06, SEC-01, SEC-02, SEC-03
**Success Criteria** (what must be TRUE):
  1. Opening a project terminal on Windows launches `pwsh.exe` (falling back to `powershell.exe`, then `cmd.exe`) via ConPTY with correct ANSI rendering of Claude CLI output
  2. Closing a terminal session reaps the entire process tree — no orphan `cmd.exe` / `pwsh.exe` survive (verified via Task Manager)
  3. Google/Outlook OAuth completes on Windows without firewall errors, using `127.0.0.1` + a randomized ephemeral port with retry on `EADDRINUSE` and an actionable timeout
  4. SQLite lives under `%LOCALAPPDATA%`, config under `%APPDATA%`, and OAuth tokens round-trip through Windows Credential Manager (per-token split under the 2560-byte limit)
  5. MCP sidecar starts on Windows using the bundled Node runtime (no user install) and `discover_tests`, `run_tests`, `wiki_query` all return results
  6. Shell-invoking Rust code uses an argv allowlist (no bare `bash`/`sh`, no metacharacter blocklist); file-watcher debounce (200-500 ms) tolerates Windows file locking during editor/AV writes
**Plans**: TBD
**Gate**: Core loop — open project, terminal spawn, AI CLI invocation, file write, OAuth sync — works E2E on a Windows 11 VM.

### Phase 54: Test Scenario Registry
**Goal**: Any of five named scenarios can be seeded on demand and cleanly reset without schema drift.
**Depends on**: Phase 52 (no PTY dependency; sequenced after Phase 53 as solo-dev discipline, but technically parallelizable)
**Requirements**: SCEN-01, SCEN-02, SCEN-03, SCEN-04, SCEN-05, SCEN-06, SCEN-07, SCEN-08
**Success Criteria** (what must be TRUE):
  1. User can pick any of the five named scenarios — empty, fresh-start, overdue-crunch, blocked-project, calendar-heavy — from a Settings picker and see the app state reflect it within seconds
  2. A demo-mode banner appears whenever a non-empty scenario is active
  3. Switching scenarios wipes all prior data in a single transaction walking `sqlite_master` (including plugin-owned tables) while heartbeat and agent queue are paused via a global write lock
  4. Every seed uses a `relativeDate()` helper and `appLocalDataDir()` — nothing breaks when loaded on a different machine, OS, or date, and the `[TEST] ` prefix convention is preserved
  5. Seeders invoke current Tauri commands (not raw INSERTs), so migrations track automatically; CI loads every seed against HEAD schema
**Plans**: TBD
**UI hint**: yes
**Gate**: Each of the five scenarios loads cleanly, switches between without residue, and passes schema-drift CI.

### Phase 55: First-Run Onboarding Wizard
**Goal**: A new user landing in Element for the first time is walked through a gated 5-step modal that leaves the app configured and usable.
**Depends on**: Phase 54 (wizard's scenario-seed step consumes the registry)
**Requirements**: ONB-01, ONB-02, ONB-03, ONB-04, ONB-05, ONB-06, ONB-07
**Success Criteria** (what must be TRUE):
  1. On first launch the 5-step modal (Welcome → AI CLI detect → Calendar OAuth optional → Scenario seed optional → Done) gates `App.tsx` and cannot be unintentionally bypassed
  2. Closing the app mid-wizard and relaunching resumes at the exact step (`onboarding.status` persisted in `app_settings` as `in_progress:step_N`)
  3. Every optional step has a working Skip button; skipped features degrade gracefully and a "Complete setup" banner links back later
  4. AI CLI detection finds `claude` via `where.exe` on Windows / `which` on macOS, and offers a manual path-entry fallback when it is not on PATH
  5. Pre-flight checks (Node, git, CLI) render as advisory green/yellow/red chips with "Continue anyway" — never blocking — and the wizard is re-runnable from Settings and via `--reset-onboarding`
  6. Backend module is named `first_run_commands.rs` (no collision with the existing `onboarding_commands.rs` used for project-planning onboarding)
**Plans**: TBD
**UI hint**: yes
**Gate**: Wizard completes on a fresh install on both macOS and Windows; resume-on-relaunch verified on both.

### Phase 56: Auto-Update & Work-Machine Acceptance
**Goal**: The creator installs Element on the real work Windows machine, completes onboarding, and runs a full project session — the non-negotiable dogfooding gate.
**Depends on**: Phases 52, 53, 54, 55
**Requirements**: WIN-08, ACC-01, ACC-02, ACC-03
**Success Criteria** (what must be TRUE):
  1. The unsigned NSIS installer runs on the creator's actual work Windows machine after clicking "More info → Run anyway" and Element launches
  2. The first-run wizard completes end-to-end on the work machine (AI CLI detected or manually pathed, first briefing renders against real data)
  3. At least one real "Open AI" session on the work machine drives Claude CLI through the embedded terminal end-to-end, with file edits persisting and the hub reacting to changes
  4. `tauri-plugin-updater` is wired to a self-hosted update manifest; a test version bump is pulled and applied successfully on Windows
**Plans**: TBD
**Gate** (non-negotiable): The creator is actually using Element for real work on the Windows work machine.

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 52. Windows Build Foundation | 0/? | Not started | - |
| 53. Runtime Parity on Windows | 0/? | Not started | - |
| 54. Test Scenario Registry | 0/? | Not started | - |
| 55. First-Run Onboarding Wizard | 0/? | Not started | - |
| 56. Auto-Update & Work-Machine Acceptance | 0/? | Not started | - |

## Coverage Validation

- WIN: 01, 02, 03, 04, 05, 06, 07, 08 → 8/8 mapped
  - Phase 52: WIN-01, WIN-02, WIN-03, WIN-04, WIN-06, WIN-07
  - Phase 53: WIN-05
  - Phase 56: WIN-08
- PTY: 01, 02, 03, 04, 05, 06 → 6/6 mapped (all Phase 53)
- SEC: 01, 02, 03 → 3/3 mapped (all Phase 53)
- ONB: 01, 02, 03, 04, 05, 06, 07 → 7/7 mapped (all Phase 55)
- SCEN: 01, 02, 03, 04, 05, 06, 07, 08 → 8/8 mapped (all Phase 54)
- ACC: 01, 02, 03 → 3/3 mapped (all Phase 56)

**Total: 35 / 35 requirements mapped to exactly one phase. No orphans. No duplicates.**
