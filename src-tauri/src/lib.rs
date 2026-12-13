mod app_info;
mod app_repair;
mod app_update;
mod background_coordinator;
mod background_runtime;
mod backups;
mod cef_debug;
mod cursor;
mod elevated;
mod elevated_batch;
mod folder_sharing;
mod game;
mod game_icon;
mod game_optimizer;
mod game_scan;
mod input_method;
mod ipc_error;
mod logger;
mod network_repair;
mod online;
mod package_breakaway;
mod port_forwarding;
mod portable_update;
mod preset_link;
mod razer_polling;
mod rdp;
mod registry;
mod stdio_tee;
mod system;
mod tray;
mod user;
mod utils;
mod window_corners;
mod windows_shell;

use crate::app_info::get_app_info;
use crate::app_repair::{diagnose_app_repair_check, repair_app_issues};
use crate::background_coordinator::BackgroundCoordinator;
#[cfg(all(windows, debug_assertions))]
use crate::background_runtime::BackgroundRuntimeStore;
use crate::background_runtime::{
    background_runtime_configure, background_runtime_get, background_runtime_main_window_ready,
    background_runtime_set_autostart, background_runtime_set_beta_features,
    background_runtime_set_locale, background_runtime_update_razer, destroy_main_window,
    ensure_main_window, LaunchMode,
};
use crate::backups::{
    backups_explorer_registry, backups_port_forwarding, backups_port_forwarding_default_path,
    check_backups_explorer_registry, explorer_folder, explorer_registry_path, load_port_forwarding,
};
use crate::cursor::{get_cursor_position, restore_cursor_position};
use crate::elevated::{is_elevated, restart_request_elevation};
use crate::folder_sharing::{
    apply_local_share, close_smb_open_file, close_smb_session, connect_remote_share,
    disconnect_remote_server, disconnect_remote_share, discover_network_devices,
    get_local_share_details, get_smb_activity, list_local_share_access, list_local_shares,
    list_mapped_drives, list_remote_shares, list_share_accounts, open_shared_folder,
    preview_local_share, remove_local_share, repair_folder_sharing, scan_folder_sharing_health,
};
use crate::game::apex::{
    apex_is_running, apply_apex_miles_language, check_apex_miles_language, get_apex_config_file,
    get_apex_languages_depots, get_apex_launch_option, get_apex_video_config,
    get_apex_videoconfig_folder_path, get_apex_videoconfig_readonly, open_apex_audio_folder_path,
    open_apex_depot_download_folder_path, set_apex_launch_option, set_apex_video_config,
    set_apex_videoconfig_readonly, thoroughly_kill_apex,
};
use crate::game::apex_history::{
    create_apex_config_snapshot, list_apex_config_history, mutate_apex_config,
    prepare_apex_video_config_regeneration, rename_apex_config_history,
    reset_apex_to_game_defaults, restore_apex_config_history,
};
use crate::game::apex_language_download::{
    cancel_apex_language_download, get_apex_language_download_state, start_apex_language_download,
};
use crate::game::apex_language_download_ea::{
    cancel_apex_language_download_ea, get_apex_language_download_state_ea,
    start_apex_language_download_ea,
};
use crate::game::apex_launch_repair::{
    diagnose_apex_launch_repair_check, repair_apex_launch_issues,
};
use crate::game::apex_settings::{
    apply_apex_game_settings, get_apex_game_settings, get_apex_snapshot_defaults,
    restore_apex_game_settings,
};
use crate::game::pubg::{
    check_pubg_skip_intro_movies_disabled, get_pubg_launch_option, get_pubg_logs_folder_path,
    open_folder_detached, set_pubg_launch_option, set_pubg_skip_intro_movies_disabled,
};
use crate::game::{
    ea_desktop_is_running_by_tasklist, get_apex_launch_option_ea, get_ea_desktop_users,
    get_steam_users, set_apex_launch_option_ea, steam_is_running_by_tasklist,
    thoroughly_kill_ea_desktop, thoroughly_kill_steam,
};
use crate::game_optimizer::{apply_game_optimizer, benchmark_game_network, scan_game_optimizer};
use crate::game_scan::scan_installed_games;
use crate::input_method::{
    add_input_method, add_us_keyboard, disable_chs_simplified_traditional_hotkey,
    export_wubi_user_phrases, get_available_input_methods, get_input_methods,
    get_wubi_lexicon_info, import_wubi_system_lexicon, import_wubi_user_phrases,
    open_input_method_settings, open_ms_settings_page, remove_input_method, reorder_input_methods,
    restore_wubi_system_lexicon,
};
use crate::logger::{get_log_folder_path, get_logs_for_feedback, write_frontend_log};
use crate::network_repair::{diagnose_network_repair_check, repair_network};
use crate::online::auth::{
    online_auth_cancel_login, online_auth_get_account, online_auth_login, online_auth_logout,
};
use crate::online::avatar::online_auth_get_avatar;
use crate::online::preset_media::{
    online_preset_author, online_preset_cover, online_preset_set_cover,
};
use crate::online::presets::{
    online_my_presets, online_preset_comment_create, online_preset_comment_replies,
    online_preset_comments, online_preset_detail, online_preset_like, online_preset_profile,
    online_preset_publish, online_preset_remove, online_preset_report, online_preset_restore,
    online_preset_revise, online_preset_set_reply_mail, online_preset_update_info,
    online_preset_use, online_preset_versions, online_presets_list,
};
use crate::port_forwarding::{
    create_multiple_port_forwarding, del_port_forwarding, get_port_forwarding,
    reset_port_forwarding, set_port_forwarding,
};
use crate::preset_link::{online_preset_take_pending_link, PendingPresetLink};
use crate::razer_polling::{
    razer_polling_configure, razer_polling_probe, razer_polling_restore, razer_polling_set_rate,
    razer_polling_status, razer_polling_verify_capabilities,
};
use crate::rdp::{
    add_rdp_user, check_remote_port, connect_rdp, create_rdp_local_user, export_rdp_file,
    get_rdp_enabled, get_rdp_port, get_rdp_users, load_rdp_connections, remove_rdp_user,
    save_rdp_connections, set_rdp_enabled, set_rdp_port,
};
use crate::registry::{
    add_custom_background_folder, get_all_common_folders, hide_common_folders,
    list_context_menu_items, list_custom_background_folders, modify_windows_update_time,
    remove_custom_background_folder, set_context_menu_item_enabled,
    set_custom_background_folder_enabled, show_common_folders,
};
use crate::system::{
    get_primary_display_info, read_utf8_file, system_info, system_total_memory_mb, write_utf8_file,
};
use crate::tray::{
    handle_close_requested, set_tray_beta_features, set_tray_locale, setup_tray,
    sync_tray_with_main_window, tray_set_close_to_tray,
};
use crate::user::{
    add_windows_user, delete_windows_user, get_windows_users, modify_windows_user_password,
    rename_windows_user,
};
use crate::window_corners::window_apply_rounded_corners;
use crate::windows_shell::repair_windows_icon_cache;
use tauri_plugin_deep_link::DeepLinkExt;

