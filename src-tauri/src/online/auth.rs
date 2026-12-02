//! account.0w0.online（Logto OIDC）登录与账号态。
//!
//! 流程：Rust 生成 PKCE verifier / state / nonce → 在应用内的独立登录窗口
//! 打开授权页（无痕、无 IPC 权限）→ `on_navigation` 拦截回调地址，页面不会
//! 真正加载回调 → Rust 以公共客户端身份兑换令牌并写入 Windows 凭据管理器。
//! 授权码、verifier 和令牌全程不进入主 WebView。

use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use reqwest::Url;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent};
use zeroize::Zeroize;

use super::{account_issuer, avatar, credential_store, http_client};
use crate::ipc_error::{IpcError, IpcResult};

/// Logto 控制台中 MxTools 原生应用（Native）的 App ID（公开客户端，非机密）。
/// 构建时可用 `MXTOOLS_LOGTO_CLIENT_ID` 覆盖；显式设为空时登录会明确报错。
const CLIENT_ID: &str = match option_env!("MXTOOLS_LOGTO_CLIENT_ID") {
    Some(value) => value,
    None => "4s4ol0nfcvmmr7xeyo6hx",
};
/// 回调地址只用于被登录窗口拦截，不会真正发起请求；需在 Logto 中登记。
pub(super) const REDIRECT_URI: &str = "http://127.0.0.1/mxtools/callback";
/// 登录窗口自绘关闭按钮导航到这里，被拦截后按取消处理，同样不会真正发起请求。
const CANCEL_URI: &str = "http://127.0.0.1/mxtools/cancel";
const LOGIN_WINDOW_TITLE: &str = "登录 0w0 账号";
/// 预设 API 资源标识；带上它 Logto 才会签发可由预设服务用 JWKS 校验的 JWT。
pub(super) const PRESET_API_RESOURCE: &str = "https://mxtools.0w0.online/api";
const SCOPES: &str = "openid offline_access profile email";
const LOGIN_WINDOW_LABEL: &str = "account-login-window";
const LOGIN_TIMEOUT: Duration = Duration::from_secs(15 * 60);

#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub(super) struct StoredTokens {
    pub(super) access_token: String,
    pub(super) refresh_token: String,
    pub(super) access_token_expires_at: String,
    pub(super) account: OnlineAccount,
}

impl Drop for StoredTokens {
    fn drop(&mut self) {
        self.access_token.zeroize();
        self.refresh_token.zeroize();
    }
}

/// 串行化 refresh：refresh token 会轮换，并发请求用同一个旧 token 时，
/// 落败者会收到 invalid_grant 并误删刚轮换出的新凭据。
static REFRESH_LOCK: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());

/// access token 剩余有效期不足该值时提前 refresh，吸收时钟偏差与请求耗时。
const ACCESS_TOKEN_REFRESH_SKEW_SECS: i64 = 60;

/// 账号资料来自 id_token；身份标识是 Logto 的 `sub`，权限由预设服务配置决定。
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct OnlineAccount {
    pub id: String,
    #[serde(default)]
    pub email: Option<String>,
    #[serde(default)]
    pub display_name: Option<String>,
    #[serde(default)]
    pub avatar_url: Option<String>,
}

#[derive(Deserialize)]
struct TokenResponse {
    access_token: String,
    #[serde(default)]
    refresh_token: Option<String>,
    #[serde(default)]
    id_token: Option<String>,
    expires_in: i64,
}

impl Drop for TokenResponse {
    fn drop(&mut self) {
        self.access_token.zeroize();
        if let Some(token) = self.refresh_token.as_mut() {
            token.zeroize();
        }
    }
}

#[derive(Deserialize)]
pub(super) struct IdTokenClaims {
    iss: String,
    aud: Value,
    sub: String,
    #[serde(default)]
    nonce: Option<String>,
    #[serde(default)]
    name: Option<String>,
    #[serde(default)]
    username: Option<String>,
    #[serde(default)]
    email: Option<String>,
    #[serde(default)]
    picture: Option<String>,
}

