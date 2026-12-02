use super::auth::{server_message, OnlineAccount, StoredTokens};
use serde_json::Value;

#[test]
fn stored_tokens_round_trip_through_camel_case_json() {
    let tokens = StoredTokens {
        access_token: "access".into(),
        refresh_token: "refresh".into(),
        access_token_expires_at: "2026-08-13T00:00:00+00:00".into(),
        account: OnlineAccount {
            id: "sub-1".into(),
            email: Some("user@example.com".into()),
            display_name: None,
            avatar_url: Some("https://cdn.example.com/a.png".into()),
        },
    };
    let json = serde_json::to_value(&tokens).unwrap();
    assert_eq!(json["accessToken"], "access");
    assert_eq!(json["account"]["avatarUrl"], "https://cdn.example.com/a.png");
    let parsed: StoredTokens = serde_json::from_value(json).unwrap();
    assert_eq!(parsed.refresh_token, "refresh");
    assert_eq!(parsed.account.id, "sub-1");
}

#[test]
fn legacy_device_login_credentials_do_not_parse() {
    let legacy = serde_json::json!({
        "accessToken": "a", "refreshToken": "r",
        "accessTokenExpiresAt": "2026-08-13T00:00:00Z",
        "refreshTokenExpiresAt": "2026-08-20T00:00:00Z"
    });
    assert!(serde_json::from_value::<StoredTokens>(legacy).is_err());
}

#[test]
fn server_messages_support_string_and_array_bodies() {
    let text = serde_json::json!({ "message": "too many requests" });
    assert_eq!(server_message(&text).as_deref(), Some("too many requests"));
    let list = serde_json::json!({ "message": ["a", "b"] });
    assert_eq!(server_message(&list).as_deref(), Some("a; b"));
    assert_eq!(server_message(&Value::Null), None);
    let oidc = serde_json::json!({ "error": "invalid_grant", "error_description": "grant expired" });
    assert_eq!(server_message(&oidc).as_deref(), Some("grant expired"));
    let bare = serde_json::json!({ "error": "invalid_client" });
    assert_eq!(server_message(&bare).as_deref(), Some("invalid_client"));
}

#[test]
fn preset_ids_only_allow_single_path_segments() {
    assert!(super::presets::preset_id("preset-01_a".into()).is_ok());
    assert!(super::presets::preset_id("../account".into()).is_err());
    assert!(super::presets::preset_id("".into()).is_err());
}

#[test]
fn comment_body_is_trimmed_and_matches_server_limit() {
    assert_eq!(
        super::presets::validate_comment_body("  hello  ".into()).unwrap(),
        "hello"
    );
    assert!(super::presets::validate_comment_body(" \t".into()).is_err());
    assert!(super::presets::validate_comment_body("x".repeat(1001)).is_err());
    assert!(super::presets::validate_comment_body("x".repeat(1000)).is_ok());
    assert!(super::presets::validate_comment_body("😀".repeat(500)).is_ok());
    assert!(super::presets::validate_comment_body("😀".repeat(501)).is_err());
}
