use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use reqwest::Url;

const ISSUER: &str = "https://account.0w0.online/oidc";

fn id_token(claims: serde_json::Value) -> String {
    format!(
        "e30.{}.sig",
        URL_SAFE_NO_PAD.encode(serde_json::to_vec(&claims).unwrap())
    )
}

#[test]
fn pkce_challenge_matches_rfc7636_example() {
    assert_eq!(
        super::pkce_challenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
        "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"
    );
}

#[test]
fn authorization_url_requests_code_flow_with_pkce_and_resource() {
    let url = super::authorization_url(ISSUER, "client", "st", "no", "ch").unwrap();
    assert_eq!(url.origin().ascii_serialization(), "https://account.0w0.online");
    assert_eq!(url.path(), "/oidc/auth");
    let query: std::collections::HashMap<_, _> = url.query_pairs().into_owned().collect();
    assert_eq!(query["response_type"], "code");
    assert_eq!(query["code_challenge_method"], "S256");
    assert_eq!(query["code_challenge"], "ch");
    assert_eq!(query["redirect_uri"], super::REDIRECT_URI);
    assert_eq!(query["resource"], super::PRESET_API_RESOURCE);
    assert!(query["scope"].split(' ').any(|scope| scope == "offline_access"));
    assert_eq!(query["state"], "st");
    assert_eq!(query["nonce"], "no");
}

#[test]
fn only_the_exact_redirect_target_is_intercepted() {
    let ok = Url::parse("http://127.0.0.1/mxtools/callback?code=a&state=b").unwrap();
    assert!(super::is_redirect_target(&ok));
    for other in [
        "http://127.0.0.1/mxtools/callbackx",
        "http://127.0.0.1:8080/mxtools/callback",
        "https://127.0.0.1/mxtools/callback",
        "http://localhost/mxtools/callback",
        "https://account.0w0.online/mxtools/callback",
    ] {
        assert!(!super::is_redirect_target(&Url::parse(other).unwrap()), "{other}");
    }
}

#[test]
fn callback_requires_matching_state() {
    let parse = |query: &str| {
        super::parse_callback(
            &Url::parse(&format!("http://127.0.0.1/mxtools/callback?{query}")).unwrap(),
            "expected",
        )
    };
    assert_eq!(parse("code=abc&state=expected"), super::CallbackOutcome::Code("abc".into()));
    assert!(matches!(parse("code=abc&state=forged"), super::CallbackOutcome::Failed(_)));
    assert!(matches!(parse("code=abc"), super::CallbackOutcome::Failed(_)));
    assert_eq!(parse("error=access_denied&state=expected"), super::CallbackOutcome::Denied);
    assert_eq!(
        parse("error=server_error&error_description=boom&state=expected"),
        super::CallbackOutcome::Failed("boom".into())
    );
    assert!(matches!(parse("state=expected"), super::CallbackOutcome::Failed(_)));
}

#[test]
fn id_token_claims_are_checked_and_mapped_to_account() {
    let token = id_token(serde_json::json!({
        "iss": ISSUER, "aud": "client", "sub": "user-sub", "nonce": "n1",
        "name": " ", "username": "mxer", "email": "u@example.com",
        "picture": "https://cdn.example.com/a.png"
    }));
    let claims = super::decode_id_token(&token).unwrap();
    super::validate_claims(&claims, ISSUER, "client", Some("n1")).unwrap();
    assert!(super::validate_claims(&claims, ISSUER, "client", Some("other")).is_err());
    assert!(super::validate_claims(&claims, ISSUER, "other-client", Some("n1")).is_err());
    assert!(super::validate_claims(&claims, "https://evil.example/oidc", "client", None).is_err());
    let account = super::account_from_claims(&claims);
    assert_eq!(account.id, "user-sub");
    assert_eq!(account.display_name.as_deref(), Some("mxer"));
    assert_eq!(account.email.as_deref(), Some("u@example.com"));

    let array_aud = id_token(serde_json::json!({ "iss": ISSUER, "aud": ["x", "client"], "sub": "s" }));
    let claims = super::decode_id_token(&array_aud).unwrap();
    super::validate_claims(&claims, ISSUER, "client", None).unwrap();
    assert!(super::decode_id_token("not-a-jwt").is_err());
}

#[test]
#[cfg(debug_assertions)]
fn debug_api_override_accepts_only_loopback_urls() {
    assert_eq!(
        super::super::normalize_api_base_override(" http://127.0.0.1:3000/api/v1/ "),
        Some("http://127.0.0.1:3000/api/v1".to_string())
    );
    assert!(super::super::normalize_api_base_override("http://[::1]:3000/api/v1").is_some());
    assert!(super::super::normalize_api_base_override("https://localhost/api/v1").is_some());

    for invalid in [
        "https://example.com/api/v1",
        "http://localhost.evil.example/api/v1",
        "file:///tmp/api",
        "http://user@localhost:3000/api/v1",
        "http://localhost:3000/api/v1?target=other",
    ] {
        assert!(super::super::normalize_api_base_override(invalid).is_none());
    }
}

#[test]
fn access_token_freshness_is_decided_locally_with_skew() {
    let now = chrono::DateTime::parse_from_rfc3339("2026-01-01T00:00:00Z")
        .unwrap()
        .with_timezone(&chrono::Utc);
    assert_eq!(super::access_token_is_fresh("2026-01-01T00:10:00Z", now), Some(true));
    assert_eq!(super::access_token_is_fresh("2026-01-01T00:00:30Z", now), Some(false));
    assert_eq!(super::access_token_is_fresh("2025-12-31T23:59:00Z", now), Some(false));
    assert_eq!(super::access_token_is_fresh("2026-01-01T08:10:00+08:00", now), Some(true));
    assert_eq!(super::access_token_is_fresh("not-a-date", now), None);
}
