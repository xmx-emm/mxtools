use super::*;

fn b64(bytes: &[u8]) -> String {
    base64::engine::general_purpose::STANDARD.encode(bytes)
}

#[test]
fn author_id_matches_the_server_charset() {
    assert!(author_id("logto|abc_1.2@x:y-z".into()).is_ok());
    assert!(author_id(String::new()).is_err());
    assert!(author_id("a/b".into()).is_err());
    assert!(author_id("a b".into()).is_err());
    assert!(author_id("x".repeat(129)).is_err());
}

#[test]
fn author_path_segment_is_percent_encoded() {
    assert_eq!(url_escape("logto|a:b@c"), "logto%7Ca%3Ab%40c");
    assert_eq!(url_escape("a_b.c-1"), "a_b.c-1");
}

#[test]
fn cover_data_url_accepts_only_small_raster_images() {
    let ok = format!("data:image/webp;base64,{}", b64(&[1u8; 16]));
    assert_eq!(parse_cover_data_url(&ok).unwrap().0, "image/webp");
    let svg = format!("data:image/svg+xml;base64,{}", b64(b"<svg/>"));
    assert!(parse_cover_data_url(&svg).is_err());
    assert!(parse_cover_data_url("data:image/png;base64,!!!").is_err());
    assert!(parse_cover_data_url("https://example.test/a.png").is_err());
    let big = format!(
        "data:image/jpeg;base64,{}",
        b64(&vec![0u8; MAX_COVER_BYTES + 1])
    );
    assert!(parse_cover_data_url(&big).is_err());
}