/// 服务端错误体：OIDC 的 `error_description`/`error`，或 `message`（字符串/数组）。
pub(super) fn server_message(body: &Value) -> Option<String> {
    if let Some(text) = body.get("error_description").and_then(Value::as_str) {
        return Some(text.to_string());
    }
    match body.get("message") {
        Some(Value::String(text)) => Some(text.clone()),
        Some(Value::Array(items)) => Some(
            items
                .iter()
                .filter_map(Value::as_str)
                .collect::<Vec<_>>()
                .join("; "),
        ),
        _ => body
            .get("error")
            .and_then(Value::as_str)
            .map(str::to_string),
    }
}

async fn error_from_response(response: reqwest::Response) -> IpcError {
    let status = response.status();
    let body = response.json::<Value>().await.unwrap_or(Value::Null);
    let message = server_message(&body).unwrap_or_else(|| format!("HTTP {}", status.as_u16()));
    let code = match status.as_u16() {
        429 => "online_auth.rate_limited",
        401 | 403 => "online_auth.unauthorized",
        400 | 422 => "online_auth.rejected",
        _ => "online_auth.server_error",
    };
    IpcError::new(code, message).with_detail("httpStatus", status.as_u16())
}

fn network_error(error: reqwest::Error) -> IpcError {
    IpcError::new("online_auth.network", error.to_string())
}

fn protocol_error(message: impl Into<String>) -> IpcError {
    IpcError::new("online_auth.protocol", message)
}

fn credential_error(code: u32) -> IpcError {
    IpcError::new("online_auth.credential_store", "凭据管理器操作失败")
        .with_detail("win32Code", code)
}

fn save_tokens(tokens: &StoredTokens) -> IpcResult<()> {
    let mut blob = serde_json::to_vec(tokens)
        .map_err(|error| IpcError::new("online_auth.credential_store", error.to_string()))?;
    let result = credential_store::save(&blob).map_err(credential_error);
    blob.zeroize();
    result
}

fn load_tokens() -> IpcResult<Option<StoredTokens>> {
    let Some(mut blob) = credential_store::load().map_err(credential_error)? else {
        return Ok(None);
    };
    let parsed = serde_json::from_slice::<StoredTokens>(&blob);
    blob.zeroize();
    match parsed {
        Ok(tokens) => Ok(Some(tokens)),
        // 旧的 Apex 设备码凭据或损坏的凭据：清掉并视为未登录。
        Err(_) => {
            credential_store::delete().map_err(credential_error)?;
            Ok(None)
        }
    }
}

fn client_id() -> IpcResult<&'static str> {
    if CLIENT_ID.trim().is_empty() {
        return Err(IpcError::new(
            "online_auth.not_configured",
            "此版本未配置 account.0w0.online 登录客户端",
        ));
    }
    Ok(CLIENT_ID)
}

