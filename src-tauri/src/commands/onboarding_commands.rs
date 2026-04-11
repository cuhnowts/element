use std::path::PathBuf;
use std::sync::Mutex as StdMutex;

use tauri::{AppHandle, Emitter, State};

use crate::db::connection::Database;

/// Managed state for the plan file watcher
pub struct PlanWatcherState(
    pub StdMutex<Option<notify_debouncer_mini::Debouncer<notify::RecommendedWatcher>>>,
);

#[tauri::command]
pub async fn generate_skill_file(
    project_dir: String,
    project_name: String,
    scope: String,
    goals: String,
) -> Result<String, String> {
    let element_dir = PathBuf::from(&project_dir).join(".element");
    std::fs::create_dir_all(&element_dir)
        .map_err(|e| format!("Failed to create .element dir: {}", e))?;

    // Delete stale plan-output.json if it exists
    let output_path = element_dir.join("plan-output.json");
    if output_path.exists() {
        std::fs::remove_file(&output_path)
            .map_err(|e| format!("Failed to remove stale plan output: {}", e))?;
    }

    let content =
        crate::models::onboarding::generate_skill_file_content(&project_name, &scope, &goals);
    let skill_path = element_dir.join("onboard.md");
    std::fs::write(&skill_path, &content)
        .map_err(|e| format!("Failed to write skill file: {}", e))?;
    Ok(skill_path.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn start_plan_watcher(
    app: AppHandle,
    watcher_state: State<'_, PlanWatcherState>,
    project_dir: String,
) -> Result<(), String> {
    use notify_debouncer_mini::new_debouncer;
    use std::time::Duration;

    let element_dir = PathBuf::from(&project_dir).join(".element");
    std::fs::create_dir_all(&element_dir).map_err(|e| e.to_string())?;

    let app_handle = app.clone();
    let mut debouncer = new_debouncer(
        Duration::from_millis(500),
        move |events: Result<Vec<notify_debouncer_mini::DebouncedEvent>, notify::Error>| {
            if let Ok(events) = events {
                for event in events {
                    if event.path.file_name() == Some(std::ffi::OsStr::new("plan-output.json")) {
                        if let Ok(content) = std::fs::read_to_string(&event.path) {
                            match crate::models::onboarding::parse_plan_output_file(&content) {
                                Ok(plan) => {
                                    let _ = app_handle.emit("plan-output-detected", &plan);
                                }
                                Err(e) => {
                                    let _ = app_handle.emit("plan-output-error", &e);
                                }
                            }
                        }
                        break;
                    }
                }
            }
        },
    )
    .map_err(|e| e.to_string())?;

    debouncer
        .watcher()
        .watch(&element_dir, notify::RecursiveMode::NonRecursive)
        .map_err(|e| e.to_string())?;

    let mut state = watcher_state.0.lock().map_err(|e| e.to_string())?;
    *state = Some(debouncer);
    Ok(())
}

#[tauri::command]
pub async fn stop_plan_watcher(watcher_state: State<'_, PlanWatcherState>) -> Result<(), String> {
    let mut state = watcher_state.0.lock().map_err(|e| e.to_string())?;
    *state = None; // Drop the debouncer, stops watching
    Ok(())
}

#[tauri::command]
pub async fn parse_plan_output(
    project_dir: String,
) -> Result<crate::models::onboarding::PlanOutput, String> {
    let path = PathBuf::from(&project_dir)
        .join(".element")
        .join("plan-output.json");
    let content =
        std::fs::read_to_string(&path).map_err(|e| format!("Failed to read plan output: {}", e))?;
    crate::models::onboarding::parse_plan_output_file(&content)
}

#[derive(Debug, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BatchCreateResult {
    pub phase_count: i32,
    pub task_count: i32,
}

#[tauri::command]
pub async fn batch_create_plan(
    app: AppHandle,
    state: State<'_, std::sync::Arc<std::sync::Mutex<Database>>>,
    project_id: String,
    phases: Vec<crate::models::onboarding::PendingPhaseInput>,
) -> Result<BatchCreateResult, String> {
    let db = state.lock().map_err(|e| e.to_string())?;
    let tx = db
        .conn()
        .unchecked_transaction()
        .map_err(|e| e.to_string())?;

    let mut phase_count = 0i32;
    let mut task_count = 0i32;

    for (i, phase) in phases.iter().enumerate() {
        let phase_id = uuid::Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        tx.execute(
            "INSERT INTO phases (id, project_id, name, sort_order, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            rusqlite::params![phase_id, project_id, phase.name, i as i32, now, now],
        )
        .map_err(|e| e.to_string())?;
        phase_count += 1;

        for task in &phase.tasks {
            let task_id = uuid::Uuid::new_v4().to_string();
            let task_now = chrono::Utc::now().to_rfc3339();
            tx.execute(
                "INSERT INTO tasks (id, project_id, phase_id, title, description, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                rusqlite::params![
                    task_id,
                    project_id,
                    phase_id,
                    task.title,
                    task.description.as_deref().unwrap_or(""),
                    task_now,
                    task_now
                ],
            )
            .map_err(|e| e.to_string())?;
            task_count += 1;
        }
    }

    tx.commit().map_err(|e| e.to_string())?;
    let result = BatchCreateResult {
        phase_count,
        task_count,
    };
    let _ = app.emit("plan-saved", &project_id);
    Ok(result)
}

