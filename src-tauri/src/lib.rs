use std::fs;
use tauri::Manager;
use tauri::menu::{MenuBuilder, MenuItemBuilder};
use tauri::tray::{TrayIconBuilder, TrayIconEvent};
use tauri_plugin_sql::{Migration, MigrationKind};

#[tauri::command]
fn export_database(app: tauri::AppHandle, dest_path: String) -> Result<(), String> {
    let app_data = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let db_path = app_data.join("tric.db");
    fs::copy(&db_path, &dest_path).map_err(|e| format!("Export failed: {}", e))?;
    Ok(())
}

#[tauri::command]
fn import_database(app: tauri::AppHandle, src_path: String) -> Result<(), String> {
    let app_data = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let db_path = app_data.join("tric.db");
    let backup_path = app_data.join("tric.db.backup");

    // Backup current DB
    if db_path.exists() {
        fs::copy(&db_path, &backup_path).map_err(|e| format!("Backup failed: {}", e))?;
    }

    // Replace with imported DB
    fs::copy(&src_path, &db_path).map_err(|e| format!("Import failed: {}", e))?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![
        Migration {
            version: 1,
            description: "create_tables",
            sql: include_str!("../migrations/001_create_tables.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "v2_migration",
            sql: include_str!("../migrations/002_v2_migration.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "settings",
            sql: include_str!("../migrations/003_settings.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 4,
            description: "task_notes",
            sql: include_str!("../migrations/004_task_notes.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 5,
            description: "fix_shortcut_defaults",
            sql: include_str!("../migrations/005_fix_shortcut_defaults.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 6,
            description: "add_indexes",
            sql: include_str!("../migrations/006_add_indexes.sql"),
            kind: MigrationKind::Up,
        },
    ];

    tauri::Builder::default()
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:tric.db", migrations)
                .build(),
        )
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![export_database, import_database])
        .setup(|app| {
            // Enable logging: Info in dev, Warn in release
            let log_level = if cfg!(debug_assertions) {
                log::LevelFilter::Info
            } else {
                log::LevelFilter::Warn
            };
            app.handle().plugin(
                tauri_plugin_log::Builder::default()
                    .level(log_level)
                    .build(),
            )?;

            // --- System Tray ---
            let open_item = MenuItemBuilder::with_id("open", "Open TriC").build(app)?;
            let quit_item = MenuItemBuilder::with_id("quit", "Quit").build(app)?;
            let tray_menu = MenuBuilder::new(app)
                .item(&open_item)
                .separator()
                .item(&quit_item)
                .build()?;

            let _tray = TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("TriC")
                .menu(&tray_menu)
                .on_menu_event(|app: &tauri::AppHandle, event| {
                    let id = event.id().as_ref();
                    match id {
                        "open" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray: &tauri::tray::TrayIcon, event| {
                    if let TrayIconEvent::Click { .. } = event {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                })
                .build(app)?;

            Ok(())
        })
        .on_window_event(|window, event| {
            // Intercept main window close: hide to tray instead of quitting
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "main" {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