/// 登录窗口无系统边框（Windows 11 由 DWM 绘制圆角与阴影），由注入脚本在页面顶部
/// 画一条可拖动的标题栏和关闭按钮；关闭按钮导航到被拦截的取消地址，不需要
/// 给外部页面开放任何 IPC。同时隐藏页面滚动条（仍可滚轮滚动）。
fn login_frame_script(title: &str) -> IpcResult<String> {
    let title = serde_json::to_string(title).map_err(|error| protocol_error(error.to_string()))?;
    let cancel =
        serde_json::to_string(CANCEL_URI).map_err(|error| protocol_error(error.to_string()))?;
    Ok(format!(
        r#"(() => {{
  if (window.top !== window || !/^https?:$/.test(location.protocol)) return;
  const mount = () => {{
    if (document.getElementById('mxtools-login-frame')) return;
    const page = document.createElement('style');
    page.textContent = 'html, body {{ scrollbar-width: none; }} ::-webkit-scrollbar {{ display: none; width: 0; height: 0; }}';
    const host = document.createElement('div');
    host.id = 'mxtools-login-frame';
    host.style.cssText = 'position:fixed;inset:0 0 auto 0;height:40px;z-index:2147483647;app-region:drag;-webkit-app-region:drag;';
    const root = host.attachShadow({{ mode: 'closed' }});
    root.innerHTML = `<style>
      :host {{ all: initial; }}
      .bar {{ display:flex; align-items:center; height:40px; padding:0 6px 0 14px; gap:8px;
        font:500 12px/1 "Segoe UI Variable Text","Segoe UI","Microsoft YaHei UI",sans-serif;
        color:rgba(255,255,255,.72); user-select:none; }}
      .title {{ flex:1; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; letter-spacing:.02em; }}
      button {{ app-region:no-drag; -webkit-app-region:no-drag; display:grid; place-items:center;
        width:28px; height:28px; padding:0; border:0; border-radius:6px; background:transparent;
        color:inherit; cursor:pointer; transition:background-color .12s, color .12s; }}
      button:hover {{ background:#c42b1c; color:#fff; }}
      button:active {{ background:#a52517; color:#fff; }}
      button:focus-visible {{ outline:2px solid #4a9eff; outline-offset:-2px; }}
      @media (prefers-color-scheme: light) {{ .bar {{ color:rgba(0,0,0,.66); }} }}
    </style><div class="bar"><span class="title"></span><button type="button" aria-label="关闭" title="关闭">
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 1l8 8M9 1L1 9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>
    </button></div>`;
    root.querySelector('.title').textContent = {title};
    root.querySelector('button').addEventListener('click', () => {{ location.href = {cancel}; }});
    (document.head || document.documentElement).appendChild(page);
    document.documentElement.appendChild(host);
  }};
  if (document.documentElement) mount();
  document.addEventListener('DOMContentLoaded', mount, {{ once: true }});
}})();"#
    ))
}

fn random_url_token() -> IpcResult<String> {
    let mut bytes = [0u8; 32];
    getrandom::fill(&mut bytes)
        .map_err(|error| IpcError::new("online_auth.random", error.to_string()))?;
    let token = URL_SAFE_NO_PAD.encode(bytes);
    bytes.zeroize();
    Ok(token)
}

pub(super) fn pkce_challenge(verifier: &str) -> String {
    URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()))
}

pub(super) fn authorization_url(
    issuer: &str,
    client_id: &str,
    state: &str,
    nonce: &str,
    challenge: &str,
) -> IpcResult<Url> {
    let mut url = Url::parse(&format!("{issuer}/auth"))
        .map_err(|error| IpcError::new("online_auth.client_init", error.to_string()))?;
    url.query_pairs_mut()
        .append_pair("client_id", client_id)
        .append_pair("redirect_uri", REDIRECT_URI)
        .append_pair("response_type", "code")
        .append_pair("scope", SCOPES)
        .append_pair("resource", PRESET_API_RESOURCE)
        // Logto 只在 consent 提示下签发 refresh token。
        .append_pair("prompt", "consent")
        .append_pair("state", state)
        .append_pair("nonce", nonce)
        .append_pair("code_challenge", challenge)
        .append_pair("code_challenge_method", "S256");
    Ok(url)
}

/// 是否为登记的回调地址（scheme/host/port/path 完全一致）。
pub(super) fn is_redirect_target(url: &Url) -> bool {
    is_same_target(url, REDIRECT_URI)
}

fn is_same_target(url: &Url, target: &str) -> bool {
    let Ok(expected) = Url::parse(target) else {
        return false;
    };
    url.scheme() == expected.scheme()
        && url.host_str() == expected.host_str()
        && url.port_or_known_default() == expected.port_or_known_default()
        && url.path() == expected.path()
}

#[derive(Debug, PartialEq)]
pub(super) enum CallbackOutcome {
    Code(String),
    Denied,
    Failed(String),
}

