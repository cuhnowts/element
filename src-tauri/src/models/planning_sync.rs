// Planning sync: ROADMAP.md parser, content hashing, and DB sync engine

use regex::Regex;
use sha2::{Digest, Sha256};

use crate::db::connection::Database;

/// A parsed phase from ROADMAP.md
#[allow(dead_code)] // fields populated during ROADMAP.md parsing
#[derive(Debug, Clone)]
pub struct ParsedPhase {
    pub number: String,
    pub name: String,
    pub description: String,
    pub tasks: Vec<ParsedTask>,
    pub sort_order: i32,
    pub is_complete: bool,
}

/// A parsed task (success criterion) from ROADMAP.md
#[derive(Debug, Clone)]
pub struct ParsedTask {
    pub title: String,
    pub is_complete: bool,
}

/// Result of parsing a ROADMAP.md file
#[derive(Debug)]
pub struct ParseResult {
    pub phases: Vec<ParsedPhase>,
}

/// Result of syncing parsed data to the database
#[derive(Debug, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncResult {
    pub phase_count: i32,
    pub task_count: i32,
}

/// Parse a ROADMAP.md file into phases and tasks.
///
/// Extracts `### Phase N: Name` headers, `**Goal**: description` lines,
/// and success criteria checkboxes as tasks. Skips backlog phases (999.x).
pub fn parse_roadmap(content: &str) -> Result<ParseResult, String> {
    let phase_header_re = Regex::new(r"^### Phase (\d+(?:\.\d+)?): (.+)$").unwrap();
    let goal_re = Regex::new(r"^\*\*Goal\*\*\s*:\s*(.+)$").unwrap();
    // Match both checkbox format "  1. [x] Text" and plain format "  1. Text"
    let criterion_checkbox_re = Regex::new(r"^\s+\d+\.\s+\[([ xX])\]\s+(.+)$").unwrap();
    let criterion_plain_re = Regex::new(r"^\s+\d+\.\s+(.+)$").unwrap();
    let backlog_re = Regex::new(r"^## Backlog|^### Phase 999").unwrap();
    // Progress table row: | N. Name | vX.Y | M/N | Complete | date |
    let progress_re =
        Regex::new(r"^\|\s*(\d+(?:\.\d+)?)\.\s*.+?\|\s*v[\d.]+\s*\|\s*\d+/\d+\s*\|\s*(\w+)")
            .unwrap();

    // First pass: extract completion status from progress table
    let mut completed_phases: std::collections::HashSet<String> = std::collections::HashSet::new();
    for line in content.lines() {
        if let Some(caps) = progress_re.captures(line) {
            let phase_num = caps[1].to_string();
            let status = caps[2].to_string();
            if status == "Complete" {
                completed_phases.insert(phase_num);
            }
        }
    }

    // Second pass: extract phase details
    let mut phases = Vec::new();
    let mut current_phase: Option<ParsedPhase> = None;
    let mut in_success_criteria = false;
    let mut in_backlog = false;
    let mut sort_order = 0i32;

    for line in content.lines() {
        // Skip everything after backlog starts
        if backlog_re.is_match(line) {
            in_backlog = true;
        }
        if in_backlog {
            continue;
        }

        if let Some(caps) = phase_header_re.captures(line) {
            // Save previous phase
            if let Some(phase) = current_phase.take() {
                phases.push(phase);
            }
            let number = caps[1].to_string();
            let is_complete = completed_phases.contains(&number);
            current_phase = Some(ParsedPhase {
                name: format!("Phase {}: {}", &number, caps[2].trim()),
                number,
                description: String::new(),
                tasks: Vec::new(),
                sort_order,
                is_complete,
            });
            sort_order += 1;
            in_success_criteria = false;
        } else if let Some(caps) = goal_re.captures(line) {
            if let Some(ref mut phase) = current_phase {
                phase.description = caps[1].trim().to_string();
            }
        } else if line.contains("**Success Criteria**") {
            in_success_criteria = true;
        } else if in_success_criteria {
            if let Some(caps) = criterion_checkbox_re.captures(line) {
                let is_complete = &caps[1] == "x" || &caps[1] == "X";
                let title = caps[2].trim().to_string();
                if let Some(ref mut phase) = current_phase {
                    phase.tasks.push(ParsedTask { title, is_complete });
                }
            } else if let Some(caps) = criterion_plain_re.captures(line) {
                let title = caps[1].trim().to_string();
                if let Some(ref mut phase) = current_phase {
                    // If the phase itself is complete, mark all tasks complete
                    phase.tasks.push(ParsedTask {
                        title,
                        is_complete: phase.is_complete,
                    });
                }
            } else if !line.trim().is_empty() && !line.starts_with("  ") {
                in_success_criteria = false;
            }
        }
    }

    // Don't forget the last phase
    if let Some(phase) = current_phase {
        phases.push(phase);
    }

    if phases.is_empty() {
        return Err("No phases found in ROADMAP.md".to_string());
    }

    Ok(ParseResult { phases })
}

