use super::super::{
    edge_login_loopback_exempt_commands, missing_loopback_families, secure_protocols_missing_tls12,
    secure_protocols_with_tls12, AppRepairTarget, EDGE_LOGIN_LOOPBACK_FAMILIES,
};

#[test]
fn edge_target_has_its_own_check_and_action_catalog() {
    let target = AppRepairTarget::parse("edge").unwrap();
    assert!(target.check_ids().contains(&"edge_broker_loopback"));
    assert!(target.action_ids().contains(&"exempt_broker_loopback"));
    assert!(!target.action_ids().contains(&"reset_store"));
}

#[test]
fn reports_missing_broker_loopback_exemptions() {
    assert_eq!(
        missing_loopback_families("", EDGE_LOGIN_LOOPBACK_FAMILIES),
        EDGE_LOGIN_LOOPBACK_FAMILIES
    );
    let partial = "名称: microsoft.aad.brokerplugin_cw5n1h2txyewy\r\n";
    assert_eq!(
        missing_loopback_families(partial, EDGE_LOGIN_LOOPBACK_FAMILIES),
        vec![
            "Microsoft.AccountsControl_cw5n1h2txyewy",
            "Microsoft.Windows.CloudExperienceHost_cw5n1h2txyewy",
        ]
    );
}

#[test]
fn broker_exempt_commands_target_login_components_only() {
    assert_eq!(
        edge_login_loopback_exempt_commands(),
        vec![
            "CheckNetIsolation.exe LoopbackExempt -a -n=Microsoft.AAD.BrokerPlugin_cw5n1h2txyewy",
            "CheckNetIsolation.exe LoopbackExempt -a -n=Microsoft.AccountsControl_cw5n1h2txyewy",
            "CheckNetIsolation.exe LoopbackExempt -a -n=Microsoft.Windows.CloudExperienceHost_cw5n1h2txyewy",
        ]
    );
}

#[test]
fn detects_and_restores_tls12_in_secure_protocols() {
    assert!(!secure_protocols_missing_tls12(None));
    assert!(!secure_protocols_missing_tls12(Some(0xA80)));
    assert!(secure_protocols_missing_tls12(Some(0x0A0)));
    assert_eq!(secure_protocols_with_tls12(0x0A0), 0x8A0);
    assert_eq!(secure_protocols_with_tls12(0xA80), 0xA80);
}