#[cfg(feature = "devtools")]
#[tauri::command]
fn open_devtools(window: tauri::WebviewWindow) -> crate::ipc_error::IpcResult<()> {
    log_info!("Opening devtools...");
    window.open_devtools();
    Ok(())
}

#[cfg(not(feature = "devtools"))]
#[tauri::command]
fn open_devtools(_window: tauri::WebviewWindow) -> crate::ipc_error::IpcResult<()> {
    Err(crate::ipc_error::IpcError::new(
        "devtools.unavailable",
        "DevTools are disabled in this build",
    ))
}

/// 是否由开机自启拉起（注册自启时会带 `--autostart`）。
#[tauri::command]
fn is_launched_from_autostart() -> bool {
    std::env::args().any(|a| a == "--autostart")
}

/// 将控制台输入/输出代码页设为 UTF-8,避免 `println!` 与 stdio tee 写入的字节在 GBK 控制台下显示为乱码.
#[cfg(windows)]
fn init_windows_console_utf8() {
    use winapi::um::wincon::{SetConsoleCP, SetConsoleOutputCP};
    const CP_UTF8: u32 = 65001;
    unsafe {
        SetConsoleOutputCP(CP_UTF8);
        SetConsoleCP(CP_UTF8);
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
/// Registers `mxtools://` for unpackaged builds (MSIX declares it in the
/// manifest) and routes cold-start and later preset links to the main window.
fn setup_preset_links<R: tauri::Runtime>(app: &tauri::AppHandle<R>) {
    let deep_link = app.deep_link();
    if !crate::app_info::is_packaged_app() {
        if let Err(error) = deep_link.register_all() {
            log_error!("Failed to register the mxtools:// link handler: {error}");
        }
    }
    if let Ok(Some(urls)) = deep_link.get_current() {
        let urls: Vec<String> = urls.iter().map(ToString::to_string).collect();
        crate::preset_link::handle_urls(app, &urls);
    }
    let handle = app.clone();
    deep_link.on_open_url(move |event| {
        let urls: Vec<String> = event.urls().iter().map(ToString::to_string).collect();
        crate::preset_link::handle_urls(&handle, &urls);
    });
}

pub fn run() {
    if let Some(exit_code) = portable_update::try_run_helper() {
        std::process::exit(exit_code);
    }
    if let Some(exit_code) = crate::package_breakaway::try_run_helper() {
        std::process::exit(exit_code);
    }
    if let Some(exit_code) = crate::folder_sharing::try_run_elevated_helper() {
        std::process::exit(exit_code);
    }
    #[cfg(windows)]
    init_windows_console_utf8();
    // GUI 下默认关闭 windows_tool 诊断 println，避免刷屏；debug 仍开启便于排查。
    #[cfg(not(debug_assertions))]
    windows_tool::utils::log::set_verbose(false);
    logger::init_log_path();
    elevated::wait_for_relaunch_parent();
    let app = tauri::Builder::default()
        // This must stay first: a second process delegates to the resident
        // background coordinator before any other plugin can initialize.
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            if LaunchMode::from_args(args.iter().map(String::as_str)) == LaunchMode::Interactive {
                if let Err(error) = ensure_main_window(app) {
                    log_error!("Failed to show the main window for a second instance: {error}");
                }
            }
        }))
        // Second-instance deep links are forwarded here by single-instance's
        // `deep-link` feature; cold-start links are read in setup.
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_pinia::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(
            tauri_plugin_autostart::Builder::new()
                .args(["--autostart"])
                .build(),
        )
        .manage(PendingPresetLink::default())
        .setup(|app| {
            #[cfg(all(windows, debug_assertions))]
            {
                let _ = crate::background_runtime::cleanup_current_debug_autostart_registration();
                BackgroundRuntimeStore::from_app(app.handle())
                    .and_then(|store| store.enforce_current_build_invariants().map(|_| ()))
                    .map_err(|error| error.to_string())?;
            }
            crate::tray::hydrate_close_to_tray(app.handle());
            setup_tray(app.handle())?;
            BackgroundCoordinator::start(app.handle()).map_err(|error| error.to_string())?;
            if LaunchMode::current() == LaunchMode::Interactive {
                ensure_main_window(app.handle()).map_err(|error| error.to_string())?;
            }
            setup_preset_links(app.handle());
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                handle_close_requested(window, api);
            }
        })
        .invoke_handler(tauri::generate_handler![
            // 日志及调试控制台
            open_devtools,
            window_apply_rounded_corners,
            online_preset_take_pending_link,
            write_frontend_log,
            get_logs_for_feedback,
            get_log_folder_path,
            get_cursor_position,
            restore_cursor_position,
            //Port Forwarding
            create_multiple_port_forwarding,
            del_port_forwarding,
            set_port_forwarding,
            reset_port_forwarding,
            get_port_forwarding,
            //App
            get_app_info,
            is_launched_from_autostart,
            background_runtime_get,
            background_runtime_main_window_ready,
            background_runtime_set_autostart,
            background_runtime_set_beta_features,
            background_runtime_set_locale,
            background_runtime_update_razer,
            background_runtime_configure,
            destroy_main_window,
            // Online account (apex.0w0.online)
            online_auth_login,
            online_auth_cancel_login,
            online_auth_get_account,
            online_auth_get_avatar,
            online_auth_logout,
            // Online presets
            online_presets_list,
            online_preset_use,
            online_preset_detail,
            online_preset_publish,
            online_preset_comments,
            online_preset_comment_create,
            online_preset_report,
            online_my_presets,
            online_preset_comment_replies,
            online_preset_like,
            online_preset_profile,
            online_preset_remove,
            online_preset_restore,
            online_preset_revise,
            online_preset_set_reply_mail,
            online_preset_update_info,
            online_preset_versions,
            online_preset_author,
            online_preset_cover,
            online_preset_set_cover,
            //System
            system_info,
            system_total_memory_mb,
            get_primary_display_info,
            read_utf8_file,
            write_utf8_file,
            repair_windows_icon_cache,
            diagnose_app_repair_check,
            repair_app_issues,
            diagnose_network_repair_check,
            repair_network,
            // folder sharing
            list_local_shares,
            list_local_share_access,
            list_share_accounts,
            preview_local_share,
            apply_local_share,
            get_local_share_details,
            remove_local_share,
            discover_network_devices,
            list_remote_shares,
            list_mapped_drives,
            open_shared_folder,
            connect_remote_share,
            disconnect_remote_share,
            disconnect_remote_server,
            get_smb_activity,
            close_smb_session,
            close_smb_open_file,
            scan_folder_sharing_health,
            repair_folder_sharing,
            //Common Folders
            get_all_common_folders,
            hide_common_folders,
            show_common_folders,
            //Explorer context menu
            list_custom_background_folders,
            add_custom_background_folder,
            remove_custom_background_folder,
            set_custom_background_folder_enabled,
            list_context_menu_items,
            set_context_menu_item_enabled,
            //windows update
            modify_windows_update_time,
            //input method
            get_input_methods,
            get_available_input_methods,
            reorder_input_methods,
            add_input_method,
            remove_input_method,
            add_us_keyboard,
            open_input_method_settings,
            disable_chs_simplified_traditional_hotkey,
            get_wubi_lexicon_info,
            import_wubi_system_lexicon,
            import_wubi_user_phrases,
            export_wubi_user_phrases,
            restore_wubi_system_lexicon,
            open_ms_settings_page,
            //elevation
            is_elevated,
            restart_request_elevation,
            //backups explorer registry
            explorer_folder,
            backups_explorer_registry,
            explorer_registry_path,
            check_backups_explorer_registry,
            //backups port forwarding
            load_port_forwarding,
            backups_port_forwarding,
            backups_port_forwarding_default_path,
            //game
            scan_game_optimizer,
            apply_game_optimizer,
            benchmark_game_network,
            scan_installed_games,
            game_icon::read_game_executable_icon,
            // Razer polling rate
            razer_polling_probe,
            razer_polling_status,
            razer_polling_configure,
            razer_polling_set_rate,
            razer_polling_restore,
            razer_polling_verify_capabilities,
            //steam
            get_steam_users,
            thoroughly_kill_steam,
            steam_is_running_by_tasklist,
            //apex
            get_apex_languages_depots,
            get_apex_launch_option,
            set_apex_launch_option,
            apply_apex_miles_language,
            check_apex_miles_language,
            open_apex_audio_folder_path,
            open_apex_depot_download_folder_path,
            apex_is_running,
            game::apex::start_apex_ea,
            thoroughly_kill_apex,
            start_apex_language_download,
            game::download_manager::enqueue_apex_download,
            game::download_manager::get_download_queue,
            game::version::get_installed_game_version,
            app_update::check_app_update,
            app_update::install_app_update,
            game::download_manager::control_download,
            game::download_manager::clear_finished_downloads,
            cancel_apex_language_download,
            get_apex_language_download_state,
            start_apex_language_download_ea,
            cancel_apex_language_download_ea,
            get_apex_language_download_state_ea,
            set_tray_beta_features,
            set_tray_locale,
            tray_set_close_to_tray,
            sync_tray_with_main_window,
            get_apex_video_config,
            get_apex_videoconfig_folder_path,
            set_apex_video_config,
            get_apex_videoconfig_readonly,
            set_apex_videoconfig_readonly,
            get_apex_config_file,
            get_apex_game_settings,
            get_apex_snapshot_defaults,
            apply_apex_game_settings,
            restore_apex_game_settings,
            list_apex_config_history,
            create_apex_config_snapshot,
            rename_apex_config_history,
            restore_apex_config_history,
            reset_apex_to_game_defaults,
            prepare_apex_video_config_regeneration,
            diagnose_apex_launch_repair_check,
            repair_apex_launch_issues,
            mutate_apex_config,
            get_ea_desktop_users,
            get_apex_launch_option_ea,
            set_apex_launch_option_ea,
            ea_desktop_is_running_by_tasklist,
            thoroughly_kill_ea_desktop,
            //pubg
            get_pubg_launch_option,
            set_pubg_launch_option,
            check_pubg_skip_intro_movies_disabled,
            set_pubg_skip_intro_movies_disabled,
            get_pubg_logs_folder_path,
            open_folder_detached,
            //windows user
            get_windows_users,
            add_windows_user,
            delete_windows_user,
            modify_windows_user_password,
            rename_windows_user,
            //rdp
            get_rdp_enabled,
            set_rdp_enabled,
            get_rdp_users,
            add_rdp_user,
            remove_rdp_user,
            create_rdp_local_user,
            get_rdp_port,
            set_rdp_port,
            check_remote_port,
            connect_rdp,
            save_rdp_connections,
            load_rdp_connections,
            export_rdp_file,
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app, event| {
        if let tauri::RunEvent::ExitRequested { .. } = event {
            BackgroundCoordinator::shutdown_and_restore(app);
        }
    });
}

#[cfg(test)]
mod test {
    include!(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../tests/rust/src-tauri/lib.test.rs"
    ));
}