/// 解析回调参数；state 不一致视为伪造回调。
pub(super) fn parse_callback(url: &Url, expected_state: &str) -> CallbackOutcome {
    let mut code = None;
    let mut state = None;
    let mut error = None;
    let mut description = None;
    for (key, value) in url.query_pairs() {
        match key.as_ref() {
            "code" => code = Some(value.into_owned()),
            "state" => state = Some(value.into_owned()),
            "error" => error = Some(value.into_owned()),
            "error_description" => description = Some(value.into_owned()),
            _ => {}
        }
    }
    if state.as_deref() != Some(expected_state) {
        return CallbackOutcome::Failed("登录回调的 state 不匹配".into());
    }
    match (code, error) {
        (_, Some(error)) if error == "access_denied" => CallbackOutcome::Denied,
        (_, Some(error)) => CallbackOutcome::Failed(description.unwrap_or(error)),
        (Some(code), None) if !code.is_empty() => CallbackOutcome::Code(code),
        _ => CallbackOutcome::Failed("登录回调缺少授权码".into()),
    }
}

/// 仅解码 id_token 载荷：令牌直接来自 TLS 下的 token 端点（OIDC Core 3.1.3.7），
/// 此处校验 iss / aud / nonce；签名由需要信任它的预设服务端用 JWKS 校验访问令牌。
pub(super) fn decode_id_token(token: &str) -> IpcResult<IdTokenClaims> {
    let payload = token
        .split('.')
        .nth(1)
        .ok_or_else(|| protocol_error("id_token 格式无效"))?;
    let bytes = URL_SAFE_NO_PAD
        .decode(payload.trim_end_matches('='))
        .map_err(|_| protocol_error("id_token 格式无效"))?;
    serde_json::from_slice(&bytes).map_err(|_| protocol_error("id_token 载荷无效"))
}

pub(super) fn validate_claims(
    claims: &IdTokenClaims,
    issuer: &str,
    client_id: &str,
    nonce: Option<&str>,
) -> IpcResult<()> {
    let audience_ok = match &claims.aud {
        Value::String(aud) => aud == client_id,
        Value::Array(items) => items.iter().any(|item| item.as_str() == Some(client_id)),
        _ => false,
    };
    if claims.iss != issuer || !audience_ok || claims.sub.trim().is_empty() {
        return Err(protocol_error("id_token 的签发方或受众不匹配"));
    }
    if let Some(expected) = nonce {
        if claims.nonce.as_deref() != Some(expected) {
            return Err(protocol_error("id_token 的 nonce 不匹配"));
        }
    }
    Ok(())
}

fn non_empty(value: &Option<String>) -> Option<String> {
    value
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_string)
}

pub(super) fn account_from_claims(claims: &IdTokenClaims) -> OnlineAccount {
    OnlineAccount {
        id: claims.sub.clone(),
        email: non_empty(&claims.email),
        display_name: non_empty(&claims.name).or_else(|| non_empty(&claims.username)),
        avatar_url: non_empty(&claims.picture),
    }
}

fn expires_at(expires_in: i64) -> String {
    (chrono::Utc::now() + chrono::Duration::seconds(expires_in.max(0))).to_rfc3339()
}

async fn request_tokens(
    client: &reqwest::Client,
    form: &[(&str, &str)],
) -> IpcResult<Result<TokenResponse, IpcError>> {
    let response = client
        .post(format!("{}/token", account_issuer()))
        .form(form)
        .send()
        .await
        .map_err(network_error)?;
    if !response.status().is_success() {
        return Ok(Err(error_from_response(response).await));
    }
    response
        .json::<TokenResponse>()
        .await
        .map(Ok)
        .map_err(|error| protocol_error(error.to_string()))
}

type CallbackSender = Arc<Mutex<Option<tokio::sync::oneshot::Sender<Option<Url>>>>>;

fn send_callback(sender: &CallbackSender, value: Option<Url>) {
    if let Some(sender) = sender.lock().expect("login callback lock poisoned").take() {
        let _ = sender.send(value);
    }
}

