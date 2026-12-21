use super::super::*;

const APEX: &str = r"D:\SteamLibrary\steamapps\common\Apex Legends\r5apex_dx12.exe";
const COD: &str = r"C:\Games\cod.exe";

fn profile(profile_id: &str, executable: &str, rate_hz: u32) -> RazerPollingProfile {
    RazerPollingProfile {
        profile_id: profile_id.into(),
        display_name: profile_id.into(),
        executable_paths: vec![executable.into()],
        package_family_names: Vec::new(),
        rate_hz,
    }
}

fn config() -> RazerPollingConfig {
    RazerPollingConfig {
        schema_version: CONFIG_SCHEMA_VERSION,
        enabled: true,
        devices: vec![RazerPollingDeviceConfig {
            device_id: "mouse".into(),
            idle_rate_hz: 2_000,
            profiles: vec![profile("apex", APEX, 4_000), profile("cod", COD, 8_000)],
        }],
    }
}

fn desktop() -> ForegroundIdentity {
    ForegroundIdentity {
        executable_path: Some(r"C:\Windows\explorer.exe".into()),
        package_family_name: None,
    }
}

fn running(paths: &[&str]) -> BTreeSet<String> {
    running_configured_executables(&config(), paths.iter().copied())
}

#[test]
fn running_scan_keeps_only_configured_executables_case_insensitively() {
    let scanned = running(&[
        r"C:\Windows\explorer.exe",
        r"d:/steamlibrary/steamapps/common/apex legends/R5APEX_DX12.EXE",
    ]);
    assert_eq!(scanned, BTreeSet::from([normalize_executable(APEX)]));
}

#[test]
fn running_scan_is_empty_when_no_executable_is_configured() {
    let mut config = config();
    for device in &mut config.devices {
        device.profiles.clear();
    }
    assert!(configured_executables(&config).is_empty());
    assert!(running_configured_executables(&config, [APEX]).is_empty());
}

#[test]
fn running_game_keeps_its_rate_while_another_window_has_focus() {
    assert_eq!(
        target_for_device(&config(), "mouse", &desktop(), &running(&[APEX])),
        Some((4_000, Some("apex".into())))
    );
}

#[test]
fn foreground_game_wins_over_another_running_game() {
    let foreground = ForegroundIdentity {
        executable_path: Some(COD.into()),
        package_family_name: None,
    };
    assert_eq!(
        target_for_device(&config(), "mouse", &foreground, &running(&[APEX, COD])),
        Some((8_000, Some("cod".into())))
    );
}

#[test]
fn background_games_resolve_in_profile_order() {
    assert_eq!(
        target_for_device(&config(), "mouse", &desktop(), &running(&[COD, APEX])),
        Some((4_000, Some("apex".into())))
    );
}

#[test]
fn desktop_rate_applies_once_no_configured_game_runs() {
    assert_eq!(
        target_for_device(&config(), "mouse", &desktop(), &BTreeSet::new()),
        Some((2_000, None))
    );
}

#[test]
fn coordinator_wait_times_out_without_events_and_stops_cleanly() {
    let events = LatestForegroundEvent::default();
    assert_eq!(events.wait_timeout(Duration::from_millis(1)), Some(None));

    events.publish(42);
    assert_eq!(events.wait_timeout(Duration::from_secs(5)), Some(Some(42)));

    events.stop();
    assert_eq!(events.wait_timeout(Duration::from_secs(5)), None);
}
