use super::rejected_after_refresh;
use serde_json::json;

#[test]
fn rejection_after_successful_refresh_is_not_a_session_expiry() {
    let error = rejected_after_refresh(&json!({ "message": "登录已失效，请重新登录" }));
    assert_eq!(error.code, "online_presets.auth_rejected");
    assert_ne!(error.code, "online_auth.session_expired");
    assert_ne!(error.code, "online_auth.not_logged_in");
}

#[test]
fn rejection_without_server_body_still_maps_to_auth_rejected() {
    let error = rejected_after_refresh(&serde_json::Value::Null);
    assert_eq!(error.code, "online_presets.auth_rejected");
}