/// 在应用内登录窗口完成 account.0w0.online 授权，返回登录后的账号。
/// 用户关闭登录窗口返回 `online_auth.cancelled`。
#[tauri::command]
pub async fn online_auth_login(app: tauri::AppHandle) -> IpcResult<OnlineAccount> {
    let client_id = client_id()?;
    if let Some(existing) = app.get_webview_window(LOGIN_WINDOW_LABEL) {
        let _ = existing.set_focus();
        return Err(IpcError::new(
            "online_auth.login_in_progress",
            "登录窗口已打开",
        ));
    }
    let issuer = account_issuer();
    let mut verifier = random_url_token()?;
    let state = random_url_token()?;
    let nonce = random_url_token()?;
    let auth_url = authorization_url(
        &issuer,
        client_id,
        &state,
        &nonce,
        &pkce_challenge(&verifier),
    )?;

    let login_frame = login_frame_script(LOGIN_WINDOW_TITLE)?;

    let (sender, receiver) = tokio::sync::oneshot::channel::<Option<Url>>();
    let sender: CallbackSender = Arc::new(Mutex::new(Some(sender)));
    let navigation_sender = sender.clone();

    let mut builder =
        WebviewWindowBuilder::new(&app, LOGIN_WINDOW_LABEL, WebviewUrl::External(auth_url))
            .title(LOGIN_WINDOW_TITLE)
            .inner_size(540.0, 720.0)
            // 无系统标题栏：Windows 11 用系统圆角与阴影，Windows 10 由 window_corners 裁圆角；关闭按钮由 login_frame 自绘。
            .decorations(false)
            .shadow(true)
            .resizable(false)
            .minimizable(false)
            .maximizable(false)
            .center()
            .incognito(true)
            .initialization_script(&login_frame)
            .on_new_window(|_, _| tauri::webview::NewWindowResponse::Deny)
            .on_navigation(move |url| {
                if is_redirect_target(url) {
                    send_callback(&navigation_sender, Some(url.clone()));
                    return false;
                }
                if is_same_target(url, CANCEL_URI) {
                    send_callback(&navigation_sender, None);
                    return false;
                }
                matches!(url.scheme(), "https" | "http") || url.as_str() == "about:blank"
            });
    if let Some(main) = app.get_webview_window("main") {
        // 标题栏与页面配色跟随主窗口的明暗主题。
        if let Ok(theme) = main.theme() {
            builder = builder.theme(Some(theme));
        }
        builder = builder
            .parent(&main)
            .map_err(|error| IpcError::new("online_auth.window", error.to_string()))?;
    }
    let window = builder
        .build()
        .map_err(|error| IpcError::new("online_auth.window", error.to_string()))?;
    crate::window_corners::apply_clipped_rounded_corners(&window);
    let close_sender = sender.clone();
    window.on_window_event(move |event| {
        if matches!(
            event,
            WindowEvent::CloseRequested { .. } | WindowEvent::Destroyed
        ) {
            send_callback(&close_sender, None);
        }
    });

    let callback = tokio::time::timeout(LOGIN_TIMEOUT, receiver).await;
    let _ = window.close();
    let callback = match callback {
        Ok(Ok(Some(url))) => url,
        Ok(_) => {
            verifier.zeroize();
            return Err(IpcError::new("online_auth.cancelled", "已取消登录"));
        }
        Err(_) => {
            verifier.zeroize();
            return Err(IpcError::new("online_auth.expired", "登录超时，请重试"));
        }
    };

    let mut code = match parse_callback(&callback, &state) {
        CallbackOutcome::Code(code) => code,
        CallbackOutcome::Denied => {
            verifier.zeroize();
            return Err(IpcError::new("online_auth.denied", "授权被拒绝"));
        }
        CallbackOutcome::Failed(message) => {
            verifier.zeroize();
            return Err(protocol_error(message));
        }
    };

    let client = http_client()?;
    let exchanged = request_tokens(
        &client,
        &[
            ("grant_type", "authorization_code"),
            ("client_id", client_id),
            ("code", &code),
            ("redirect_uri", REDIRECT_URI),
            ("code_verifier", &verifier),
            ("resource", PRESET_API_RESOURCE),
        ],
    )
    .await;
    code.zeroize();
    verifier.zeroize();
    let mut response = exchanged??;

    let id_token = response
        .id_token
        .take()
        .ok_or_else(|| protocol_error("令牌响应缺少 id_token"))?;
    let claims = decode_id_token(&id_token)?;
    validate_claims(&claims, &issuer, client_id, Some(&nonce))?;
    let refresh_token = response
        .refresh_token
        .take()
        .ok_or_else(|| protocol_error("令牌响应缺少 refresh_token"))?;
    let tokens = StoredTokens {
        access_token: std::mem::take(&mut response.access_token),
        refresh_token,
        access_token_expires_at: expires_at(response.expires_in),
        account: account_from_claims(&claims),
    };
    save_tokens(&tokens)?;
    avatar::remember_avatar_url(tokens.account.avatar_url.as_deref());
    super::presets::spawn_profile_sync(id_token, tokens.access_token.clone());
    Ok(tokens.account.clone())
}

