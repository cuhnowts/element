use std::sync::{Arc, Mutex};
use tauri::State;

use crate::db::connection::Database;
use crate::models::manifest::ManifestRebuildTrigger;
use crate::models::project::CreateProjectInput;
use crate::models::task::{CreateTaskInput, TaskPriority};

/// Prefix used to identify test data for easy cleanup.
const TEST_PREFIX: &str = "[TEST] ";

/// Insert realistic test data for UAT verification.
///
/// Creates projects with tasks in various states (overdue, blocked, approaching-deadline,
/// recently-completed) and calendar events. All test data is prefixed with "[TEST] "
/// for easy identification and cleanup via `clear_test_data`.
#[tauri::command]
pub async fn seed_test_data(
    state: State<'_, Arc<Mutex<Database>>>,
    rebuild_trigger: State<'_, ManifestRebuildTrigger>,
) -> Result<SeedResult, String> {
    let db = state.lock().map_err(|e| e.to_string())?;
    let conn = db.conn();
    let today = chrono::Local::now().date_naive();
    let now_str = chrono::Utc::now().to_rfc3339();

    let mut project_count = 0u32;
    let mut task_count = 0u32;
    let mut event_count = 0u32;

    // --- Theme ---
    let theme_id = uuid::Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO themes (id, name, color, sort_order, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        rusqlite::params![theme_id, format!("{}Work Projects", TEST_PREFIX), "#3b82f6", 100, now_str, now_str],
    ).map_err(|e| e.to_string())?;

    // --- Project 1: Overdue with approaching deadline ---
    let p1 = db.create_project(CreateProjectInput {
        name: format!("{}Website Redesign", TEST_PREFIX),
        description: Some("Redesign company website with new brand guidelines".into()),
    }).map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE projects SET theme_id = ?1, goal = ?2, goal_deadline = ?3 WHERE id = ?4",
        rusqlite::params![theme_id, "Launch redesigned website", (today + chrono::Duration::days(2)).to_string(), p1.id],
    ).map_err(|e| e.to_string())?;
    project_count += 1;

    // Phase 1 (complete)
    let ph1_1 = create_test_phase(conn, &p1.id, &format!("{}Design Mockups", TEST_PREFIX), 1, &now_str)?;
    // Phase 2 (in progress)
    let ph1_2 = create_test_phase(conn, &p1.id, &format!("{}Frontend Build", TEST_PREFIX), 2, &now_str)?;
    // Phase 3 (pending)
    let _ph1_3 = create_test_phase(conn, &p1.id, &format!("{}QA & Launch", TEST_PREFIX), 3, &now_str)?;

    // Phase 1 tasks (all complete)
    for title in &["Homepage wireframe", "Mobile responsive layout", "Brand color integration"] {
        create_test_task(&db, &p1.id, Some(&ph1_1), &format!("{}{}", TEST_PREFIX, title), "complete", None, None, Some(TaskPriority::High))?;
        task_count += 1;
    }

    // Phase 2 tasks (mixed - overdue)
    create_test_task(&db, &p1.id, Some(&ph1_2), &format!("{}Hero section component", TEST_PREFIX), "complete", None, None, Some(TaskPriority::High))?;
    task_count += 1;
    create_test_task(&db, &p1.id, Some(&ph1_2), &format!("{}Navigation bar responsive", TEST_PREFIX), "in-progress",
        Some((today - chrono::Duration::days(1)).to_string()), None, Some(TaskPriority::Urgent))?;
    task_count += 1;
    create_test_task(&db, &p1.id, Some(&ph1_2), &format!("{}Footer with sitemap links", TEST_PREFIX), "pending",
        Some((today + chrono::Duration::days(1)).to_string()), Some(45), Some(TaskPriority::Medium))?;
    task_count += 1;

    // --- Project 2: On-track with tasks ---
    let p2 = db.create_project(CreateProjectInput {
        name: format!("{}API Integration", TEST_PREFIX),
        description: Some("Integrate third-party payment and notification APIs".into()),
    }).map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE projects SET theme_id = ?1, goal = ?2, goal_deadline = ?3 WHERE id = ?4",
        rusqlite::params![theme_id, "Ship payment + notification APIs", (today + chrono::Duration::days(14)).to_string(), p2.id],
    ).map_err(|e| e.to_string())?;
    project_count += 1;

    let ph2_1 = create_test_phase(conn, &p2.id, &format!("{}Payment Gateway", TEST_PREFIX), 1, &now_str)?;

    create_test_task(&db, &p2.id, Some(&ph2_1), &format!("{}Stripe webhook handler", TEST_PREFIX), "complete", None, None, Some(TaskPriority::High))?;
    task_count += 1;
    create_test_task(&db, &p2.id, Some(&ph2_1), &format!("{}Payment confirmation emails", TEST_PREFIX), "pending",
        Some((today + chrono::Duration::days(3)).to_string()), Some(60), Some(TaskPriority::Medium))?;
    task_count += 1;
    create_test_task(&db, &p2.id, Some(&ph2_1), &format!("{}Refund flow implementation", TEST_PREFIX), "pending",
        Some((today + chrono::Duration::days(5)).to_string()), Some(90), Some(TaskPriority::Low))?;
    task_count += 1;

    // --- Project 3: Blocked ---
    let p3 = db.create_project(CreateProjectInput {
        name: format!("{}Mobile App Release", TEST_PREFIX),
        description: Some("Prepare and submit mobile app to stores".into()),
    }).map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE projects SET theme_id = ?1, goal = ?2, goal_deadline = ?3 WHERE id = ?4",
        rusqlite::params![theme_id, "Submit to App Store and Play Store", (today + chrono::Duration::days(7)).to_string(), p3.id],
    ).map_err(|e| e.to_string())?;
    project_count += 1;

    let ph3_1 = create_test_phase(conn, &p3.id, &format!("{}Store Submission", TEST_PREFIX), 1, &now_str)?;

    create_test_task(&db, &p3.id, Some(&ph3_1), &format!("{}App Store screenshots", TEST_PREFIX), "complete", None, None, Some(TaskPriority::High))?;
    task_count += 1;
    create_test_task(&db, &p3.id, Some(&ph3_1), &format!("{}Privacy policy update", TEST_PREFIX), "pending",
        Some((today - chrono::Duration::days(2)).to_string()), Some(30), Some(TaskPriority::Urgent))?;
    task_count += 1;
    create_test_task(&db, &p3.id, Some(&ph3_1), &format!("{}Beta tester feedback review", TEST_PREFIX), "pending",
        Some(today.to_string()), Some(120), Some(TaskPriority::Medium))?;
    task_count += 1;

    // --- Unassigned tasks (no project/phase) ---
    create_test_task(&db, &p1.id, None, &format!("{}Review analytics dashboard", TEST_PREFIX), "pending",
        Some((today + chrono::Duration::days(4)).to_string()), Some(30), Some(TaskPriority::Low))?;
    task_count += 1;

    // --- Calendar events for today and tomorrow ---
    let cal_account_id = format!("{}test-account", TEST_PREFIX);
    // Ensure a calendar account exists
    conn.execute(
        "INSERT OR IGNORE INTO calendar_accounts (id, provider, email, display_name, access_token, refresh_token, token_expires_at, sync_enabled, last_synced_at, created_at, updated_at) VALUES (?1, 'test', ?2, ?3, '', '', '', 1, ?4, ?4, ?4)",
        rusqlite::params![cal_account_id, format!("{}test@example.com", TEST_PREFIX), format!("{}Test Calendar", TEST_PREFIX), now_str],
    ).map_err(|e| e.to_string())?;

    let events = vec![
        (format!("{}Team Standup", TEST_PREFIX), today, "09:00", "09:30"),
        (format!("{}Design Review", TEST_PREFIX), today, "11:00", "12:00"),
        (format!("{}Lunch with Client", TEST_PREFIX), today, "12:30", "13:30"),
        (format!("{}Sprint Planning", TEST_PREFIX), today + chrono::Duration::days(1), "10:00", "11:00"),
        (format!("{}1:1 with Manager", TEST_PREFIX), today + chrono::Duration::days(1), "14:00", "14:30"),
    ];

    for (title, date, start, end) in &events {
        let evt_id = uuid::Uuid::new_v4().to_string();
        let start_time = format!("{}T{}:00", date, start);
        let end_time = format!("{}T{}:00", date, end);
        conn.execute(
            "INSERT OR REPLACE INTO calendar_events (id, account_id, title, description, location, start_time, end_time, all_day, attendees, status, updated_at) VALUES (?1, ?2, ?3, '', '', ?4, ?5, 0, '[]', 'confirmed', ?6)",
            rusqlite::params![evt_id, cal_account_id, title, start_time, end_time, now_str],
        ).map_err(|e| e.to_string())?;
        event_count += 1;
    }

    let _ = rebuild_trigger.0.try_send(());

    Ok(SeedResult {
        projects: project_count,
        tasks: task_count,
        calendar_events: event_count,
        message: format!("Seeded {} projects, {} tasks, {} calendar events. All prefixed with '{}'", project_count, task_count, event_count, TEST_PREFIX),
    })
}

