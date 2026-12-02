// Apex 启动修复：EA Javelin / EAC 识别、Javelin 修复命令与崩溃记录判定。
// 由 `src-tauri/src/game/apex_launch_repair.rs` 的测试模块 include!，可访问私有项。

use std::time::{Duration, SystemTime};

#[test]
fn javelin_wins_when_both_anti_cheat_generations_are_present() {
    assert_eq!(
        detect_anti_cheat_kind(true, true),
        Some(AntiCheatKind::Javelin)
    );
    assert_eq!(
        detect_anti_cheat_kind(true, false),
        Some(AntiCheatKind::Javelin)
    );
    assert_eq!(detect_anti_cheat_kind(false, true), Some(AntiCheatKind::Eac));
    assert_eq!(detect_anti_cheat_kind(false, false), None);
}

#[test]
fn javelin_repair_mirrors_the_steam_install_script() {
    let root = Path::new(r"D:\SteamLibrary\steamapps\common\Apex Legends");
    let commands = ea_anticheat_repair_commands(root);
    assert_eq!(
        commands,
        vec![
            r#"cd /d "D:\SteamLibrary\steamapps\common\Apex Legends""#.to_string(),
            r#""D:\SteamLibrary\steamapps\common\Apex Legends\EAAntiCheat.Installer.exe" --noui --install --read-cfg"#
                .to_string(),
        ]
    );
}

#[test]
fn javelin_repair_is_an_allowlisted_admin_action_after_eac() {
    let actions = normalized_actions(vec![
        "repair_windows_components".to_string(),
        "repair_ea_anticheat".to_string(),
        "close_apex".to_string(),
    ])
    .unwrap();
    assert_eq!(
        actions,
        vec!["close_apex", "repair_ea_anticheat", "repair_windows_components"]
    );
}

#[test]
fn protected_launchers_of_both_generations_are_closed_with_apex() {
    assert!(APEX_PROCESS_NAMES.contains(&"start_protected_game.exe"));
    assert!(APEX_PROCESS_NAMES.contains(&"eaanticheat.gameservicelauncher.exe"));
    assert!(APEX_PROCESS_NAMES
        .iter()
        .all(|name| *name == name.to_ascii_lowercase()));
}

#[test]
fn only_recent_crash_records_count() {
    let now = SystemTime::UNIX_EPOCH + Duration::from_secs(100 * 24 * 60 * 60);
    assert!(is_recent_modification(
        now - Duration::from_secs(60 * 60),
        now
    ));
    assert!(is_recent_modification(
        now - Duration::from_secs(RECENT_CRASH_WINDOW_SECS),
        now
    ));
    assert!(!is_recent_modification(
        now - Duration::from_secs(RECENT_CRASH_WINDOW_SECS + 1),
        now
    ));
    assert!(is_recent_modification(now + Duration::from_secs(5), now));
}

#[test]
fn dump_only_crash_reports_do_not_reuse_the_none_detail() {
    let (status, detail) = crash_log_outcome(false, 0, "none");
    assert!(matches!(status, ApexLaunchRepairCheckStatus::Info));
    assert_eq!(detail, "none");

    let (status, detail) = crash_log_outcome(false, 2, "none");
    assert!(matches!(status, ApexLaunchRepairCheckStatus::Warning));
    assert_eq!(detail, "dumpsOnly");

    let (status, detail) = crash_log_outcome(true, 0, "graphics");
    assert!(matches!(status, ApexLaunchRepairCheckStatus::Warning));
    assert_eq!(detail, "graphics");
}
