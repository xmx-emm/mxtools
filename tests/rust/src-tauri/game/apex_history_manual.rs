// Manual Apex history snapshots and user-defined aliases.

fn snapshot_in(
    dir: &Path,
    scopes: Vec<ApexConfigScope>,
    alias: Option<&str>,
) -> Result<ApexConfigHistoryEntry, String> {
    let video = dir.join("videoconfig.txt");
    let settings = dir.join("settings.cfg");
    let profile = dir.join("profile.cfg");
    fs::write(&video, b"video").unwrap();
    fs::write(&settings, b"settings").unwrap();
    fs::write(&profile, b"profile").unwrap();
    snapshot_locked(
        dir,
        ApexHistorySnapshotRequest {
            launcher: Some(launcher("steam", "7")),
            scopes,
            alias: alias.map(str::to_owned),
        },
        |_| Ok("+fps_max 0".to_string()),
        move || Ok(video.clone()),
        move || Ok((settings.clone(), profile.clone())),
    )
}

#[test]
fn snapshot_captures_requested_scopes_with_alias() {
    let dir = TestDir::new("manual-snapshot");
    let entry = snapshot_in(
        &dir.0,
        vec![ApexConfigScope::Launch, ApexConfigScope::Video, ApexConfigScope::GameSettings],
        Some("  比赛   配置 "),
    )
    .unwrap();
    assert_eq!(entry.source, ApexHistorySource::Manual);
    assert_eq!(entry.alias.as_deref(), Some("比赛 配置"));
    assert_eq!(
        entry.scopes,
        vec![ApexConfigScope::Launch, ApexConfigScope::Video, ApexConfigScope::GameSettings]
    );
    let stored = load_entry_by_id(&dir.0, &entry.id).unwrap();
    assert_eq!(stored.launch_options.as_deref(), Some("+fps_max 0"));
    assert_eq!(verified_bytes(stored.video.as_ref().unwrap()).unwrap(), b"video");
    assert_eq!(verified_bytes(stored.settings.as_ref().unwrap()).unwrap(), b"settings");
    assert_eq!(verified_bytes(stored.profile.as_ref().unwrap()).unwrap(), b"profile");
}

#[test]
fn snapshot_only_captures_selected_scope() {
    let dir = TestDir::new("manual-video");
    let entry = snapshot_in(&dir.0, vec![ApexConfigScope::Video], None).unwrap();
    assert_eq!(entry.scopes, vec![ApexConfigScope::Video]);
    assert!(entry.launcher.is_none());
    assert!(entry.alias.is_none());
}

#[test]
fn snapshot_rejects_empty_scope_and_bad_alias() {
    let dir = TestDir::new("manual-invalid");
    assert_eq!(
        snapshot_in(&dir.0, Vec::new(), None).unwrap_err(),
        "apex.history.errors.emptySnapshot"
    );
    let long = "名".repeat(HISTORY_ALIAS_MAX_CHARS + 1);
    assert_eq!(
        snapshot_in(&dir.0, vec![ApexConfigScope::Video], Some(&long)).unwrap_err(),
        "apex.history.errors.invalidAlias"
    );
}

#[test]
fn rename_sets_and_clears_alias() {
    let dir = TestDir::new("manual-rename");
    let entry = snapshot_in(&dir.0, vec![ApexConfigScope::Video], None).unwrap();
    let renamed = rename_locked(
        &dir.0,
        ApexHistoryRenameRequest {
            entry_id: entry.id.clone(),
            alias: Some("排位".into()),
        },
    )
    .unwrap();
    assert_eq!(renamed.alias.as_deref(), Some("排位"));
    let cleared = rename_locked(
        &dir.0,
        ApexHistoryRenameRequest {
            entry_id: entry.id.clone(),
            alias: Some("   ".into()),
        },
    )
    .unwrap();
    assert!(cleared.alias.is_none());
    assert!(load_entry_by_id(&dir.0, &entry.id).unwrap().alias.is_none());
}

#[test]
fn named_and_manual_entries_survive_rotation() {
    let dir = TestDir::new("manual-prune");
    let manual = snapshot_in(&dir.0, vec![ApexConfigScope::Video], None).unwrap();
    let mut named = stored_entry(
        "named-old".into(),
        DateTime::<Utc>::from(UNIX_EPOCH).to_rfc3339(),
        vec![ApexConfigScope::Video],
        None,
    );
    named.alias = Some("keep".into());
    save_entry(&dir.0, &named).unwrap();
    for index in 0..(HISTORY_LIMIT_PER_STREAM + 2) {
        let entry = stored_entry(
            format!("auto-{index:03}"),
            (DateTime::<Utc>::from(UNIX_EPOCH) + chrono::Duration::seconds(10 + index as i64))
                .to_rfc3339(),
            vec![ApexConfigScope::Video],
            None,
        );
        save_entry(&dir.0, &entry).unwrap();
    }
    prune_locked(&dir.0).unwrap();
    let entries = load_entries(&dir.0).unwrap();
    assert!(entries.iter().any(|entry| entry.id == manual.id));
    assert!(entries.iter().any(|entry| entry.id == "named-old"));
    let automatic = entries.iter().filter(|entry| !is_pinned(entry)).count();
    assert_eq!(automatic, HISTORY_LIMIT_PER_STREAM);
}

#[test]
fn legacy_entries_without_alias_still_load() {
    let dir = TestDir::new("manual-legacy");
    let mut entry = stored_entry(
        "legacy-shape".into(),
        Utc::now().to_rfc3339(),
        vec![ApexConfigScope::Video],
        None,
    );
    entry.alias = None;
    let mut value = serde_json::to_value(&entry).unwrap();
    value.as_object_mut().unwrap().remove("alias");
    fs::write(entry_path(&dir.0, "legacy-shape").unwrap(), serde_json::to_vec(&value).unwrap())
        .unwrap();
    assert!(load_entry_by_id(&dir.0, "legacy-shape").unwrap().alias.is_none());
}
