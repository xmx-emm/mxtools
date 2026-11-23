use super::super::{
    is_loopback_pac_url, is_loopback_proxy_server, missing_store_loopback_families,
    store_loopback_exempt_commands, STORE_LOOPBACK_FAMILIES,
};

#[test]
fn detects_loopback_proxy_servers() {
    assert!(is_loopback_proxy_server("127.0.0.1:7890"));
    assert!(is_loopback_proxy_server("localhost:1080"));
    assert!(is_loopback_proxy_server(
        "http=127.0.0.1:7890;https=127.0.0.1:7890"
    ));
    assert!(is_loopback_proxy_server("socks=[::1]:1080"));
    assert!(is_loopback_proxy_server("http://127.0.0.1:7890"));
    assert!(!is_loopback_proxy_server("proxy.corp.example:8080"));
    assert!(!is_loopback_proxy_server("10.0.0.2:3128"));
    assert!(!is_loopback_proxy_server(""));
}

#[test]
fn detects_loopback_pac_urls() {
    assert!(is_loopback_pac_url("http://127.0.0.1:33331/pac"));
    assert!(is_loopback_pac_url("http://localhost/proxy.pac"));
    assert!(!is_loopback_pac_url("http://wpad.corp.example/wpad.dat"));
    assert!(!is_loopback_pac_url(""));
}

#[test]
fn reports_missing_families_case_insensitively_in_any_language() {
    let empty = "列出环回免除的 AppContainer\r\n\r\n完成。";
    assert_eq!(
        missing_store_loopback_families(empty),
        STORE_LOOPBACK_FAMILIES
    );

    let all = STORE_LOOPBACK_FAMILIES
        .iter()
        .map(|family| format!("    名称: {}\r\n", family.to_ascii_lowercase()))
        .collect::<String>();
    assert!(missing_store_loopback_families(&all).is_empty());
}

#[test]
fn exempt_commands_cover_every_store_family() {
    let commands = store_loopback_exempt_commands();
    assert_eq!(commands.len(), STORE_LOOPBACK_FAMILIES.len());
    assert_eq!(
        commands[0],
        "CheckNetIsolation.exe LoopbackExempt -a -n=Microsoft.WindowsStore_8wekyb3d8bbwe"
    );
}