/// 关闭进行中的登录窗口；等待中的 `online_auth_login` 随之返回取消。
#[tauri::command]
pub fn online_auth_cancel_login(app: tauri::AppHandle) -> IpcResult<()> {
    if let Some(window) = app.get_webview_window(LOGIN_WINDOW_LABEL) {
        let _ = window.close();
    }
    Ok(())
}

/// 用 refresh token 换新令牌。返回 `Ok(None)` 表示 refresh 已失效（应登出）。
async fn refresh_tokens(
    client: &reqwest::Client,
    current: &StoredTokens,
) -> IpcResult<Option<StoredTokens>> {
    let client_id = client_id()?;
    let mut response = match request_tokens(
        client,
        &[
            ("grant_type", "refresh_token"),
            ("client_id", client_id),
            ("refresh_token", &current.refresh_token),
            ("resource", PRESET_API_RESOURCE),
        ],
    )
    .await?
    {
        Ok(response) => response,
        Err(error)
            if error.code == "online_auth.rejected" || error.code == "online_auth.unauthorized" =>
        {
            return Ok(None)
        }
        Err(error) => return Err(error),
    };
    let mut account = current.account.clone();
    let id_token = response.id_token.take();
    if let Some(id_token) = &id_token {
        let claims = decode_id_token(id_token)?;
        validate_claims(&claims, &account_issuer(), client_id, None)?;
        if claims.sub != current.account.id {
            return Err(protocol_error("刷新后的账号与当前账号不一致"));
        }
        account = account_from_claims(&claims);
    }
    let tokens = StoredTokens {
        access_token: std::mem::take(&mut response.access_token),
        refresh_token: response
            .refresh_token
            .take()
            .unwrap_or_else(|| current.refresh_token.clone()),
        access_token_expires_at: expires_at(response.expires_in),
        account,
    };
    save_tokens(&tokens)?;
    avatar::remember_avatar_url(tokens.account.avatar_url.as_deref());
    if let Some(id_token) = id_token {
        super::presets::spawn_profile_sync(id_token, tokens.access_token.clone());
    }
    Ok(Some(tokens))
}

/// 在 [`REFRESH_LOCK`] 内 refresh。进锁后重新读取凭据：若其他调用已轮换
/// refresh token，直接复用新凭据；refresh 失效时，仅当凭据仍是本次使用的
/// 旧凭据才删除，避免误删并发的新登录。返回 `Ok(None)` 表示应视为未登录。
async fn refresh_serialized(
    client: &reqwest::Client,
    stale: &StoredTokens,
) -> IpcResult<Option<StoredTokens>> {
    let _guard = REFRESH_LOCK.lock().await;
    let Some(current) = load_tokens()? else {
        return Ok(None);
    };
    if current.refresh_token != stale.refresh_token {
        return Ok(Some(current));
    }
    if let Some(renewed) = refresh_tokens(client, &current).await? {
        return Ok(Some(renewed));
    }
    match load_tokens()? {
        Some(latest) if latest.refresh_token != stale.refresh_token => Ok(Some(latest)),
        _ => {
            credential_store::delete().map_err(credential_error)?;
            Ok(None)
        }
    }
}