/// Compute SHA-256 hash of content, returning lowercase hex string.
pub fn compute_content_hash(content: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(content.as_bytes());
    format!("{:x}", hasher.finalize())
}

/// Sync parsed ROADMAP data to the database using full-replace strategy.
///
/// Deletes all existing `source='sync'` phases and tasks for the project,
/// then inserts new ones from the parse result. Runs in a single transaction.
pub fn sync_roadmap_to_db(
    db: &Database,
    project_id: &str,
    result: &ParseResult,
) -> Result<SyncResult, String> {
    let tx = db
        .conn()
        .unchecked_transaction()
        .map_err(|e| e.to_string())?;

    // Snapshot user-mutable state on existing synced tasks so it survives
    // full-replace. Keyed on (phase_name, task_title). ROADMAP.md checkbox
    // flips still win for the pending↔complete transition; everything else
    // (skipped status, due/scheduled dates) is preserved.
    struct PreservedState {
        status: String,
        due_date: Option<String>,
        scheduled_date: Option<String>,
    }
    let mut preserved: std::collections::HashMap<(String, String), PreservedState> =
        std::collections::HashMap::new();
    {
        let mut stmt = tx
            .prepare(
                "SELECT p.name, t.title, t.status, t.due_date, t.scheduled_date
                 FROM tasks t
                 JOIN phases p ON t.phase_id = p.id
                 WHERE t.project_id = ?1 AND t.source = 'sync'",
            )
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map(rusqlite::params![project_id], |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, String>(1)?,
                    row.get::<_, String>(2)?,
                    row.get::<_, Option<String>>(3)?,
                    row.get::<_, Option<String>>(4)?,
                ))
            })
            .map_err(|e| e.to_string())?;
        for row in rows {
            let (phase_name, title, status, due_date, scheduled_date) =
                row.map_err(|e| e.to_string())?;
            preserved.insert(
                (phase_name, title),
                PreservedState {
                    status,
                    due_date,
                    scheduled_date,
                },
            );
        }
    }

    // Delete existing synced tasks first (before phases, due to FK)
    tx.execute(
        "DELETE FROM tasks WHERE project_id = ?1 AND source = 'sync'",
        rusqlite::params![project_id],
    )
    .map_err(|e| e.to_string())?;

    // Delete existing synced phases
    tx.execute(
        "DELETE FROM phases WHERE project_id = ?1 AND source = 'sync'",
        rusqlite::params![project_id],
    )
    .map_err(|e| e.to_string())?;

    let mut phase_count = 0i32;
    let mut task_count = 0i32;

    for parsed_phase in &result.phases {
        let phase_id = uuid::Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        tx.execute(
            "INSERT INTO phases (id, project_id, name, sort_order, source, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, 'sync', ?5, ?6)",
            rusqlite::params![phase_id, project_id, parsed_phase.name, parsed_phase.sort_order, now, now],
        )
        .map_err(|e| e.to_string())?;
        phase_count += 1;

        for task in &parsed_phase.tasks {
            let task_id = uuid::Uuid::new_v4().to_string();
            let checkbox_status = if task.is_complete {
                "complete"
            } else {
                "pending"
            };

            // Restore user-mutable state if this task existed before the sync.
            // - ROADMAP flipping [ ]↔[x] wins for complete vs. pending.
            // - 'skipped' is user-only (not in ROADMAP) and must persist.
            // - due_date / scheduled_date are user-only and must persist.
            let prior = preserved.get(&(parsed_phase.name.clone(), task.title.clone()));
            let (status, due_date, scheduled_date) = match prior {
                Some(p) => {
                    let status = if p.status == "skipped" {
                        "skipped".to_string()
                    } else {
                        checkbox_status.to_string()
                    };
                    (status, p.due_date.clone(), p.scheduled_date.clone())
                }
                None => (checkbox_status.to_string(), None, None),
            };

            tx.execute(
                "INSERT INTO tasks (id, project_id, phase_id, title, description, context, status, priority, source, due_date, scheduled_date, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, '', '', ?5, 'medium', 'sync', ?6, ?7, ?8, ?8)",
                rusqlite::params![task_id, project_id, phase_id, task.title, status, due_date, scheduled_date, now],
            )
            .map_err(|e| e.to_string())?;
            task_count += 1;
        }
    }

    tx.commit().map_err(|e| e.to_string())?;

    Ok(SyncResult {
        phase_count,
        task_count,
    })
}

