use std::sync::{Arc, Mutex};
use tauri::{
    menu::{Menu, MenuItem, SubmenuBuilder},
    tray::TrayIconBuilder,
    Emitter, Listener, Manager,
};
use tokio_cron_scheduler::JobScheduler;

mod ai;
mod commands;
mod credentials;
mod db;
mod engine;
mod heartbeat;
mod models;
mod knowledge;
mod path_fixer;
mod plugins;
mod scheduling;
#[cfg(test)]
mod test_fixtures;

use commands::ai_commands::*;
use commands::calendar_commands::*;
use commands::cli_commands::*;
use commands::credential_commands::*;
use commands::error_log_commands::*;
use commands::execution_commands::*;
use commands::file_explorer_commands::*;
use commands::heartbeat_commands::*;
use commands::hub_chat_commands::*;
// Knowledge commands removed in Phase 42 rework.
// All knowledge operations now route through dispatch_plugin_skill.
use commands::manifest_commands::*;
use commands::notification_commands::*;
use commands::onboarding_commands::*;
use commands::phase_commands::*;
use commands::planning_sync_commands::*;
use commands::plugin_commands::*;
use commands::project_commands::*;
use commands::schedule_commands::*;
use commands::scheduling_commands::*;
use commands::shell_commands::*;
use commands::task_commands::*;
use commands::test_data_commands::*;
use commands::theme_commands::*;
use commands::workflow_commands::*;
use db::connection::Database;