/// access token 是否仍在有效期内（留出 [`ACCESS_TOKEN_REFRESH_SKEW_SECS`]）。
/// 过期时间无法解析时返回 `None`，调用方按已过期处理。
pub(super) fn access_token_is_fresh(
    expires_at: &str,
    now: chrono::DateTime<chrono::Utc>,
) -> Option<bool> {
    let expires_at = chrono::DateTime::parse_from_rfc3339(expires_at.trim()).ok()?;
    Some(
        expires_at.with_timezone(&chrono::Utc)
            > now + chrono::Duration::seconds(ACCESS_TOKEN_REFRESH_SKEW_SECS),
    )
}

/// 读取当前登录账号；未登录返回 `null`。令牌过期时尝试 refresh：refresh
/// 失效则清除本地凭据，网络故障时保留登录态并返回本地缓存的账号资料。
#[tauri::command]
pub async fn online_auth_get_account() -> IpcResult<Option<OnlineAccount>> {
    let Some(tokens) = load_tokens()? else {
        avatar::remember_avatar_url(None);
        return Ok(None);
    };
    if access_token_is_fresh(&tokens.access_token_expires_at, chrono::Utc::now()) == Some(true) {
        avatar::remember_avatar_url(tokens.account.avatar_url.as_deref());
        return Ok(Some(tokens.account.clone()));
    }
    let client = http_client()?;
    match refresh_serialized(&client, &tokens).await {
        Ok(Some(renewed)) => Ok(Some(renewed.account.clone())),
        Ok(None) => {
            avatar::remember_avatar_url(None);
            Ok(None)
        }
        Err(error) if error.code == "online_auth.network" => {
            avatar::remember_avatar_url(tokens.account.avatar_url.as_deref());
            Ok(Some(tokens.account.clone()))
        }
        Err(error) => Err(error),
    }
}

/// 供其他在线功能以登录态调用 API：返回当前有效的 access token，
/// 必要时自动 refresh；refresh 失效时清除本地凭据并返回 `None`。
pub(super) async fn current_access_token() -> IpcResult<Option<String>> {
    let Some(mut tokens) = load_tokens()? else {
        return Ok(None);
    };
    if access_token_is_fresh(&tokens.access_token_expires_at, chrono::Utc::now()) == Some(true) {
        return Ok(Some(std::mem::take(&mut tokens.access_token)));
    }
    let client = http_client()?;
    Ok(refresh_serialized(&client, &tokens)
        .await?
        .map(|mut renewed| std::mem::take(&mut renewed.access_token)))
}

/// 预设服务拒绝了本地仍判定为有效的 access token（签名密钥轮换、本机时钟
/// 偏差等）：强制 refresh 一次。若其他请求已轮换出新 token 则直接复用；
/// refresh token 也失效时 [`refresh_serialized`] 会清除凭据并返回 `None`。
pub(super) async fn renew_rejected_access_token(rejected: &str) -> IpcResult<Option<String>> {
    let Some(mut tokens) = load_tokens()? else {
        return Ok(None);
    };
    if tokens.access_token != rejected {
        return Ok(Some(std::mem::take(&mut tokens.access_token)));
    }
    let client = http_client()?;
    Ok(refresh_serialized(&client, &tokens)
        .await?
        .map(|mut renewed| std::mem::take(&mut renewed.access_token)))
}

/// 登出：在账号服务撤销 refresh token（尽力而为）并删除本地凭据。
/// 登录窗口是无痕的，不留下需要额外结束的浏览器会话。
#[tauri::command]
pub async fn online_auth_logout() -> IpcResult<()> {
    let _guard = REFRESH_LOCK.lock().await;
    if let Some(tokens) = load_tokens()? {
        if let (Ok(client), Ok(client_id)) = (http_client(), client_id()) {
            let _ = client
                .post(format!("{}/token/revocation", account_issuer()))
                .form(&[
                    ("token", tokens.refresh_token.as_str()),
                    ("token_type_hint", "refresh_token"),
                    ("client_id", client_id),
                ])
                .send()
                .await;
        }
    }
    credential_store::delete().map_err(credential_error)?;
    avatar::remember_avatar_url(None);
    Ok(())
}

#[cfg(test)]
mod tests {
    include!(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../tests/rust/src-tauri/online_auth_security.rs"
    ));
}
