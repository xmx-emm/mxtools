use super::{like_path, list_params, validate_info, validate_version_note, OnlinePresetListQuery};
use serde_json::{json, Value};

fn snapshot() -> Value {
    json!({"kind": "apex-config-snapshot", "version": 2, "exportedAt": "", "videoConfig": {"setting.fullscreen": "0"}})
}

#[test]
fn like_path_accepts_only_known_targets_and_safe_ids() {
    assert_eq!(like_path("preset", "cabc".into()).unwrap(), "presets/cabc/like");
    assert_eq!(like_path("comment", "cabc".into()).unwrap(), "comments/cabc/like");
    assert!(like_path("user", "cabc".into()).is_err());
    assert!(like_path("preset", "../me".into()).is_err());
    assert!(like_path("preset", String::new()).is_err());
}

#[test]
fn version_note_is_optional_single_line_and_bounded() {
    assert_eq!(validate_version_note(None, &snapshot()).unwrap(), None);
    assert_eq!(validate_version_note(Some("   ".into()), &snapshot()).unwrap(), None);
    assert_eq!(
        validate_version_note(Some("  调低阴影  ".into()), &snapshot()).unwrap().as_deref(),
        Some("调低阴影")
    );
    assert!(validate_version_note(Some("a\nb".into()), &snapshot()).is_err());
    assert!(validate_version_note(Some("😀".repeat(101)), &snapshot()).is_err());
    assert!(validate_version_note(Some("😀".repeat(100)), &snapshot()).is_ok());
}

#[test]
fn revision_rejects_foreign_payloads() {
    assert!(validate_version_note(None, &json!({"kind": "other"})).is_err());
    assert!(validate_version_note(None, &json!([])).is_err());
}

#[test]
fn info_update_shares_publish_limits() {
    let (title, description) = validate_info("  名称 ".into(), Some("  ".into())).unwrap();
    assert_eq!(title, "名称");
    assert_eq!(description, None);
    assert!(validate_info(String::new(), None).is_err());
    assert!(validate_info("t".into(), Some("x".repeat(2001))).is_err());
    assert!(validate_info("t".into(), Some("x".repeat(2000))).is_ok());
}

#[test]
fn list_params_skip_blank_search_and_keep_order() {
    let params = list_params(OnlinePresetListQuery {
        q: Some("  ".into()),
        scope: Some("videoConfig".into()),
        sort: Some("popular".into()),
        cursor: None,
        limit: Some(20),
        author: None,
    });
    assert_eq!(
        params,
        vec![("scope", "videoConfig".to_string()), ("sort", "popular".to_string()), ("limit", "20".to_string())]
    );
    assert!(list_params(OnlinePresetListQuery::default()).is_empty());
}

#[test]
fn list_params_forward_only_valid_author_filters() {
    let author = |value: &str| {
        list_params(OnlinePresetListQuery {
            author: Some(value.into()),
            ..Default::default()
        })
    };
    assert_eq!(author("logto|abc"), vec![("author", "logto|abc".to_string())]);
    assert!(author("bad author/../x").is_empty());
}