pub fn run() {
    path_fixer::fix_path_from_login_shell();

    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            // Initialize database
            let db = Database::new(app.handle())?;
            let db_arc = Arc::new(Mutex::new(db));
            app.manage(db_arc.clone());

            // Initialize plugin host
            let app_data_dir = app
                .handle()
                .path()
                .app_data_dir()
                .map_err(|e| Box::new(e) as Box<dyn std::error::Error>)?;
            let plugins_dir = app_data_dir.join("plugins");
            std::fs::create_dir_all(&plugins_dir)?;

            let db_file_path = app_data_dir.join("element.db");
            let mut plugin_host = plugins::PluginHost::new(plugins_dir, app_data_dir.clone());
            plugin_host.set_db_path(db_file_path);
            plugin_host.scan_and_load();
            if let Err(e) = plugin_host.start_watching() {
                eprintln!("Failed to start plugin watcher: {}", e);
            }
            app.manage(Mutex::new(plugin_host));

            // Initialize knowledge engine as Arc (owned by SkillHandlerRegistry)
            let knowledge_dir = app_data_dir.join(".knowledge");
            let knowledge_engine = std::sync::Arc::new(knowledge::KnowledgeEngine::new(knowledge_dir));

            // Create SkillHandlerRegistry and register knowledge handler
            let mut handler_registry = plugins::skill_handler::SkillHandlerRegistry::new();
            let knowledge_handler = plugins::core::knowledge::KnowledgeSkillHandler::new(
                knowledge_engine.clone(),
                db_arc.clone(),
                std::sync::Arc::new(ai::gateway::AiGateway::new()),
            );
            handler_registry.register("core-knowledge", std::sync::Arc::new(knowledge_handler));
            app.manage(handler_registry);

            // Initialize credential manager
            let secret_store = credentials::keychain::SqliteSecretStore::new(db_arc.clone());
            let cred_manager = credentials::CredentialManager::new(
                db_arc,
                Box::new(secret_store),
            );
            app.manage(Mutex::new(cred_manager));

            // Initialize AI gateway
            app.manage(ai::gateway::AiGateway::new());

            // Initialize hub chat cancellation flag
            app.manage(commands::hub_chat_commands::HubChatCancelFlag(Arc::new(
                std::sync::atomic::AtomicBool::new(false),
            )));

            // Initialize manifest state (context manifest for AI briefing)
            app.manage(models::manifest::ManifestState {
                cached: std::sync::Arc::new(std::sync::Mutex::new(String::new())),
            });

            // Initialize heartbeat state
            app.manage(heartbeat::HeartbeatState {
                latest_assessment: std::sync::Arc::new(std::sync::Mutex::new(None)),
                running: std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false)),
            });

            // Spawn debounced manifest rebuilder and manage the trigger
            let rebuild_tx =
                commands::manifest_commands::spawn_manifest_rebuilder(app.handle().clone());
            app.manage(models::manifest::ManifestRebuildTrigger(rebuild_tx));

            // Initialize file watcher state
            app.manage(FileWatcherState {
                watcher: std::sync::Mutex::new(None),
            });

            // Initialize plan watcher state (for AI onboarding)
            app.manage(PlanWatcherState(std::sync::Mutex::new(None)));

            // Initialize planning sync watcher state (for .planning/ folder sync)
            app.manage(PlanningWatcherState {
                watcher: std::sync::Mutex::new(None),
                last_hash: std::sync::Mutex::new(None),
            });

            // Initialize scheduler state (will be populated after async init)
            app.manage(Arc::new(tokio::sync::Mutex::new(None::<JobScheduler>)));

            // Spawn scheduler initialization
            let app_handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                match engine::scheduler::init_scheduler(app_handle).await {
                    Ok(_sched) => { /* Scheduler stored in app state by init_scheduler */ }
                    Err(e) => eprintln!("Failed to init scheduler: {}", e),
                }
            });

            // Backend event bus listener for notification:create (Phase 21 agent integration point)
            let notif_app = app.handle().clone();
            let notif_db = app
                .state::<std::sync::Arc<std::sync::Mutex<Database>>>()
                .inner()
                .clone();
            app.listen("notification:create", move |event: tauri::Event| {
                if let Ok(input) = serde_json::from_str::<
                    models::notification::CreateNotificationInput,
                >(event.payload())
                {
                    let title = input.title.clone();
                    let body = input.body.clone();
                    let priority = input.priority.clone();
                    if let Ok(db) = notif_db.lock() {
                        if let Ok(notification) = db.create_notification(input) {
                            let _ = db.prune_notifications(100);
                            if priority == "critical" {
                                use tauri_plugin_notification::NotificationExt;
                                let _ = notif_app
                                    .notification()
                                    .builder()
                                    .title(&title)
                                    .body(&body)
                                    .show();
                            }
                            let _ = notif_app.emit("notification:created", &notification);
                        }
                    }
                }
            });

            // System tray
            let quit = MenuItem::with_id(app, "quit", "Quit Element", true, None::<&str>)?;
            let show = MenuItem::with_id(app, "show", "Show Element", true, None::<&str>)?;
            let tray_menu = Menu::with_items(app, &[&show, &quit])?;

            TrayIconBuilder::new()
                .menu(&tray_menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "quit" => app.exit(0),
                    "show" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    _ => {}
                })
                .build(app)?;

            // Window menu (macOS: first submenu is the app menu)
            let app_menu = SubmenuBuilder::new(app, "Element")
                .about(None)
                .separator()
                .quit()
                .build()?;

            let file_menu = SubmenuBuilder::new(app, "File")
                .text("new-project", "New Project")
                .text("new-task", "New Task")
                .separator()
                .close_window()
                .build()?;

            let edit_menu = SubmenuBuilder::new(app, "Edit")
                .undo()
                .redo()
                .separator()
                .cut()
                .copy()
                .paste()
                .select_all()
                .build()?;

            let menu = Menu::with_items(app, &[&app_menu, &file_menu, &edit_menu])?;
            app.set_menu(menu)?;

            app.on_menu_event(move |app_handle, event| match event.id().0.as_str() {
                "new-project" => {
                    let _ = app_handle.emit("menu-new-project", ());
                }
                "new-task" => {
                    let _ = app_handle.emit("menu-new-task", ());
                }
                _ => {}
            });

            // Start background calendar sync (every 5 minutes)
            let sync_handle = app.handle().clone();
            plugins::core::calendar::start_background_sync(sync_handle);

            // Start background heartbeat (deadline risk monitoring)
            let heartbeat_handle = app.handle().clone();
            heartbeat::spawn_heartbeat(heartbeat_handle);

            Ok(())
        })
        .plugin(tauri_plugin_oauth::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_pty::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            create_project,
            list_projects,
            get_project,
            update_project,
            update_project_goal,
            update_project_goal_deadline,
            delete_project,
            create_task,
            list_tasks,
            get_task,
            update_task,
            update_task_status,
            delete_task,
            add_tag_to_task,
            remove_tag_from_task,
            list_tags,
            get_todays_tasks,
            get_task_detail,
            get_execution_history,
            get_execution_logs,
            create_workflow,
            list_workflows,
            get_workflow,
            update_workflow,
            delete_workflow,
            promote_task_to_workflow,
            get_workflow_runs,
            get_step_results,
            run_workflow,
            retry_workflow_step,
            create_schedule,
            get_schedule_for_workflow,
            update_schedule,
            toggle_schedule,
            delete_schedule,
            get_next_run_times,
            list_plugins,
            get_plugin,
            enable_plugin,
            disable_plugin,
            reload_plugin,
            scan_plugins,
            open_plugins_directory,
            dispatch_plugin_skill,
            list_plugin_skills,
            purge_plugin_directory,
            execute_step,
            list_credentials,
            create_credential,
            get_credential_secret,
            update_credential,
            delete_credential,
            list_calendar_accounts,
            connect_google_calendar,
            connect_outlook_calendar,
            sync_calendar,
            sync_all_calendars,
            disconnect_calendar,
            list_calendar_events,
            sync_all_if_stale,
            list_ai_providers,
            add_ai_provider,
            remove_ai_provider,
            set_default_provider,
            test_provider_connection,
            list_provider_models,
            ai_assist_task,
            get_work_hours,
            save_work_hours,
            generate_schedule,
            apply_schedule,
            get_meeting_load,
            get_capacity_projection,
            run_cli_tool,
            write_agent_file,
            resolve_mcp_server_path,
            create_theme,
            list_themes,
            update_theme,
            delete_theme,
            reorder_themes,
            get_theme_item_counts,
            assign_project_theme,
            assign_task_theme,
            list_standalone_tasks,
            list_overdue_stale_tasks,
            list_tasks_by_theme,
            create_phase,
            list_phases,
            update_phase,
            delete_phase,
            reorder_phases,
            link_project_directory,
            set_task_phase,
            list_directory,
            open_file_in_editor,
            reveal_in_file_manager,
            start_file_watcher,
            stop_file_watcher,
            generate_skill_file,
            start_plan_watcher,
            stop_plan_watcher,
            parse_plan_output,
            batch_create_plan,
            batch_create_tasks,
            generate_context_file,
            get_app_setting,
            set_app_setting,
            validate_cli_tool,
            set_planning_tier,
            sync_planning_roadmap,
            start_planning_watcher,
            stop_planning_watcher,
            create_notification,
            list_notifications,
            mark_notification_read,
            mark_all_notifications_read,
            clear_all_notifications,
            get_unread_count,
            hub_chat_send,
            hub_chat_stop,
            build_context_manifest,
            generate_briefing,
            generate_context_summary,
            execute_bot_shell,
            search_tasks,
            list_calendar_events_for_range,
            get_available_slots,
            create_work_block,
            move_work_block,
            delete_work_block,
            list_work_blocks,
            get_heartbeat_config,
            set_heartbeat_config,
            trigger_heartbeat,
            get_heartbeat_status,
            log_errors,
            seed_test_data,
            clear_test_data,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
