use super::preset_id_from_url;

const ID: &str = "cabcdefghijklmnopqrstuvwx";

#[test]
fn accepts_preset_links() {
    assert_eq!(preset_id_from_url(&format!("mxtools://preset/{ID}")).as_deref(), Some(ID));
    assert_eq!(preset_id_from_url(&format!("mxtools://presets/{ID}/")).as_deref(), Some(ID));
    assert_eq!(preset_id_from_url(&format!("MXTOOLS://preset/{ID}")).as_deref(), Some(ID));
}

#[test]
fn rejects_other_links() {
    for url in [
        format!("https://mxtools.0w0.online/presets/{ID}"),
        format!("mxtools://other/{ID}"),
        format!("mxtools://user:pw@preset/{ID}"),
        format!("mxtools://preset:8080/{ID}"),
        "mxtools://preset/cABCDEFGHIJKLMNOPQRSTUVWX".to_string(),
        "mxtools://preset/c123".to_string(),
        format!("mxtools://preset/{ID}/extra"),
        "--autostart".to_string(),
    ] {
        assert_eq!(preset_id_from_url(&url), None, "{url}");
    }
}
