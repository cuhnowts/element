use std::sync::{Arc, Mutex};
use std::time::Duration;

use chrono::{NaiveDate, Timelike};
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, State};

use crate::ai::gateway::AiGateway;
use crate::ai::types::CompletionRequest;
use crate::db::connection::Database;
use crate::models::manifest::{build_manifest_string, ManifestState};
use crate::models::scoring::{compute_scores, ScoringResult};
use crate::scheduling::time_blocks::find_open_blocks;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct CarryoverItem {
    task_title: String,
    goal_name: String,
    task_id: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct BriefingGoal {
    goal_name: String,
    project_name: String,
    progress_percent: f64,
    days_remaining: Option<i64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct DeadlineConflict {
    goal_name: String,
    hours_needed: f64,
    hours_available: f64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct TimeContext {
    meeting_count: i32,
    available_hours: f64,
    workday_hours: f64,
}

/// Build (or rebuild) the context manifest and cache it.
/// Returns the manifest markdown string.
#[tauri::command]
pub async fn build_context_manifest(
    db_state: State<'_, Arc<Mutex<Database>>>,
    manifest_state: State<'_, ManifestState>,
) -> Result<String, String> {
    let manifest = {
        let db = db_state.lock().map_err(|e| e.to_string())?;
        build_manifest_string(&db)?
    };

    {
        let mut cached = manifest_state.cached.lock().map_err(|e| e.to_string())?;
        *cached = manifest.clone();
    }

    Ok(manifest)
}

/// Compute carryover items from yesterday's incomplete scheduled work blocks.
fn compute_carryover(db: &Database, yesterday: &str) -> Vec<CarryoverItem> {
    let conn = db.conn();
    let mut stmt = match conn.prepare(
        "SELECT t.title, COALESCE(p.goal, p.name), t.id
         FROM scheduled_blocks sb
         JOIN tasks t ON sb.task_id = t.id
         JOIN projects p ON t.project_id = p.id
         WHERE sb.schedule_date = ?1
         AND sb.block_type = 'work'
         AND sb.task_id IS NOT NULL
         AND t.status NOT IN ('complete', 'skipped')
         GROUP BY t.id
         ORDER BY p.name, t.title"
    ) {
        Ok(s) => s,
        Err(_) => return Vec::new(),
    };
    let rows = stmt.query_map(rusqlite::params![yesterday], |row| {
        Ok(CarryoverItem {
            task_title: row.get(0)?,
            goal_name: row.get(1)?,
            task_id: row.get(2)?,
        })
    });
    match rows {
        Ok(r) => r.filter_map(|r| r.ok()).collect(),
        Err(_) => Vec::new(),
    }
}

/// Compute time context from work hours config and today's calendar events.
fn compute_time_context(db: &Database, today: NaiveDate) -> TimeContext {
    let work_hours = crate::heartbeat::read_work_hours_config(db)
        .unwrap_or_else(|_| crate::scheduling::types::WorkHoursConfig {
            start_time: "09:00".to_string(),
            end_time: "17:00".to_string(),
            work_days: vec!["mon".into(), "tue".into(), "wed".into(), "thu".into(), "fri".into()],
            buffer_minutes: 10,
            min_block_minutes: 30,
        });

    let events_map = crate::heartbeat::get_calendar_events_for_range(db, today, today)
        .unwrap_or_default();
    let day_events = events_map.get(&today).cloned().unwrap_or_default();

    let open_blocks = find_open_blocks(
        &work_hours,
        &day_events,
        work_hours.buffer_minutes,
        work_hours.min_block_minutes,
    );
    let available_minutes: i32 = open_blocks.iter().map(|b| b.duration_minutes).sum();
    let meeting_count = day_events.len() as i32;

    let start_parts: Vec<i32> = work_hours.start_time.split(':').filter_map(|s| s.parse().ok()).collect();
    let end_parts: Vec<i32> = work_hours.end_time.split(':').filter_map(|s| s.parse().ok()).collect();
    let workday_minutes = if start_parts.len() == 2 && end_parts.len() == 2 {
        (end_parts[0] * 60 + end_parts[1]) - (start_parts[0] * 60 + start_parts[1])
    } else {
        480
    };

    TimeContext {
        meeting_count,
        available_hours: (available_minutes as f64 / 60.0 * 10.0).round() / 10.0,
        workday_hours: workday_minutes as f64 / 60.0,
    }
}

/// Build goals list from scoring result with days remaining computation.
fn build_briefing_goals(scoring: &ScoringResult, today: NaiveDate) -> Vec<BriefingGoal> {
    scoring.projects.iter()
        .filter(|p| p.goal_name.is_some())
        .map(|p| {
            let days_remaining = p.goal_deadline.as_ref().and_then(|d| {
                NaiveDate::parse_from_str(d, "%Y-%m-%d").ok()
                    .map(|due| (due - today).num_days())
            });
            BriefingGoal {
                goal_name: p.goal_name.clone().unwrap_or_default(),
                project_name: p.name.clone(),
                progress_percent: p.goal_progress_percent.unwrap_or(0.0),
                days_remaining,
            }
        })
        .collect()
}

/// Detect deadline conflicts: goals with deadline within 3 days where available < needed.
fn compute_conflicts(db: &Database, goals: &[BriefingGoal], available_minutes: f64) -> Vec<DeadlineConflict> {
    let conn = db.conn();
    goals.iter()
        .filter(|g| g.days_remaining.map(|d| (0..=3).contains(&d)).unwrap_or(false))
        .filter_map(|g| {
            let remaining_minutes: i64 = conn.query_row(
                "SELECT COALESCE(SUM(t.estimated_minutes), 0)
                 FROM tasks t
                 JOIN projects p ON t.project_id = p.id
                 WHERE (p.goal = ?1 OR p.name = ?2)
                 AND t.status NOT IN ('complete', 'skipped')
                 AND t.estimated_minutes IS NOT NULL",
                rusqlite::params![g.goal_name, g.project_name],
                |row| row.get(0),
            ).unwrap_or(0);
            let hours_needed = remaining_minutes as f64 / 60.0;
            let hours_available = available_minutes / 60.0;
            if hours_needed > hours_available {
                Some(DeadlineConflict {
                    goal_name: g.goal_name.clone(),
                    hours_needed: (hours_needed * 10.0).round() / 10.0,
                    hours_available: (hours_available * 10.0).round() / 10.0,
                })
            } else {
                None
            }
        })
        .collect()
}

/// Generate an AI briefing by streaming LLM output as Tauri events.
///
/// Events emitted:
/// - `briefing-chunk`: each streamed text chunk (for progress indication)
/// - `briefing-data`: complete parsed JSON briefing data
/// - `briefing-complete`: when generation finishes successfully
/// - `briefing-error`: on failure or missing provider
#[tauri::command]
pub async fn generate_briefing(
    app: AppHandle,
    db_state: State<'_, Arc<Mutex<Database>>>,
    _manifest_state: State<'_, ManifestState>,
    gateway: State<'_, AiGateway>,
    heartbeat_state: State<'_, crate::heartbeat::HeartbeatState>,
) -> Result<(), String> {
    // Compute scored project data and structured briefing context from the scoring engine
    let (scoring_result, carryover, time_context, goals, conflicts) = {
        let db = db_state.lock().map_err(|e| e.to_string())?;
        let scoring = compute_scores(&db)?;

        let today = chrono::Local::now().date_naive();
        let yesterday = (today - chrono::Duration::days(1)).format("%Y-%m-%d").to_string();

        let carryover = compute_carryover(&db, &yesterday);
        let time_context = compute_time_context(&db, today);
        let goals = build_briefing_goals(&scoring, today);
        let available_minutes_f64 = time_context.available_hours * 60.0;
        let conflicts = compute_conflicts(&db, &goals, available_minutes_f64);

        (scoring, carryover, time_context, goals, conflicts)
    };

    // Serialize scoring result as JSON for the LLM user message
    let mut user_message =
        serde_json::to_string_pretty(&scoring_result).map_err(|e| e.to_string())?;

    // Prepend heartbeat risk summary if available
    {
        let assessment = heartbeat_state
            .latest_assessment
            .lock()
            .map_err(|e| e.to_string())?;
        if let Some(ref assessment) = *assessment {
            if !assessment.risks.is_empty() {
                user_message = format!(
                    "## Deadline Risk Alert\n\n{}\n\nAssessed at: {}\n\n---\n\n{}",
                    assessment.summary, assessment.assessed_at, user_message
                );
            }
        }
    }

    // Get provider (API provider first, falls back to CLI tool)
    let provider = {
        let db = db_state.lock().map_err(|e| e.to_string())?;
        match gateway.get_default_provider(&db) {
            Ok(p) => p,
            Err(_) => {
                let _ = app.emit(
                    "briefing-error",
                    "No AI provider or CLI tool configured. Add one in Settings to enable the daily briefing.",
                );
                return Ok(());
            }
        }
    };

    let request = CompletionRequest {
        system_prompt: build_briefing_system_prompt_json(),
        user_message,
        max_tokens: 1024,
        temperature: 0.7,
        tools: None,
        tool_results: None,
    };

    // Use non-streaming complete() to avoid channel/forwarder complexity
    let result = provider.complete(request).await;

    match result {
        Ok(response) => {
            let raw = response.content;
            let cleaned = strip_json_fences(&raw);

            match serde_json::from_str::<serde_json::Value>(cleaned) {
                Ok(mut parsed) => {
                    merge_project_ids(&mut parsed, &scoring_result);

                    // Inject structured data (NOT LLM-generated) per D-05, D-07, D-09
                    if !carryover.is_empty() {
                        parsed["carryover"] = serde_json::to_value(&carryover).unwrap_or_default();
                    }
                    if !goals.is_empty() {
                        parsed["goals"] = serde_json::to_value(&goals).unwrap_or_default();
                    }
                    if !conflicts.is_empty() {
                        parsed["conflicts"] = serde_json::to_value(&conflicts).unwrap_or_default();
                    }
                    parsed["timeContext"] = serde_json::to_value(&time_context).unwrap_or_default();

                    let final_json_string =
                        serde_json::to_string(&parsed).map_err(|e| e.to_string())?;
                    let _ = app.emit("briefing-data", &final_json_string);
                    let _ = app.emit("briefing-complete", ());
                }
                Err(_) => {
                    let _ = app.emit(
                        "briefing-error",
                        "Briefing could not be generated. The AI response was not valid JSON.",
                    );
                }
            }
            Ok(())
        }
        Err(e) => {
            let error_msg = e.to_string();
            let _ = app.emit("briefing-error", &error_msg);
            Ok(())
        }
    }
}

/// Generate a template-based context summary from scoring data (no LLM call).
/// Used for the greeting area (per D-04).
#[tauri::command]
pub async fn generate_context_summary(
    db_state: State<'_, Arc<Mutex<Database>>>,
) -> Result<String, String> {
    let db = db_state.lock().map_err(|e| e.to_string())?;
    let scoring = compute_scores(&db)?;

    let summary = if scoring.projects.is_empty() {
        "Nothing on the radar today. Enjoy the clear schedule.".to_string()
    } else {
        let busy_text = if scoring.busy_score > 0.8 {
            "Packed day"
        } else if scoring.busy_score > 0.5 {
            "Moderate day"
        } else {
            "Light day"
        };
        let meetings_text = if scoring.total_meetings > 0 {
            format!(
                "{} meeting{}",
                scoring.total_meetings,
                if scoring.total_meetings == 1 { "" } else { "s" }
            )
        } else {
            "no meetings".to_string()
        };
        let tasks_text = if scoring.total_tasks_due > 0 {
            format!(
                "{} task{} due",
                scoring.total_tasks_due,
                if scoring.total_tasks_due == 1 {
                    ""
                } else {
                    "s"
                }
            )
        } else {
            "nothing due".to_string()
        };
        format!("{} -- {} and {}.", busy_text, meetings_text, tasks_text)
    };

    Ok(summary)
}

/// Strip common JSON wrappers (```json ... ```) from LLM output.
fn strip_json_fences(raw: &str) -> &str {
    let trimmed = raw.trim();
    if let Some(after_fence) = trimmed.strip_prefix("```json") {
        // skip ```json
        if let Some(end) = after_fence.rfind("```") {
            return after_fence[..end].trim();
        }
    }
    if let Some(after_fence) = trimmed.strip_prefix("```") {
        if let Some(end) = after_fence.rfind("```") {
            return after_fence[..end].trim();
        }
    }
    trimmed
}

/// Merge projectId from scoring data into parsed JSON by matching project names.
fn merge_project_ids(parsed: &mut serde_json::Value, scoring: &ScoringResult) {
    if let Some(projects) = parsed.get_mut("projects") {
        if let Some(arr) = projects.as_array_mut() {
            for project in arr.iter_mut() {
                if let Some(name) = project.get("name").and_then(|n| n.as_str()) {
                    // Find matching scored project by name
                    if let Some(scored) = scoring.projects.iter().find(|sp| sp.name == name) {
                        project["projectId"] = serde_json::json!(scored.project_id);
                    }
                }
            }
        }
    }
}

/// Build a time-aware system prompt for the daily briefing that requests JSON output.
fn build_briefing_system_prompt_json() -> String {
    let hour = chrono::Local::now().hour();
    let time_context = if hour < 12 {
        "morning. Focus on planning the day ahead and highlighting top priorities."
    } else if hour < 17 {
        "afternoon. Focus on progress so far and what's left to accomplish today."
    } else {
        "evening. Focus on wrapping up and summarizing what was accomplished."
    };

    format!(
        "You are an executive briefing assistant. The user's current time is {}\n\
        \n\
        You will receive scored project data with tags, priorities, and metrics.\n\
        Your job is to narrate this data as a concise briefing.\n\
        \n\
        Output ONLY valid JSON matching this schema (no markdown fences, no extra text):\n\
        {{\n\
          \"summary\": \"1-2 sentence overview of the day\",\n\
          \"projects\": [\n\
            {{\n\
              \"name\": \"Project Name\",\n\
              \"projectId\": 123,\n\
              \"tags\": [\"overdue\", \"blocked\"],\n\
              \"blockers\": [\"Description of blocker\"],\n\
              \"deadlines\": [\"Task X due tomorrow\"],\n\
              \"wins\": [\"Completed Task Y yesterday\"],\n\
              \"goalName\": \"Goal name or null\",\n\
              \"goalProgressPercent\": 45\n\
            }}\n\
          ]\n\
        }}\n\
        \n\
        Rules:\n\
        - Keep the summary to 1-2 sentences. Tone: concise executive brief.\n\
        - Projects are already ranked by priority. Preserve the order.\n\
        - Each description should be a single readable sentence.\n\
        - Omit empty sections (if no blockers, omit the blockers array or leave empty).\n\
        - Do NOT add projects not present in the input data.\n\
        - Do NOT include markdown formatting in any field.\n\
        - The projectId field MUST match the projectId from the input data exactly.\n\
        - Include goalName and goalProgressPercent from the input data. If a project has a goal, include it. Otherwise use null.\n\
        - Do NOT generate carryover, conflicts, or timeContext fields -- those are computed separately.",
        time_context
    )
}

/// Spawn a background task that rebuilds the manifest cache on a debounced schedule.
///
/// Returns a sender that mutation commands can use to trigger a rebuild.
/// After receiving a trigger, waits 5 seconds, drains any additional triggers,
/// then rebuilds the manifest from the database.
pub fn spawn_manifest_rebuilder(app_handle: AppHandle) -> tokio::sync::mpsc::Sender<()> {
    let (tx, mut rx) = tokio::sync::mpsc::channel::<()>(16);

    tauri::async_runtime::spawn(async move {
        while rx.recv().await.is_some() {
            // Debounce: wait 5 seconds
            tokio::time::sleep(Duration::from_secs(5)).await;

            // Drain any additional triggers that arrived during the wait
            while rx.try_recv().is_ok() {}

            // Rebuild the manifest
            let db_state = app_handle.state::<Arc<Mutex<Database>>>();
            let manifest_state = app_handle.state::<ManifestState>();

            let result = {
                let db = match db_state.lock() {
                    Ok(db) => db,
                    Err(e) => {
                        eprintln!("Manifest rebuilder: failed to lock DB: {}", e);
                        continue;
                    }
                };
                build_manifest_string(&db)
            };

            match result {
                Ok(manifest) => {
                    if let Ok(mut cached) = manifest_state.cached.lock() {
                        *cached = manifest;
                    }
                }
                Err(e) => {
                    eprintln!("Manifest rebuilder: failed to build manifest: {}", e);
                }
            }
        }
    });

    tx
}

#[cfg(test)]
mod briefing_json_tests {
    use super::*;

    #[test]
    fn test_strip_json_fences_clean_json() {
        let input = r#"{"summary":"test"}"#;
        assert_eq!(strip_json_fences(input), input);
    }

    #[test]
    fn test_strip_json_fences_with_backticks() {
        let input = "```json\n{\"summary\":\"test\"}\n```";
        assert_eq!(strip_json_fences(input), r#"{"summary":"test"}"#);
    }

    #[test]
    fn test_strip_json_fences_with_plain_backticks() {
        let input = "```\n{\"summary\":\"test\"}\n```";
        assert_eq!(strip_json_fences(input), r#"{"summary":"test"}"#);
    }

    #[test]
    fn test_briefing_json_parse_valid() {
        let json_str = r#"{
            "summary": "Busy day ahead with 3 projects needing attention.",
            "projects": [
                {
                    "name": "Project Alpha",
                    "projectId": 1,
                    "tags": ["overdue", "blocked"],
                    "blockers": ["API integration stuck"],
                    "deadlines": ["Deploy by tomorrow"],
                    "wins": ["Completed auth module"]
                }
            ]
        }"#;
        let parsed: serde_json::Value = serde_json::from_str(json_str).unwrap();
        assert_eq!(
            parsed["summary"],
            "Busy day ahead with 3 projects needing attention."
        );
        let projects = parsed["projects"].as_array().unwrap();
        assert_eq!(projects.len(), 1);
        assert_eq!(projects[0]["name"], "Project Alpha");
        assert_eq!(projects[0]["tags"][0], "overdue");
        assert_eq!(projects[0]["blockers"][0], "API integration stuck");
    }

    #[test]
    fn test_briefing_json_parse_invalid() {
        let result = serde_json::from_str::<serde_json::Value>("not json");
        assert!(result.is_err());
    }

    #[test]
    fn test_merge_project_ids() {
        let scoring = ScoringResult {
            projects: vec![crate::models::scoring::ScoredProject {
                project_id: "abc-123".to_string(),
                name: "My Project".to_string(),
                priority_score: 100.0,
                tags: vec![],
                blockers: vec![],
                deadlines: vec![],
                wins: vec![],
                goal_name: None,
                goal_deadline: None,
                goal_progress_percent: None,
            }],
            busy_score: 0.5,
            total_meetings: 1,
            total_tasks_due: 2,
        };

        let mut parsed: serde_json::Value = serde_json::from_str(
            r#"{"summary":"test","projects":[{"name":"My Project","projectId":0}]}"#,
        )
        .unwrap();

        merge_project_ids(&mut parsed, &scoring);

        assert_eq!(parsed["projects"][0]["projectId"], "abc-123");
    }
}
