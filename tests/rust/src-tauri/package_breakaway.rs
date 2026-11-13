#[test]
fn operations_round_trip_through_the_hex_payload() {
    let ops = [
        RegistryOp::ReorderInputMethods {
            ids: vec!["0804:{A}".into(), "0409:00000409".into()],
        },
        RegistryOp::RemoveInputMethod {
            id: "0804".into(),
            tip: Some("{tip} \"quoted\" 中文".into()),
        },
        RegistryOp::AddCustomBackgroundFolder {
            name: "My Folder".into(),
            path: r"C:\Users\me\My Folder".into(),
        },
        RegistryOp::ClearUserProxy,
    ];
    for op in ops {
        let encoded = encode_op(&op).unwrap();
        assert!(encoded.bytes().all(|byte| byte.is_ascii_hexdigit()));
        assert_eq!(decode_op(&encoded).unwrap(), op);
    }
}

#[test]
fn operations_use_a_tagged_snake_case_wire_format() {
    let json = serde_json::to_value(RegistryOp::SetContextMenuItemEnabled {
        id: "x".into(),
        enabled: true,
    })
    .unwrap();
    assert_eq!(
        json,
        serde_json::json!({"op": "set_context_menu_item_enabled", "id": "x", "enabled": true})
    );
    assert!(decode_op("zz").is_err());
    assert!(decode_op(&hex::encode(br#"{"op":"delete_everything"}"#)).is_err());
}

#[test]
fn helper_payload_follows_the_flag() {
    assert_eq!(
        helper_payload(["mxtools.exe", HELPER_FLAG, "7b7d"]),
        Some("7b7d".to_string())
    );
    assert_eq!(helper_payload(["mxtools.exe", HELPER_FLAG]), None);
    assert_eq!(helper_payload(["mxtools.exe", "--autostart"]), None);
}

#[test]
fn helper_output_uses_the_last_result_line() {
    let ok = render_result(Ok(serde_json::json!({"id": 1})));
    let err = render_result(Err("boom".into()));
    assert_eq!(
        parse_helper_output(&format!("noise\n{err}\r\n{ok}\r\n")).unwrap(),
        serde_json::json!({"id": 1})
    );
    assert_eq!(parse_helper_output(&format!("{err}\n")), Err("boom".into()));
    assert!(parse_helper_output("no result here").is_err());
}