#[cfg(test)]
mod tests {
    use crate::db::connection::Database;
    use crate::models::project::CreateProjectInput;
    use crate::test_fixtures::setup_test_db;

    fn create_test_project(db: &Database) -> String {
        let project = db
            .create_project(CreateProjectInput {
                name: "Test Project".into(),
                description: None,
            })
            .unwrap();
        project.id
    }

    fn sample_roadmap() -> &'static str {
        r#"# Roadmap: Test Project

## Phases

### Phase 1: Desktop Shell
**Goal**: Build the core desktop application shell
**Success Criteria** (what must be TRUE):
  1. [ ] App window launches with correct title
  2. [x] Menu bar has File and Edit menus
  3. [ ] System tray icon appears

### Phase 2: Task Foundation
**Goal**: Implement basic task CRUD operations
**Success Criteria** (what must be TRUE):
  1. [x] User can create a task
  2. [x] User can list tasks
  3. [ ] User can delete a task

### Phase 3: Workflows
**Goal**: Add workflow automation
**Success Criteria** (what must be TRUE):
  1. [ ] User can create workflows
  2. [ ] User can run workflows
"#
    }

    #[test]
    fn test_parse_roadmap_extracts_phase_names() {
        let result = super::parse_roadmap(sample_roadmap()).unwrap();
        assert_eq!(result.phases.len(), 3);
        assert_eq!(result.phases[0].name, "Phase 1: Desktop Shell");
        assert_eq!(result.phases[1].name, "Phase 2: Task Foundation");
        assert_eq!(result.phases[2].name, "Phase 3: Workflows");
    }

    #[test]
    fn test_parse_roadmap_extracts_goal_as_description() {
        let result = super::parse_roadmap(sample_roadmap()).unwrap();
        assert_eq!(
            result.phases[0].description,
            "Build the core desktop application shell"
        );
        assert_eq!(
            result.phases[1].description,
            "Implement basic task CRUD operations"
        );
    }

    #[test]
    fn test_parse_roadmap_extracts_success_criteria_as_tasks() {
        let result = super::parse_roadmap(sample_roadmap()).unwrap();
        assert_eq!(result.phases[0].tasks.len(), 3);
        assert_eq!(
            result.phases[0].tasks[0].title,
            "App window launches with correct title"
        );
        assert!(!result.phases[0].tasks[0].is_complete);
    }

    #[test]
    fn test_parse_roadmap_maps_checkbox_state() {
        let result = super::parse_roadmap(sample_roadmap()).unwrap();
        // Phase 1: [ ], [x], [ ]
        assert!(!result.phases[0].tasks[0].is_complete);
        assert!(result.phases[0].tasks[1].is_complete);
        assert!(!result.phases[0].tasks[2].is_complete);
        // Phase 2: [x], [x], [ ]
        assert!(result.phases[1].tasks[0].is_complete);
        assert!(result.phases[1].tasks[1].is_complete);
        assert!(!result.phases[1].tasks[2].is_complete);
    }

    #[test]
    fn test_parse_roadmap_skips_backlog_phases() {
        let content = r#"
### Phase 1: Active Phase
**Goal**: Do active work
**Success Criteria** (what must be TRUE):
  1. [ ] Active task

### Phase 999.1: Backlog Phase
**Goal**: Deferred work
**Success Criteria** (what must be TRUE):
  1. [ ] Backlog task

### Phase 999.2: Another Backlog
**Goal**: More deferred
**Success Criteria** (what must be TRUE):
  1. [ ] Another backlog task
"#;
        let result = super::parse_roadmap(content).unwrap();
        assert_eq!(result.phases.len(), 1);
        assert_eq!(result.phases[0].name, "Phase 1: Active Phase");
    }

    #[test]
    fn test_parse_roadmap_returns_err_when_no_phases() {
        let content = "# Just a title\n\nSome text without any phases.";
        let result = super::parse_roadmap(content);
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("No phases found"));
    }

    #[test]
    fn test_parse_roadmap_handles_realistic_format() {
        let content = r#"# Roadmap: Element

## Overview

Element is a desktop task orchestration platform.

## Phases

### v1.2 Intelligent Planning (Phases 12-16)

### Phase 12: CLI Settings and Schema Foundation
**Goal**: Users can configure their AI terminal tool
**Depends on**: Phase 11
**Requirements**: CLI-01, CLI-02
**Success Criteria** (what must be TRUE):
  1. [x] User can open Settings, enter a custom CLI command
  2. [x] App checks whether the configured CLI tool exists
  3. [ ] User's planning tier choice persists per-project
**Plans**: 2 plans

### Phase 13: Adaptive Context Builder
**Goal**: The AI context file intelligently adapts its content
**Success Criteria** (what must be TRUE):
  1. [ ] Context file for a project with no plan contains planning instructions
  2. [x] A project with 50+ tasks generates a context file that summarizes
**Plans**: 1 plan

## Backlog

### Phase 999.1: Windows Fixes (BACKLOG)
**Goal**: Fix platform-specific code
**Success Criteria** (what must be TRUE):
  1. [ ] Should not appear
"#;
        let result = super::parse_roadmap(content).unwrap();
        assert_eq!(result.phases.len(), 2);
        assert_eq!(
            result.phases[0].name,
            "Phase 12: CLI Settings and Schema Foundation"
        );
        assert_eq!(result.phases[0].tasks.len(), 3);
        assert!(result.phases[0].tasks[0].is_complete);
        assert!(result.phases[0].tasks[1].is_complete);
        assert!(!result.phases[0].tasks[2].is_complete);
        assert_eq!(result.phases[1].name, "Phase 13: Adaptive Context Builder");
        assert_eq!(result.phases[1].tasks.len(), 2);
    }

    #[test]
    fn test_compute_content_hash_consistent() {
        let hash1 = super::compute_content_hash("test content");
        let hash2 = super::compute_content_hash("test content");
        assert_eq!(hash1, hash2);
        assert!(!hash1.is_empty());
    }

    #[test]
    fn test_compute_content_hash_different_for_different_input() {
        let hash1 = super::compute_content_hash("content A");
        let hash2 = super::compute_content_hash("content B");
        assert_ne!(hash1, hash2);
    }

    #[test]
    fn test_sync_roadmap_to_db_inserts_and_returns_counts() {
        let db = setup_test_db();
        let project_id = create_test_project(&db);
        let parsed = super::parse_roadmap(sample_roadmap()).unwrap();

        let result = super::sync_roadmap_to_db(&db, &project_id, &parsed).unwrap();
        assert_eq!(result.phase_count, 3);
        assert_eq!(result.task_count, 8); // 3 + 3 + 2

        // Verify phases in DB
        let phases = db.list_phases(&project_id).unwrap();
        let sync_phases: Vec<_> = phases.iter().filter(|p| p.source == "sync").collect();
        assert_eq!(sync_phases.len(), 3);
    }

    #[test]
    fn test_sync_roadmap_to_db_sets_source_sync() {
        let db = setup_test_db();
        let project_id = create_test_project(&db);
        let parsed = super::parse_roadmap(sample_roadmap()).unwrap();

        super::sync_roadmap_to_db(&db, &project_id, &parsed).unwrap();

        let phases = db.list_phases(&project_id).unwrap();
        for phase in &phases {
            assert_eq!(phase.source, "sync");
        }

        let tasks = db.list_tasks(&project_id).unwrap();
        for task in &tasks {
            assert_eq!(task.source, "sync");
        }
    }

    #[test]
    fn test_sync_roadmap_to_db_does_not_affect_user_records() {
        let db = setup_test_db();
        let project_id = create_test_project(&db);

        // Create a user phase and task first
        use crate::models::phase::CreatePhaseInput;
        use crate::models::task::CreateTaskInput;

        db.create_phase(CreatePhaseInput {
            project_id: project_id.clone(),
            name: "User Phase".into(),
        })
        .unwrap();

        db.create_task(CreateTaskInput {
            project_id: Some(project_id.clone()),
            theme_id: None,
            title: "User Task".into(),
            description: None,
            context: None,
            priority: None,
            external_path: None,
            due_date: None,
            scheduled_date: None,
            scheduled_time: None,
            duration_minutes: None,
            recurrence_rule: None,
            estimated_minutes: None,
            phase_id: None,
        })
        .unwrap();

        // Now sync
        let parsed = super::parse_roadmap(sample_roadmap()).unwrap();
        super::sync_roadmap_to_db(&db, &project_id, &parsed).unwrap();

        // User records should still exist
        let phases = db.list_phases(&project_id).unwrap();
        let user_phases: Vec<_> = phases.iter().filter(|p| p.source == "user").collect();
        assert_eq!(user_phases.len(), 1);
        assert_eq!(user_phases[0].name, "User Phase");

        let tasks = db.list_tasks(&project_id).unwrap();
        let user_tasks: Vec<_> = tasks.iter().filter(|t| t.source == "user").collect();
        assert_eq!(user_tasks.len(), 1);
        assert_eq!(user_tasks[0].title, "User Task");
    }

    #[test]
    fn test_sync_preserves_user_state_across_resync() {
        use crate::models::task::TaskStatus;
        let db = setup_test_db();
        let project_id = create_test_project(&db);
        let parsed = super::parse_roadmap(sample_roadmap()).unwrap();

        // Initial sync creates synced tasks.
        super::sync_roadmap_to_db(&db, &project_id, &parsed).unwrap();

        // Pick three synced tasks and mutate user-mutable fields.
        let tasks = db.list_tasks(&project_id).unwrap();
        let sync_tasks: Vec<_> = tasks.iter().filter(|t| t.source == "sync").collect();
        assert!(sync_tasks.len() >= 3);

        let skip_id = sync_tasks[0].id.clone();
        let skip_title = sync_tasks[0].title.clone();
        let reschedule_id = sync_tasks[1].id.clone();
        let reschedule_title = sync_tasks[1].title.clone();
        let keep_id = sync_tasks[2].id.clone();
        let keep_title = sync_tasks[2].title.clone();

        db.update_task_status(&skip_id, TaskStatus::Skipped)
            .unwrap();

        db.conn()
            .execute(
                "UPDATE tasks SET due_date = '2030-01-01', scheduled_date = '2030-01-01' WHERE id = ?1",
                rusqlite::params![reschedule_id],
            )
            .unwrap();

        // Simulate Keep: clear due_date (it was NULL originally, so seed one first).
        db.conn()
            .execute(
                "UPDATE tasks SET due_date = '2029-01-01' WHERE id = ?1",
                rusqlite::params![keep_id],
            )
            .unwrap();
        db.conn()
            .execute(
                "UPDATE tasks SET due_date = NULL WHERE id = ?1",
                rusqlite::params![keep_id],
            )
            .unwrap();

        // Re-sync the same ROADMAP. User state must survive.
        super::sync_roadmap_to_db(&db, &project_id, &parsed).unwrap();

        let after = db.list_tasks(&project_id).unwrap();
        let skipped = after.iter().find(|t| t.title == skip_title).unwrap();
        assert_eq!(skipped.status, TaskStatus::Skipped, "skip must persist");

        let rescheduled = after.iter().find(|t| t.title == reschedule_title).unwrap();
        assert_eq!(rescheduled.due_date.as_deref(), Some("2030-01-01"));
        assert_eq!(rescheduled.scheduled_date.as_deref(), Some("2030-01-01"));

        let kept = after.iter().find(|t| t.title == keep_title).unwrap();
        assert_eq!(kept.due_date, None, "keep-cleared due_date must stay null");
    }

    #[test]
    fn test_parse_roadmap_assigns_sequential_sort_order() {
        let result = super::parse_roadmap(sample_roadmap()).unwrap();
        assert_eq!(result.phases[0].sort_order, 0);
        assert_eq!(result.phases[1].sort_order, 1);
        assert_eq!(result.phases[2].sort_order, 2);
    }
}