#[tauri::command]
pub async fn get_app_setting(
    state: State<'_, std::sync::Arc<std::sync::Mutex<Database>>>,
    key: String,
) -> Result<Option<String>, String> {
    let db = state.lock().map_err(|e| e.to_string())?;
    db.get_app_setting(&key).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn batch_create_tasks(
    app: AppHandle,
    state: State<'_, std::sync::Arc<std::sync::Mutex<Database>>>,
    project_id: String,
    tasks: Vec<crate::models::onboarding::PendingTaskInput>,
) -> Result<BatchCreateResult, String> {
    let db = state.lock().map_err(|e| e.to_string())?;
    let tx = db
        .conn()
        .unchecked_transaction()
        .map_err(|e| e.to_string())?;

    let mut task_count = 0i32;
    for task in &tasks {
        let task_id = uuid::Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        tx.execute(
            "INSERT INTO tasks (id, project_id, phase_id, title, description, created_at, updated_at) VALUES (?1, ?2, NULL, ?3, ?4, ?5, ?6)",
            rusqlite::params![task_id, project_id, task.title, task.description.as_deref().unwrap_or(""), now, now],
        )
        .map_err(|e| e.to_string())?;
        task_count += 1;
    }

    tx.commit().map_err(|e| e.to_string())?;
    let _ = app.emit("plan-saved", &project_id);
    Ok(BatchCreateResult {
        phase_count: 0,
        task_count,
    })
}

#[tauri::command]
pub async fn generate_context_file(
    state: State<'_, std::sync::Arc<std::sync::Mutex<Database>>>,
    project_id: String,
    tier_override: Option<String>,
    description_override: Option<String>,
) -> Result<String, String> {
    let db = state.lock().map_err(|e| e.to_string())?;

    let project = db
        .get_project(&project_id)
        .map_err(|e| format!("Failed to get project: {}", e))?;

    // Auto-determine tier at execution time (per D-04, D-06)
    let auto_tier = {
        let conn = db.conn();
        let total_tasks: usize = conn
            .prepare("SELECT COUNT(*) FROM tasks t JOIN phases p ON t.phase_id = p.id WHERE p.project_id = ?1 AND (p.sort_order IS NULL OR p.sort_order < 999)")
            .map_err(|e| e.to_string())?
            .query_row(rusqlite::params![&project.id], |row| row.get::<_, usize>(0))
            .unwrap_or(0);
        let completed_tasks: usize = conn
            .prepare("SELECT COUNT(*) FROM tasks t JOIN phases p ON t.phase_id = p.id WHERE p.project_id = ?1 AND t.status = 'complete' AND (p.sort_order IS NULL OR p.sort_order < 999)")
            .map_err(|e| e.to_string())?
            .query_row(rusqlite::params![&project.id], |row| row.get::<_, usize>(0))
            .unwrap_or(0);
        let has_phases: bool = conn
            .prepare("SELECT COUNT(*) FROM phases WHERE project_id = ?1 AND (sort_order IS NULL OR sort_order < 999)")
            .map_err(|e| e.to_string())?
            .query_row(rusqlite::params![&project.id], |row| row.get::<_, usize>(0))
            .map(|count| count > 1)
            .unwrap_or(false);
        crate::scheduling::capacity::determine_execution_tier(total_tasks, completed_tasks, has_phases).to_string()
    };
    let tier = tier_override.unwrap_or(auto_tier.clone());
    // Persist auto-determined tier for UI display (TierBadge)
    let _ = db.set_planning_tier(&project.id, Some(&auto_tier));
    let effective_description = description_override.unwrap_or_else(|| project.description.clone());

    let directory_path = project
        .directory_path
        .ok_or_else(|| "Project has no linked directory".to_string())?;

    let phases = db
        .list_phases(&project_id)
        .map_err(|e| format!("Failed to list phases: {}", e))?;

    let tasks = db
        .list_tasks(&project_id)
        .map_err(|e| format!("Failed to list tasks: {}", e))?;

    // Build context data
    let mut phase_data: Vec<crate::models::onboarding::PhaseContextData> = Vec::new();
    let mut unassigned_tasks: Vec<crate::models::onboarding::TaskContextData> = Vec::new();
    let mut total_tasks = 0usize;
    let mut completed_tasks = 0usize;
    let mut in_progress_tasks = 0usize;

    // Group tasks by phase
    let mut tasks_by_phase: std::collections::HashMap<String, Vec<&crate::models::task::Task>> =
        std::collections::HashMap::new();
    let mut no_phase_tasks: Vec<&crate::models::task::Task> = Vec::new();

    for task in &tasks {
        total_tasks += 1;
        if task.status == crate::models::task::TaskStatus::Complete {
            completed_tasks += 1;
        } else if task.status == crate::models::task::TaskStatus::InProgress {
            in_progress_tasks += 1;
        }

        match &task.phase_id {
            Some(pid) => {
                tasks_by_phase.entry(pid.clone()).or_default().push(task);
            }
            None => {
                no_phase_tasks.push(task);
            }
        }
    }

    for phase in &phases {
        let phase_tasks = tasks_by_phase.get(&phase.id).cloned().unwrap_or_default();
        let completed = phase_tasks
            .iter()
            .filter(|t| t.status == crate::models::task::TaskStatus::Complete)
            .count();
        let total = phase_tasks.len();

        phase_data.push(crate::models::onboarding::PhaseContextData {
            name: phase.name.clone(),
            sort_order: phase.sort_order,
            tasks: phase_tasks
                .iter()
                .map(|t| crate::models::onboarding::TaskContextData {
                    title: t.title.clone(),
                    status: t.status.to_string(),
                    description: t.description.clone(),
                })
                .collect(),
            completed,
            total,
        });
    }

    for task in &no_phase_tasks {
        unassigned_tasks.push(crate::models::onboarding::TaskContextData {
            title: task.title.clone(),
            status: task.status.to_string(),
            description: task.description.clone(),
        });
    }

    let is_empty = phases.is_empty() && tasks.is_empty();

    let context_data = crate::models::onboarding::ProjectContextData {
        project_name: project.name,
        project_description: effective_description,
        phases: phase_data,
        unassigned_tasks,
        total_tasks,
        completed_tasks,
        in_progress_tasks,
        is_empty,
    };

    let cli_tool = db
        .get_app_setting("cli_command")
        .map_err(|e| format!("Failed to get CLI setting: {}", e))?
        .unwrap_or_else(|| "claude".to_string());

    let content =
        crate::models::onboarding::generate_context_file_content(&context_data, &tier, &cli_tool);

    // Write to .element/context.md
    let element_dir = PathBuf::from(&directory_path).join(".element");
    std::fs::create_dir_all(&element_dir)
        .map_err(|e| format!("Failed to create .element dir: {}", e))?;

    let context_path = element_dir.join("context.md");
    std::fs::write(&context_path, &content)
        .map_err(|e| format!("Failed to write context file: {}", e))?;

    Ok(context_path.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn set_app_setting(
    state: State<'_, std::sync::Arc<std::sync::Mutex<Database>>>,
    key: String,
    value: String,
) -> Result<(), String> {
    let db = state.lock().map_err(|e| e.to_string())?;
    db.set_app_setting(&key, &value).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn validate_cli_tool(command: String) -> Result<bool, String> {
    use tokio::process::Command as TokioCommand;

    let result = tokio::time::timeout(
        std::time::Duration::from_secs(5),
        TokioCommand::new(&command)
            .arg("--version")
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .status(),
    )
    .await;

    match result {
        Ok(Ok(status)) => Ok(status.success()),
        Ok(Err(_)) => Ok(false), // Command not found or failed to spawn
        Err(_) => Ok(false),     // Timeout
    }
}

#[tauri::command]
pub fn set_planning_tier(
    project_id: String,
    tier: Option<String>,
    db: State<'_, std::sync::Arc<std::sync::Mutex<Database>>>,
) -> Result<crate::models::project::Project, String> {
    let db = db.lock().map_err(|e| e.to_string())?;
    db.set_planning_tier(&project_id, tier.as_deref())
        .map_err(|e| e.to_string())
}
