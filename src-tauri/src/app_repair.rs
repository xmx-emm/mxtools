use crate::ipc_error::{IpcError, IpcResult};
use serde::Serialize;
use serde_json::{Map, Value};
use std::collections::HashSet;

#[cfg(windows)]
static APP_REPAIR_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
enum AppRepairTarget {
    Store,
    OneDrive,
    Edge,
}

impl AppRepairTarget {
    fn parse(value: &str) -> IpcResult<Self> {
        match value {
            "store" => Ok(Self::Store),
            "onedrive" => Ok(Self::OneDrive),
            "edge" => Ok(Self::Edge),
            _ => Err(app_repair_error(
                "invalid_target",
                "Unsupported application repair target",
            )),
        }
    }

    fn check_ids(self) -> &'static [&'static str] {
        match self {
            Self::Store => &[
                "store_package",
                "store_registration",
                "store_appx_services",
                "store_update_services",
                "store_loopback_proxy",
                "store_cache_tool",
            ],
            Self::OneDrive => &[
                "onedrive_installation",
                "onedrive_policy",
                "onedrive_cloud_files",
                "onedrive_process",
                "onedrive_accounts",
            ],
            Self::Edge => &[
                "edge_installation",
                "edge_login_services",
                "edge_broker_packages",
                "edge_broker_loopback",
                "edge_tls",
            ],
        }
    }

    fn action_ids(self) -> &'static [&'static str] {
        match self {
            Self::Store => &[
                "enable_store_services",
                "enable_update_services",
                "reregister_store",
                "exempt_store_loopback",
                "reset_store",
            ],
            Self::OneDrive => &[
                "install_onedrive",
                "enable_cldflt",
                "start_onedrive",
                "reset_onedrive",
            ],
            Self::Edge => &[
                "enable_login_services",
                "reregister_broker",
                "exempt_broker_loopback",
                "enable_tls12",
                "reset_token_cache",
            ],
        }
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
enum AppRepairCheckStatus {
    Pass,
    Warning,
    Error,
    Blocked,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppRepairCheckResult {
    id: String,
    status: AppRepairCheckStatus,
    detail_code: String,
    params: Map<String, Value>,
    repair_action: Option<String>,
    requires_admin: bool,
}

impl AppRepairCheckResult {
    fn new(id: &str, status: AppRepairCheckStatus, detail_code: &str) -> Self {
        Self {
            id: id.to_string(),
            status,
            detail_code: detail_code.to_string(),
            params: Map::new(),
            repair_action: None,
            requires_admin: false,
        }
    }

    fn with_param(mut self, key: &str, value: impl Into<Value>) -> Self {
        self.params.insert(key.to_string(), value.into());
        self
    }

    fn repair(mut self, action: &str, requires_admin: bool) -> Self {
        self.repair_action = Some(action.to_string());
        self.requires_admin = requires_admin;
        self
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppRepairActionResult {
    action: String,
    success: bool,
    error_code: Option<String>,
    restart_required: bool,
}

impl AppRepairActionResult {
    fn success(action: &str, restart_required: bool) -> Self {
        Self {
            action: action.to_string(),
            success: true,
            error_code: None,
            restart_required,
        }
    }

    fn failure(action: &str, error_code: &str) -> Self {
        Self {
            action: action.to_string(),
            success: false,
            error_code: Some(error_code.to_string()),
            restart_required: false,
        }
    }
}

fn app_repair_error(reason: &str, message: impl Into<String>) -> IpcError {
    IpcError::new(format!("app_repair.{reason}"), message)
}

/// 把被禁用服务的启动类型改回手动（`Start=3`），绕开服务 DACL 对
/// `sc.exe config` 的限制。
#[cfg_attr(not(windows), allow(dead_code))]
fn enable_service_registry_command(service: &str) -> String {
    format!(
        r#"reg.exe add "HKLM\SYSTEM\CurrentControlSet\Services\{service}" /v Start /t REG_DWORD /d 3 /f"#
    )
}

/// Microsoft Store 及其登录/购买组件的包族名。UWP AppContainer 默认禁止访问
/// 本机回环地址，系统代理指向 127.0.0.1 时它们必须被加入回环豁免才能联网。
const STORE_LOOPBACK_FAMILIES: &[&str] = &[
    "Microsoft.WindowsStore_8wekyb3d8bbwe",
    "Microsoft.StorePurchaseApp_8wekyb3d8bbwe",
    "Microsoft.AAD.BrokerPlugin_cw5n1h2txyewy",
    "Microsoft.AccountsControl_cw5n1h2txyewy",
];

fn is_loopback_host(host: &str) -> bool {
    let host = host.trim().trim_start_matches('[');
    let host = host.split(']').next().unwrap_or(host);
    let host = if host.matches(':').count() == 1 {
        host.split(':').next().unwrap_or(host)
    } else {
        host
    };
    let host = host.to_ascii_lowercase();
    host == "localhost" || host == "::1" || host.starts_with("127.")
}

/// 判断 WinINET `ProxyServer` 值（`host:port` 或 `http=host:port;https=...`）
/// 是否指向本机回环地址。
#[cfg_attr(not(windows), allow(dead_code))]
fn is_loopback_proxy_server(value: &str) -> bool {
    value
        .split(';')
        .map(|entry| entry.rsplit('=').next().unwrap_or(entry).trim())
        .filter(|entry| !entry.is_empty())
        .any(|entry| {
            let entry = entry.split("://").last().unwrap_or(entry);
            is_loopback_host(entry.split('/').next().unwrap_or(entry))
        })
}

/// 判断 PAC 地址（`AutoConfigURL`）是否由本机回环地址提供。
#[cfg_attr(not(windows), allow(dead_code))]
fn is_loopback_pac_url(value: &str) -> bool {
    let rest = value.trim().split("://").nth(1).unwrap_or("");
    !rest.is_empty() && is_loopback_host(rest.split('/').next().unwrap_or(rest))
}

/// Edge 登录走 Windows Web Account Manager（WAM），真正联网的是 AAD 登录代理
/// 与账户控件；微软账户登录页本身由 CloudExperienceHost 承载。任一无法访问
/// 本机代理时，Edge 登录框会报 0x80190001（HTTP_E_STATUS_UNEXPECTED）。
const EDGE_LOGIN_LOOPBACK_FAMILIES: &[&str] = &[
    "Microsoft.AAD.BrokerPlugin_cw5n1h2txyewy",
    "Microsoft.AccountsControl_cw5n1h2txyewy",
    "Microsoft.Windows.CloudExperienceHost_cw5n1h2txyewy",
];

/// WinINET `SecureProtocols` 中 TLS 1.2 的位。
const SECURE_PROTOCOL_TLS12: u32 = 0x800;

/// 列出 `CheckNetIsolation LoopbackExempt -s` 输出中缺失的包族名。
/// 包族名是 ASCII，按小写子串匹配即可兼容任意系统语言的输出。
#[cfg_attr(not(windows), allow(dead_code))]
fn missing_loopback_families(
    exempt_list_output: &str,
    families: &'static [&'static str],
) -> Vec<&'static str> {
    let output = exempt_list_output.to_ascii_lowercase();
    families
        .iter()
        .copied()
        .filter(|family| !output.contains(&family.to_ascii_lowercase()))
        .collect()
}

#[cfg_attr(not(windows), allow(dead_code))]
fn loopback_exempt_commands(families: &[&str]) -> Vec<String> {
    families
        .iter()
        .map(|family| format!("CheckNetIsolation.exe LoopbackExempt -a -n={family}"))
        .collect()
}

#[cfg(test)]
fn missing_store_loopback_families(exempt_list_output: &str) -> Vec<&'static str> {
    missing_loopback_families(exempt_list_output, STORE_LOOPBACK_FAMILIES)
}

#[cfg_attr(not(windows), allow(dead_code))]
fn store_loopback_exempt_commands() -> Vec<String> {
    loopback_exempt_commands(STORE_LOOPBACK_FAMILIES)
}

#[cfg_attr(not(windows), allow(dead_code))]
fn edge_login_loopback_exempt_commands() -> Vec<String> {
    loopback_exempt_commands(EDGE_LOGIN_LOOPBACK_FAMILIES)
}

/// 用户显式配置的 `SecureProtocols` 未启用 TLS 1.2 时，WAM 无法与
/// login.live.com 握手。未配置（`None`）表示使用系统默认值，视为正常。
#[cfg_attr(not(windows), allow(dead_code))]
fn secure_protocols_missing_tls12(value: Option<u32>) -> bool {
    value.is_some_and(|value| value & SECURE_PROTOCOL_TLS12 == 0)
}

#[cfg_attr(not(windows), allow(dead_code))]
fn secure_protocols_with_tls12(value: u32) -> u32 {
    value | SECURE_PROTOCOL_TLS12
}

fn validate_check(target: AppRepairTarget, check_id: &str) -> IpcResult<()> {
    if target.check_ids().contains(&check_id) {
        Ok(())
    } else {
        Err(app_repair_error(
            "invalid_check",
            "Unsupported application repair check",
        ))
    }
}

fn normalized_actions(target: AppRepairTarget, actions: Vec<String>) -> IpcResult<Vec<String>> {
    if actions.is_empty() || actions.len() > target.action_ids().len() * 2 {
        return Err(app_repair_error(
            "invalid_action",
            "Application repair action selection is invalid",
        ));
    }

    let allowed = target.action_ids();
    let requested = actions.into_iter().collect::<HashSet<_>>();
    if requested
        .iter()
        .any(|action| !allowed.contains(&action.as_str()))
    {
        return Err(app_repair_error(
            "invalid_action",
            "Application repair action does not belong to the selected target",
        ));
    }

    Ok(allowed
        .iter()
        .filter(|action| requested.contains(**action))
        .map(|action| (*action).to_string())
        .collect())
}

#[tauri::command]
pub async fn diagnose_app_repair_check(
    target: String,
    check_id: String,
) -> IpcResult<AppRepairCheckResult> {
    let target = AppRepairTarget::parse(&target)?;
    validate_check(target, &check_id)?;
    tokio::task::spawn_blocking(move || diagnose_inner(target, &check_id))
        .await
        .map_err(|error| app_repair_error("operation_failed", error.to_string()))
}

#[tauri::command]
pub async fn repair_app_issues(
    target: String,
    actions: Vec<String>,
) -> IpcResult<Vec<AppRepairActionResult>> {
    let target = AppRepairTarget::parse(&target)?;
    let actions = normalized_actions(target, actions)?;
    tokio::task::spawn_blocking(move || repair_inner(target, actions))
        .await
        .map_err(|error| app_repair_error("operation_failed", error.to_string()))?
}

#[cfg(windows)]
mod windows_impl {
    use super::*;
    use crate::elevated_batch::{run_action_batch, ActionCommands};
    use std::collections::HashMap;
    use std::path::{Path, PathBuf};
    use std::process::{Command, Output};
    use std::thread;
    use std::time::Duration;
    use sysinfo::{ProcessesToUpdate, System};
    use windows_tool::elevated::is_elevated;
    use windows_tool::utils::{decode_process_output, CommandHiddenWindowExt};
    use winreg::enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE};
    use winreg::RegKey;

    const STORE_PACKAGE_SCRIPT: &str = "$package = Get-AppxPackage -Name Microsoft.WindowsStore -ErrorAction SilentlyContinue | Select-Object -First 1; if ($null -eq $package) { 'missing' } else { 'present' }";
    const STORE_REGISTRATION_SCRIPT: &str = "$package = Get-AppxPackage -Name Microsoft.WindowsStore -ErrorAction SilentlyContinue | Select-Object -First 1; if ($null -eq $package) { 'missing' } elseif ($package.Status -ne 'Ok') { 'unhealthy|' + [string]$package.Status } elseif (-not (Test-Path -LiteralPath (Join-Path $package.InstallLocation 'AppxManifest.xml'))) { 'manifest_missing' } else { 'healthy' }";
    const REREGISTER_STORE_COMMAND: &str = "powershell.exe -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command \"$package = Get-AppxPackage -AllUsers -Name Microsoft.WindowsStore -ErrorAction SilentlyContinue | Select-Object -First 1; if ($null -eq $package) { exit 2 }; Add-AppxPackage -DisableDevelopmentMode -Register (Join-Path $package.InstallLocation 'AppxManifest.xml') -ErrorAction Stop\"";
    const BROKER_PACKAGES_SCRIPT: &str = "$bad = @(); foreach ($name in 'Microsoft.AAD.BrokerPlugin', 'Microsoft.AccountsControl') { $package = Get-AppxPackage -Name $name -ErrorAction SilentlyContinue | Select-Object -First 1; if ($null -eq $package) { $bad += $name + ' (missing)' } elseif ($package.Status -ne 'Ok') { $bad += $name + ' (' + [string]$package.Status + ')' } elseif (-not (Test-Path -LiteralPath (Join-Path $package.InstallLocation 'AppxManifest.xml'))) { $bad += $name + ' (manifest)' } }; if ($bad.Count -eq 0) { 'healthy' } else { 'issues|' + ($bad -join ', ') }";
    /// 登录代理是 SystemApps 下的系统应用，按当前用户重新注册即可，不需要管理员。
    const REREGISTER_BROKER_SCRIPT: &str = "foreach ($family in 'Microsoft.AAD.BrokerPlugin_cw5n1h2txyewy', 'Microsoft.AccountsControl_cw5n1h2txyewy') { $manifest = Join-Path $env:SystemRoot ('SystemApps\\' + $family + '\\AppxManifest.xml'); if (-not (Test-Path -LiteralPath $manifest)) { exit 2 }; Add-AppxPackage -DisableDevelopmentMode -Register $manifest -ErrorAction Stop }";
    const EDGE_LOGIN_SERVICES: &[&str] = &["TokenBroker", "wlidsvc"];
    const INTERNET_SETTINGS_KEY: &str =
        r"Software\Microsoft\Windows\CurrentVersion\Internet Settings";
    const RESET_STORE_SCRIPT: &str = "$package = Get-AppxPackage -Name Microsoft.WindowsStore -ErrorAction SilentlyContinue | Select-Object -First 1; if ($null -eq $package) { exit 2 }; $reset = Get-Command Reset-AppxPackage -ErrorAction SilentlyContinue; if ($null -ne $reset) { $package | Reset-AppxPackage -ErrorAction Stop }; $process = Start-Process -FilePath 'wsreset.exe' -Wait -PassThru; if ($null -eq $process -or $process.ExitCode -ne 0) { exit 3 }";

    fn command_output(program: &str, args: &[&str]) -> Result<Output, String> {
        Command::new(program)
            .with_hidden_window()
            .args(args)
            .output()
            .map_err(|error| error.to_string())
    }

    fn run_powershell(script: &str) -> Result<String, String> {
        let output = command_output(
            "powershell.exe",
            &[
                "-NoLogo",
                "-NoProfile",
                "-NonInteractive",
                "-ExecutionPolicy",
                "Bypass",
                "-Command",
                script,
            ],
        )?;
        let stdout = decode_process_output(&output.stdout).trim().to_string();
        if output.status.success() {
            Ok(stdout)
        } else {
            let stderr = decode_process_output(&output.stderr).trim().to_string();
            Err(if stderr.is_empty() { stdout } else { stderr })
        }
    }

    fn service_start_value(name: &str) -> Result<u32, String> {
        RegKey::predef(HKEY_LOCAL_MACHINE)
            .open_subkey(format!(r"SYSTEM\CurrentControlSet\Services\{name}"))
            .and_then(|key| key.get_value("Start"))
            .map_err(|error| error.to_string())
    }

    fn check_services(id: &str, services: &[&str], repair_action: &str) -> AppRepairCheckResult {
        let mut disabled = Vec::new();
        let mut missing = Vec::new();
        for name in services {
            match service_start_value(name) {
                Ok(4) => disabled.push(*name),
                Ok(_) => {}
                Err(_) => missing.push(*name),
            }
        }
        if !missing.is_empty() {
            AppRepairCheckResult::new(id, AppRepairCheckStatus::Error, "unavailable")
                .with_param("services", missing.join(", "))
        } else if disabled.is_empty() {
            AppRepairCheckResult::new(id, AppRepairCheckStatus::Pass, "healthy")
        } else {
            AppRepairCheckResult::new(id, AppRepairCheckStatus::Warning, "disabled")
                .with_param("services", disabled.join(", "))
                .repair(repair_action, true)
        }
    }

    fn check_store_package() -> AppRepairCheckResult {
        match run_powershell(STORE_PACKAGE_SCRIPT).as_deref() {
            Ok("present") => {
                AppRepairCheckResult::new("store_package", AppRepairCheckStatus::Pass, "installed")
            }
            Ok("missing") => {
                AppRepairCheckResult::new("store_package", AppRepairCheckStatus::Error, "missing")
                    .repair("reregister_store", true)
            }
            _ => AppRepairCheckResult::new(
                "store_package",
                AppRepairCheckStatus::Warning,
                "unavailable",
            ),
        }
    }

    fn check_store_registration() -> AppRepairCheckResult {
        match run_powershell(STORE_REGISTRATION_SCRIPT) {
            Ok(value) if value == "healthy" => AppRepairCheckResult::new(
                "store_registration",
                AppRepairCheckStatus::Pass,
                "healthy",
            ),
            Ok(value) if value == "missing" => AppRepairCheckResult::new(
                "store_registration",
                AppRepairCheckStatus::Error,
                "missing",
            )
            .repair("reregister_store", true),
            Ok(value) if value == "manifest_missing" => AppRepairCheckResult::new(
                "store_registration",
                AppRepairCheckStatus::Error,
                "manifestMissing",
            )
            .repair("reregister_store", true),
            Ok(value) if value.starts_with("unhealthy|") => AppRepairCheckResult::new(
                "store_registration",
                AppRepairCheckStatus::Warning,
                "unhealthy",
            )
            .with_param("status", value.trim_start_matches("unhealthy|"))
            .repair("reregister_store", true),
            _ => AppRepairCheckResult::new(
                "store_registration",
                AppRepairCheckStatus::Warning,
                "unavailable",
            ),
        }
    }

    fn check_store_cache_tool() -> AppRepairCheckResult {
        let present = std::env::var_os("SYSTEMROOT")
            .map(PathBuf::from)
            .map(|root| root.join("System32").join("wsreset.exe").is_file())
            .unwrap_or(false);
        AppRepairCheckResult::new(
            "store_cache_tool",
            if present {
                AppRepairCheckStatus::Pass
            } else {
                AppRepairCheckStatus::Error
            },
            if present { "available" } else { "missing" },
        )
    }

    /// 当前用户 WinINET 代理（含 PAC）若指向本机回环地址，返回该地址。
    fn loopback_user_proxy() -> Option<String> {
        let key = RegKey::predef(HKEY_CURRENT_USER)
            .open_subkey(r"Software\Microsoft\Windows\CurrentVersion\Internet Settings")
            .ok()?;
        let enabled = key.get_value::<u32, _>("ProxyEnable").unwrap_or(0) == 1;
        if enabled {
            if let Ok(server) = key.get_value::<String, _>("ProxyServer") {
                if super::is_loopback_proxy_server(&server) {
                    return Some(server);
                }
            }
        }
        key.get_value::<String, _>("AutoConfigURL")
            .ok()
            .filter(|url| super::is_loopback_pac_url(url))
    }

    fn check_loopback_proxy(
        id: &str,
        families: &'static [&'static str],
        repair_action: &str,
    ) -> AppRepairCheckResult {
        let Some(proxy) = loopback_user_proxy() else {
            return AppRepairCheckResult::new(id, AppRepairCheckStatus::Pass, "noLoopbackProxy");
        };
        let output = match command_output("CheckNetIsolation.exe", &["LoopbackExempt", "-s"]) {
            Ok(output) if output.status.success() => decode_process_output(&output.stdout),
            _ => {
                return AppRepairCheckResult::new(id, AppRepairCheckStatus::Warning, "unavailable")
                    .with_param("proxy", proxy)
                    .repair(repair_action, true)
            }
        };
        let missing = super::missing_loopback_families(&output, families);
        if missing.is_empty() {
            AppRepairCheckResult::new(id, AppRepairCheckStatus::Pass, "exempted")
                .with_param("proxy", proxy)
        } else {
            AppRepairCheckResult::new(id, AppRepairCheckStatus::Error, "notExempted")
                .with_param("proxy", proxy)
                .with_param("apps", missing.join(", "))
                .repair(repair_action, true)
        }
    }

    fn check_edge_installation() -> AppRepairCheckResult {
        const ID: &str = "edge_installation";
        let path = first_existing([
            env_path(
                "ProgramFiles(x86)",
                &["Microsoft", "Edge", "Application", "msedge.exe"],
            ),
            env_path(
                "ProgramFiles",
                &["Microsoft", "Edge", "Application", "msedge.exe"],
            ),
            env_path(
                "LOCALAPPDATA",
                &["Microsoft", "Edge", "Application", "msedge.exe"],
            ),
        ]);
        match path {
            Some(path) => AppRepairCheckResult::new(ID, AppRepairCheckStatus::Pass, "installed")
                .with_param("path", path.to_string_lossy().to_string()),
            None => AppRepairCheckResult::new(ID, AppRepairCheckStatus::Warning, "missing"),
        }
    }

    fn check_edge_broker_packages() -> AppRepairCheckResult {
        const ID: &str = "edge_broker_packages";
        match run_powershell(BROKER_PACKAGES_SCRIPT) {
            Ok(value) if value == "healthy" => {
                AppRepairCheckResult::new(ID, AppRepairCheckStatus::Pass, "healthy")
            }
            Ok(value) if value.starts_with("issues|") => {
                AppRepairCheckResult::new(ID, AppRepairCheckStatus::Error, "unhealthy")
                    .with_param("apps", value.trim_start_matches("issues|"))
                    .repair("reregister_broker", false)
            }
            _ => AppRepairCheckResult::new(ID, AppRepairCheckStatus::Warning, "unavailable")
                .repair("reregister_broker", false),
        }
    }

    fn user_secure_protocols() -> Option<u32> {
        RegKey::predef(HKEY_CURRENT_USER)
            .open_subkey(INTERNET_SETTINGS_KEY)
            .ok()?
            .get_value::<u32, _>("SecureProtocols")
            .ok()
    }

    fn check_edge_tls() -> AppRepairCheckResult {
        const ID: &str = "edge_tls";
        let value = user_secure_protocols();
        if super::secure_protocols_missing_tls12(value) {
            AppRepairCheckResult::new(ID, AppRepairCheckStatus::Error, "tls12Disabled")
                .with_param("value", format!("0x{:X}", value.unwrap_or_default()))
                .repair("enable_tls12", false)
        } else {
            AppRepairCheckResult::new(ID, AppRepairCheckStatus::Pass, "enabled")
        }
    }

    fn enable_user_tls12() -> Result<(), String> {
        let (key, _) = RegKey::predef(HKEY_CURRENT_USER)
            .create_subkey(INTERNET_SETTINGS_KEY)
            .map_err(|error| error.to_string())?;
        let current = key.get_value::<u32, _>("SecureProtocols").unwrap_or(0);
        key.set_value(
            "SecureProtocols",
            &super::secure_protocols_with_tls12(current),
        )
        .map_err(|error| error.to_string())
    }

    /// 清空 WAM 令牌缓存（`%LOCALAPPDATA%\Microsoft\TokenBroker\Cache`）。
    /// 只删缓存，不会移除已添加到 Windows 的账户。
    fn reset_token_cache() -> Result<(), String> {
        let cache = env_path("LOCALAPPDATA", &["Microsoft", "TokenBroker", "Cache"])
            .ok_or_else(|| "LOCALAPPDATA missing".to_string())?;
        if !cache.exists() {
            return Ok(());
        }
        std::fs::remove_dir_all(&cache).map_err(|error| error.to_string())
    }

    fn env_path(name: &str, suffix: &[&str]) -> Option<PathBuf> {
        let mut path = PathBuf::from(std::env::var_os(name)?);
        for part in suffix {
            path.push(part);
        }
        Some(path)
    }

    fn first_existing(paths: impl IntoIterator<Item = Option<PathBuf>>) -> Option<PathBuf> {
        paths.into_iter().flatten().find(|path| path.is_file())
    }

    fn onedrive_executable() -> Option<PathBuf> {
        first_existing([
            env_path("LOCALAPPDATA", &["Microsoft", "OneDrive", "OneDrive.exe"]),
            env_path("ProgramFiles", &["Microsoft OneDrive", "OneDrive.exe"]),
            env_path("ProgramFiles(x86)", &["Microsoft OneDrive", "OneDrive.exe"]),
        ])
    }

    fn onedrive_setup() -> Option<PathBuf> {
        first_existing([
            env_path("SYSTEMROOT", &["SysWOW64", "OneDriveSetup.exe"]),
            env_path("SYSTEMROOT", &["System32", "OneDriveSetup.exe"]),
            env_path(
                "LOCALAPPDATA",
                &["Microsoft", "OneDrive", "Update", "OneDriveSetup.exe"],
            ),
        ])
    }

    fn policy_value(root: winreg::HKEY) -> Result<Option<u32>, String> {
        match RegKey::predef(root).open_subkey(r"SOFTWARE\Policies\Microsoft\Windows\OneDrive") {
            Ok(key) => match key.get_value("DisableFileSyncNGSC") {
                Ok(value) => Ok(Some(value)),
                Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(None),
                Err(error) => Err(error.to_string()),
            },
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(None),
            Err(error) => Err(error.to_string()),
        }
    }

    fn check_onedrive_installation() -> AppRepairCheckResult {
        if let Some(path) = onedrive_executable() {
            AppRepairCheckResult::new(
                "onedrive_installation",
                AppRepairCheckStatus::Pass,
                "installed",
            )
            .with_param("path", path.to_string_lossy().to_string())
        } else if onedrive_setup().is_some() {
            AppRepairCheckResult::new(
                "onedrive_installation",
                AppRepairCheckStatus::Error,
                "missingSetupAvailable",
            )
            .repair("install_onedrive", false)
        } else {
            AppRepairCheckResult::new(
                "onedrive_installation",
                AppRepairCheckStatus::Error,
                "missing",
            )
        }
    }

    fn check_onedrive_policy() -> AppRepairCheckResult {
        match (
            policy_value(HKEY_LOCAL_MACHINE),
            policy_value(HKEY_CURRENT_USER),
        ) {
            (Ok(Some(1)), _) => AppRepairCheckResult::new(
                "onedrive_policy",
                AppRepairCheckStatus::Blocked,
                "blockedMachine",
            ),
            (_, Ok(Some(1))) => AppRepairCheckResult::new(
                "onedrive_policy",
                AppRepairCheckStatus::Blocked,
                "blockedUser",
            ),
            (Ok(_), Ok(_)) => {
                AppRepairCheckResult::new("onedrive_policy", AppRepairCheckStatus::Pass, "allowed")
            }
            _ => AppRepairCheckResult::new(
                "onedrive_policy",
                AppRepairCheckStatus::Warning,
                "unavailable",
            ),
        }
    }

    fn check_onedrive_cloud_files() -> AppRepairCheckResult {
        match service_start_value("CldFlt") {
            Ok(2) => AppRepairCheckResult::new(
                "onedrive_cloud_files",
                AppRepairCheckStatus::Pass,
                "automatic",
            ),
            Ok(value) => AppRepairCheckResult::new(
                "onedrive_cloud_files",
                AppRepairCheckStatus::Warning,
                "wrongStartType",
            )
            .with_param("value", value)
            .repair("enable_cldflt", true),
            Err(_) => AppRepairCheckResult::new(
                "onedrive_cloud_files",
                AppRepairCheckStatus::Error,
                "unavailable",
            ),
        }
    }

    fn check_onedrive_process() -> AppRepairCheckResult {
        if onedrive_executable().is_none() {
            return AppRepairCheckResult::new(
                "onedrive_process",
                AppRepairCheckStatus::Warning,
                "notInstalled",
            );
        }
        let mut system = System::new();
        system.refresh_processes(ProcessesToUpdate::All, true);
        let running = system.processes().values().any(|process| {
            process
                .name()
                .to_string_lossy()
                .eq_ignore_ascii_case("OneDrive.exe")
        });
        if running {
            AppRepairCheckResult::new("onedrive_process", AppRepairCheckStatus::Pass, "running")
        } else {
            AppRepairCheckResult::new(
                "onedrive_process",
                AppRepairCheckStatus::Warning,
                "notRunning",
            )
            .repair("start_onedrive", false)
        }
    }

    fn check_onedrive_accounts() -> AppRepairCheckResult {
        let accounts = RegKey::predef(HKEY_CURRENT_USER)
            .open_subkey(r"Software\Microsoft\OneDrive\Accounts")
            .ok()
            .map(|key| key.enum_keys().filter_map(Result::ok).count())
            .unwrap_or(0);
        if accounts > 0 {
            AppRepairCheckResult::new(
                "onedrive_accounts",
                AppRepairCheckStatus::Pass,
                "configured",
            )
            .with_param("count", accounts as u64)
        } else {
            AppRepairCheckResult::new(
                "onedrive_accounts",
                AppRepairCheckStatus::Pass,
                "notConfigured",
            )
        }
    }

    pub(super) fn diagnose(target: AppRepairTarget, check_id: &str) -> AppRepairCheckResult {
        match (target, check_id) {
            (AppRepairTarget::Store, "store_package") => check_store_package(),
            (AppRepairTarget::Store, "store_registration") => check_store_registration(),
            (AppRepairTarget::Store, "store_appx_services") => check_services(
                check_id,
                &["AppXSvc", "ClipSVC", "InstallService"],
                "enable_store_services",
            ),
            (AppRepairTarget::Store, "store_update_services") => {
                check_services(check_id, &["BITS", "wuauserv"], "enable_update_services")
            }
            (AppRepairTarget::Store, "store_loopback_proxy") => check_loopback_proxy(
                check_id,
                super::STORE_LOOPBACK_FAMILIES,
                "exempt_store_loopback",
            ),
            (AppRepairTarget::Store, "store_cache_tool") => check_store_cache_tool(),
            (AppRepairTarget::OneDrive, "onedrive_installation") => check_onedrive_installation(),
            (AppRepairTarget::OneDrive, "onedrive_policy") => check_onedrive_policy(),
            (AppRepairTarget::OneDrive, "onedrive_cloud_files") => check_onedrive_cloud_files(),
            (AppRepairTarget::OneDrive, "onedrive_process") => check_onedrive_process(),
            (AppRepairTarget::OneDrive, "onedrive_accounts") => check_onedrive_accounts(),
            (AppRepairTarget::Edge, "edge_installation") => check_edge_installation(),
            (AppRepairTarget::Edge, "edge_login_services") => {
                check_services(check_id, EDGE_LOGIN_SERVICES, "enable_login_services")
            }
            (AppRepairTarget::Edge, "edge_broker_packages") => check_edge_broker_packages(),
            (AppRepairTarget::Edge, "edge_broker_loopback") => check_loopback_proxy(
                check_id,
                super::EDGE_LOGIN_LOOPBACK_FAMILIES,
                "exempt_broker_loopback",
            ),
            (AppRepairTarget::Edge, "edge_tls") => check_edge_tls(),
            _ => AppRepairCheckResult::new(check_id, AppRepairCheckStatus::Warning, "unavailable"),
        }
    }

    /// AppXSvc / ClipSVC 的服务 DACL 拒绝管理员 `SERVICE_CHANGE_CONFIG`，
    /// `sc.exe config` 会返回拒绝访问；直接把注册表 `Start` 改回 3（手动）。
    fn disabled_service_commands(services: &[&str]) -> Vec<String> {
        services
            .iter()
            .filter(|name| service_start_value(name).ok() == Some(4))
            .map(|name| super::enable_service_registry_command(name))
            .collect()
    }

    fn admin_commands(action: &str) -> Vec<String> {
        match action {
            "enable_store_services" => {
                disabled_service_commands(&["AppXSvc", "ClipSVC", "InstallService"])
            }
            "enable_update_services" => disabled_service_commands(&["BITS", "wuauserv"]),
            "reregister_store" => vec![REREGISTER_STORE_COMMAND.to_string()],
            "exempt_store_loopback" => super::store_loopback_exempt_commands(),
            "enable_login_services" => disabled_service_commands(EDGE_LOGIN_SERVICES),
            "exempt_broker_loopback" => super::edge_login_loopback_exempt_commands(),
            "enable_cldflt" => vec!["sc.exe config CldFlt start= auto".to_string()],
            _ => Vec::new(),
        }
    }

    fn is_admin_action(action: &str) -> bool {
        matches!(
            action,
            "enable_store_services"
                | "enable_update_services"
                | "reregister_store"
                | "exempt_store_loopback"
                | "enable_login_services"
                | "exempt_broker_loopback"
                | "enable_cldflt"
        )
    }

    fn run_admin_batch(actions: &[String]) -> HashMap<String, Result<(), String>> {
        let groups = actions
            .iter()
            .map(|action| ActionCommands {
                action: action.clone(),
                commands: admin_commands(action),
            })
            .collect::<Vec<_>>();
        run_action_batch(&groups, !is_elevated())
    }

    fn run_executable(path: &Path, argument: Option<&str>, wait: bool) -> Result<(), String> {
        let mut command = Command::new(path);
        command.with_hidden_window();
        if let Some(argument) = argument {
            command.arg(argument);
        }
        if wait {
            let status = command.status().map_err(|error| error.to_string())?;
            if !status.success() {
                return Err(format!("process exited with status {status}"));
            }
        } else {
            command.spawn().map_err(|error| error.to_string())?;
        }
        Ok(())
    }

    fn run_user_action(action: &str) -> Result<bool, String> {
        match action {
            "reset_store" => run_powershell(RESET_STORE_SCRIPT).map(|_| false),
            "reregister_broker" => run_powershell(REREGISTER_BROKER_SCRIPT).map(|_| false),
            "enable_tls12" => enable_user_tls12().map(|_| false),
            "reset_token_cache" => reset_token_cache().map(|_| false),
            "install_onedrive" => {
                let setup =
                    onedrive_setup().ok_or_else(|| "OneDriveSetup.exe missing".to_string())?;
                run_executable(&setup, Some("/silent"), true)?;
                onedrive_executable()
                    .map(|_| false)
                    .ok_or_else(|| "OneDrive installation did not complete".to_string())
            }
            "start_onedrive" => {
                let executable =
                    onedrive_executable().ok_or_else(|| "OneDrive.exe missing".to_string())?;
                run_executable(&executable, None, false).map(|_| false)
            }
            "reset_onedrive" => {
                let executable =
                    onedrive_executable().ok_or_else(|| "OneDrive.exe missing".to_string())?;
                run_executable(&executable, Some("/reset"), true)?;
                thread::sleep(Duration::from_secs(2));
                run_executable(&executable, None, false).map(|_| false)
            }
            _ => Err("unsupported user action".to_string()),
        }
    }

    pub(super) fn repair(actions: Vec<String>) -> Vec<AppRepairActionResult> {
        let policy_blocked = policy_value(HKEY_LOCAL_MACHINE).ok().flatten() == Some(1)
            || policy_value(HKEY_CURRENT_USER).ok().flatten() == Some(1);
        let targets_onedrive = actions.iter().any(|action| {
            matches!(
                action.as_str(),
                "install_onedrive" | "enable_cldflt" | "start_onedrive" | "reset_onedrive"
            )
        });
        if policy_blocked && targets_onedrive {
            return actions
                .into_iter()
                .map(|action| AppRepairActionResult::failure(&action, "policyBlocked"))
                .collect();
        }

        let admin_actions = actions
            .iter()
            .filter(|action| is_admin_action(action))
            .cloned()
            .collect::<Vec<_>>();
        let admin_results = run_admin_batch(&admin_actions);

        actions
            .into_iter()
            .map(|action| {
                if is_admin_action(&action) {
                    match admin_results.get(&action) {
                        Some(Ok(())) => {
                            AppRepairActionResult::success(&action, action == "enable_cldflt")
                        }
                        _ => AppRepairActionResult::failure(&action, "adminFailed"),
                    }
                } else {
                    match run_user_action(&action) {
                        Ok(restart_required) => {
                            AppRepairActionResult::success(&action, restart_required)
                        }
                        Err(_) => AppRepairActionResult::failure(&action, "actionFailed"),
                    }
                }
            })
            .collect()
    }
}