/// Remove all test data created by `seed_test_data`.
/// Deletes anything with the "[TEST] " prefix.
#[tauri::command]
pub async fn clear_test_data(
    state: State<'_, Arc<Mutex<Database>>>,
    rebuild_trigger: State<'_, ManifestRebuildTrigger>,
) -> Result<ClearResult, String> {
    let db = state.lock().map_err(|e| e.to_string())?;
    let conn = db.conn();
    let prefix = format!("{}%", TEST_PREFIX);

    // Order matters: tasks → phases → projects → themes, calendar
    let tasks_deleted = conn.execute(
        "DELETE FROM tasks WHERE title LIKE ?1", rusqlite::params![prefix],
    ).map_err(|e| e.to_string())?;

    let phases_deleted = conn.execute(
        "DELETE FROM phases WHERE name LIKE ?1", rusqlite::params![prefix],
    ).map_err(|e| e.to_string())?;

    let projects_deleted = conn.execute(
        "DELETE FROM projects WHERE name LIKE ?1", rusqlite::params![prefix],
    ).map_err(|e| e.to_string())?;

    let themes_deleted = conn.execute(
        "DELETE FROM themes WHERE name LIKE ?1", rusqlite::params![prefix],
    ).map_err(|e| e.to_string())?;

    let events_deleted = conn.execute(
        "DELETE FROM calendar_events WHERE title LIKE ?1", rusqlite::params![prefix],
    ).map_err(|e| e.to_string())?;

    // Clean up test calendar account
    let accounts_deleted = conn.execute(
        "DELETE FROM calendar_accounts WHERE id LIKE ?1", rusqlite::params![prefix],
    ).map_err(|e| e.to_string())?;

    let _ = rebuild_trigger.0.try_send(());

    Ok(ClearResult {
        tasks: tasks_deleted,
        phases: phases_deleted,
        projects: projects_deleted,
        themes: themes_deleted,
        calendar_events: events_deleted,
        calendar_accounts: accounts_deleted,
    })
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SeedResult {
    pub projects: u32,
    pub tasks: u32,
    pub calendar_events: u32,
    pub message: String,
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClearResult {
    pub tasks: usize,
    pub phases: usize,
    pub projects: usize,
    pub themes: usize,
    pub calendar_events: usize,
    pub calendar_accounts: usize,
}

fn create_test_phase(
    conn: &rusqlite::Connection,
    project_id: &str,
    name: &str,
    sort_order: i32,
    now: &str,
) -> Result<String, String> {
    let id = uuid::Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO phases (id, project_id, name, sort_order, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        rusqlite::params![id, project_id, name, sort_order, now, now],
    ).map_err(|e| e.to_string())?;
    Ok(id)
}

#[allow(clippy::too_many_arguments)]
fn create_test_task(
    db: &Database,
    project_id: &str,
    phase_id: Option<&str>,
    title: &str,
    status: &str,
    due_date: Option<String>,
    estimated_minutes: Option<i32>,
    priority: Option<TaskPriority>,
) -> Result<(), String> {
    let input = CreateTaskInput {
        project_id: Some(project_id.to_string()),
        theme_id: None,
        title: title.to_string(),
        description: None,
        context: None,
        priority,
        external_path: None,
        due_date,
        scheduled_date: None,
        scheduled_time: None,
        duration_minutes: None,
        recurrence_rule: None,
        estimated_minutes,
        phase_id: phase_id.map(|s| s.to_string()),
    };
    let task = db.create_task(input).map_err(|e| e.to_string())?;

    // Update status if not pending
    if status != "pending" {
        db.conn().execute(
            "UPDATE tasks SET status = ?1 WHERE id = ?2",
            rusqlite::params![status, task.id],
        ).map_err(|e| e.to_string())?;
    }

    Ok(())
}