#[cfg(windows)]
fn diagnose_inner(target: AppRepairTarget, check_id: &str) -> AppRepairCheckResult {
    windows_impl::diagnose(target, check_id)
}

#[cfg(not(windows))]
fn diagnose_inner(_target: AppRepairTarget, check_id: &str) -> AppRepairCheckResult {
    AppRepairCheckResult::new(check_id, AppRepairCheckStatus::Error, "windowsOnly")
}

#[cfg(windows)]
fn repair_inner(
    _target: AppRepairTarget,
    actions: Vec<String>,
) -> IpcResult<Vec<AppRepairActionResult>> {
    let _guard = APP_REPAIR_LOCK.try_lock().map_err(|_| {
        app_repair_error(
            "repair_in_progress",
            "An application repair is already in progress",
        )
    })?;
    Ok(windows_impl::repair(actions))
}

#[cfg(not(windows))]
fn repair_inner(
    _target: AppRepairTarget,
    actions: Vec<String>,
) -> IpcResult<Vec<AppRepairActionResult>> {
    Ok(actions
        .into_iter()
        .map(|action| AppRepairActionResult::failure(&action, "windowsOnly"))
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    mod service_commands {
        include!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../tests/rust/src-tauri/app_repair_service_commands.rs"
        ));
    }

    mod store_loopback {
        include!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../tests/rust/src-tauri/app_repair_store_loopback.rs"
        ));
    }

    mod edge_login {
        include!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../tests/rust/src-tauri/app_repair_edge_login.rs"
        ));
    }

    #[test]
    fn rejects_cross_target_and_unknown_actions() {
        assert!(
            normalized_actions(AppRepairTarget::Store, vec!["reset_onedrive".to_string()]).is_err()
        );
        assert!(normalized_actions(
            AppRepairTarget::OneDrive,
            vec!["delete_everything".to_string()]
        )
        .is_err());
    }

    #[test]
    fn deduplicates_and_orders_actions_by_target_contract() {
        let actions = normalized_actions(
            AppRepairTarget::Store,
            vec![
                "reset_store".to_string(),
                "reregister_store".to_string(),
                "reset_store".to_string(),
            ],
        )
        .unwrap();
        assert_eq!(actions, vec!["reregister_store", "reset_store"]);
    }

    #[test]
    fn validates_each_targets_check_catalog() {
        assert!(validate_check(AppRepairTarget::Store, "store_package").is_ok());
        assert!(validate_check(AppRepairTarget::OneDrive, "store_package").is_err());
    }
}
