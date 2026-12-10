//! 在线预设：浏览与「使用」匿名可用；发布、评论、点赞、举报与作者管理需要登录。
//! 已登录时公开读取也携带令牌，服务端据此标记「我已点赞」；令牌无效时服务端
//! 按匿名处理。响应按 JSON 透传给前端，结构校验由服务端负责。

use serde_json::Value;

use super::auth::{current_access_token, renew_rejected_access_token};
use super::{http_client, preset_api_base as api_base};
use crate::ipc_error::{IpcError, IpcResult};

fn not_logged_in() -> IpcError {
    IpcError::new("online_auth.not_logged_in", "尚未登录在线账号")
}

fn session_expired() -> IpcError {
    IpcError::new("online_auth.session_expired", "登录已失效，请重新登录")
}

pub(super) fn network_error(error: reqwest::Error) -> IpcError {
    IpcError::new("online_presets.network", error.to_string())
}

fn protocol_error(error: reqwest::Error) -> IpcError {
    IpcError::new("online_presets.protocol", error.to_string())
}

pub(super) fn validate_comment_body(body: String) -> IpcResult<String> {
    let body = body.trim().to_string();
    // JavaScript's Zod `.max(1000)` counts UTF-16 code units; mirror that
    // boundary here so emoji and other astral characters cannot pass IPC and
    // then be rejected by the service.
    if body.is_empty() || body.encode_utf16().count() > 1000 {
        return Err(IpcError::new(
            "online_presets.invalid_comment",
            "评论内容无效",
        ));
    }
    Ok(body)
}

/// Upper bound for one serialized preset payload sent to the service.
pub(super) const PUBLISH_PAYLOAD_MAX_BYTES: usize = 256 * 1024;

fn invalid_publish(message: &str) -> IpcError {
    IpcError::new("online_presets.invalid_publish", message)
}

/// Validate user-entered publish fields and the payload before any upload.
/// Lengths mirror the service's Zod limits (UTF-16 code units).
pub(super) fn validate_publish_input(
    title: String,
    description: Option<String>,
    payload: &Value,
) -> IpcResult<(String, Option<String>)> {
    let info = validate_info(title, description)?;
    validate_payload(payload)?;
    Ok(info)
}

/// 标题与说明的校验（发布与修改信息共用）。
pub(super) fn validate_info(
    title: String,
    description: Option<String>,
) -> IpcResult<(String, Option<String>)> {
    let title = title.trim().to_string();
    if title.is_empty() || title.encode_utf16().count() > 80 || title.chars().any(char::is_control)
    {
        return Err(invalid_publish("预设标题无效"));
    }
    let description = description
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty());
    if let Some(value) = &description {
        let bad_control = value
            .chars()
            .any(|ch| ch.is_control() && !matches!(ch, '\n' | '\r' | '\t'));
        if value.encode_utf16().count() > 2000 || bad_control {
            return Err(invalid_publish("预设描述无效"));
        }
    }
    Ok((title, description))
}

fn validate_payload(payload: &Value) -> IpcResult<()> {
    let is_snapshot = payload
        .get("kind")
        .and_then(Value::as_str)
        .is_some_and(|kind| kind == "apex-config-snapshot");
    let size = serde_json::to_vec(payload)
        .map(|bytes| bytes.len())
        .unwrap_or(usize::MAX);
    if !is_snapshot || size > PUBLISH_PAYLOAD_MAX_BYTES {
        return Err(invalid_publish("预设内容无效"));
    }
    Ok(())
}

/// 新版本说明可选，最多 200 个 UTF-16 单元、单行。
pub(super) fn validate_version_note(
    note: Option<String>,
    payload: &Value,
) -> IpcResult<Option<String>> {
    validate_payload(payload)?;
    let note = note
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty());
    if let Some(value) = &note {
        if value.encode_utf16().count() > 200 || value.chars().any(char::is_control) {
            return Err(invalid_publish("版本说明无效"));
        }
    }
    Ok(note)
}

pub(super) fn preset_id(id: String) -> IpcResult<String> {
    let valid = !id.is_empty()
        && id.len() <= 128
        && id
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_' | b'.'));
    if valid {
        Ok(id)
    } else {
        Err(IpcError::new("online_presets.invalid_id", "预设标识无效"))
    }
}

pub(super) async fn error_from_response(response: reqwest::Response) -> IpcError {
    let status = response.status();
    let body = response.json::<Value>().await.unwrap_or(Value::Null);
    let message =
        super::auth::server_message(&body).unwrap_or_else(|| format!("HTTP {}", status.as_u16()));
    let code = match status.as_u16() {
        429 => "online_presets.rate_limited",
        401 | 403 => "online_auth.unauthorized",
        404 => "online_presets.not_found",
        409 => "online_presets.conflict",
        503 => "online_presets.unavailable",
        400 | 422 => "online_presets.rejected",
        _ => "online_presets.server_error",
    };
    IpcError::new(code, message).with_detail("httpStatus", status.as_u16())
}

async fn read_json(response: reqwest::Response) -> IpcResult<Value> {
    if !response.status().is_success() {
        return Err(error_from_response(response).await);
    }
    response.json::<Value>().await.map_err(protocol_error)
}

async fn bearer_token() -> IpcResult<String> {
    current_access_token().await?.ok_or_else(not_logged_in)
}

/// 公开读取：已登录时附带令牌（仅用于标记点赞等个人状态），取令牌失败按匿名。
pub(super) async fn send_public(request: reqwest::RequestBuilder) -> IpcResult<Value> {
    let request = match current_access_token().await {
        Ok(Some(token)) => request.bearer_auth(token),
        _ => request,
    };
    read_json(request.send().await.map_err(network_error)?).await
}

/// 登录或 refresh 后把 id_token 交给预设服务，同步显示名与已验证邮箱
/// （访问令牌不含这些声明）。尽力而为：失败不影响登录，下次 refresh 再同步。
pub(super) fn spawn_profile_sync(id_token: String, access_token: String) {
    tauri::async_runtime::spawn(async move {
        let Ok(client) = http_client() else { return };
        let _ = client
            .put(format!("{}/me/profile", api_base()))
            .bearer_auth(&access_token)
            .json(&serde_json::json!({ "idToken": id_token }))
            .send()
            .await;
    });
}

/// 带登录态的请求。服务端返回 401 时强制 refresh 并重试一次；refresh 也
/// 失败说明登录确实已失效，返回 `online_auth.session_expired` 让前端重新登录；
/// refresh 成功而重试仍 401 时见 [`rejected_after_refresh`]。
pub(super) async fn send_authorized<F>(build: F) -> IpcResult<Value>
where
    F: Fn(&reqwest::Client, &str) -> reqwest::RequestBuilder,
{
    let client = http_client()?;
    let token = bearer_token().await?;
    let response = build(&client, &token).send().await.map_err(network_error)?;
    if response.status() != reqwest::StatusCode::UNAUTHORIZED {
        return read_json(response).await;
    }
    let renewed = renew_rejected_access_token(&token)
        .await?
        .ok_or_else(session_expired)?;
    let response = build(&client, &renewed)
        .send()
        .await
        .map_err(network_error)?;
    if response.status() == reqwest::StatusCode::UNAUTHORIZED {
        let body = response.json::<Value>().await.unwrap_or(Value::Null);
        return Err(rejected_after_refresh(&body));
    }
    read_json(response).await
}

/// refresh 已成功（账号服务认可当前登录）但预设服务仍返回 401：问题在预设
/// 服务端（例如校验配置与账号服务不一致），而不是登录失效。不能返回
/// `session_expired`，否则前端会清掉账号并反复拉起登录，重新登录也无法恢复。
pub(super) fn rejected_after_refresh(body: &Value) -> IpcError {
    let mut error = IpcError::new(
        "online_presets.auth_rejected",
        "预设服务暂时无法验证登录状态，请稍后再试（账号登录状态正常，无需重新登录）",
    )
    .with_detail("httpStatus", 401);
    if let Some(message) = super::auth::server_message(body) {
        error = error.with_detail("serverMessage", message);
    }
    error
}

#[derive(serde::Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct OnlinePresetListQuery {
    pub q: Option<String>,
    pub scope: Option<String>,
    pub sort: Option<String>,
    pub cursor: Option<String>,
    pub limit: Option<u32>,
    pub author: Option<String>,
}

pub(super) fn list_params(query: OnlinePresetListQuery) -> Vec<(&'static str, String)> {
    let mut params: Vec<(&'static str, String)> = Vec::new();
    if let Some(q) = query.q.filter(|value| !value.trim().is_empty()) {
        params.push(("q", q));
    }
    if let Some(scope) = query.scope {
        params.push(("scope", scope));
    }
    if let Some(sort) = query.sort {
        params.push(("sort", sort));
    }
    if let Some(cursor) = query.cursor {
        params.push(("cursor", cursor));
    }
    if let Some(limit) = query.limit {
        params.push(("limit", limit.to_string()));
    }
    if let Some(author) = query
        .author
        .and_then(|value| super::preset_media::author_id(value).ok())
    {
        params.push(("author", author));
    }
    params
}

#[tauri::command]
pub async fn online_presets_list(query: OnlinePresetListQuery) -> IpcResult<Value> {
    let client = http_client()?;
    let params = list_params(query);
    send_public(client.get(format!("{}/presets", api_base())).query(&params)).await
}

/// 当前账号发布的预设（含已下架），用于作者管理。
#[tauri::command]
pub async fn online_my_presets(query: Option<OnlinePresetListQuery>) -> IpcResult<Value> {
    let params = list_params(query.unwrap_or_default());
    send_authorized(|client, token| {
        client
            .get(format!("{}/me/presets", api_base()))
            .query(&params)
            .bearer_auth(token)
    })
    .await
}

/// 匿名读取公开详情（含 payload），用于分享链接预览；不增加使用计数。
#[tauri::command]
pub async fn online_preset_detail(id: String) -> IpcResult<Value> {
    let id = preset_id(id)?;
    let client = http_client()?;
    send_public(client.get(format!("{}/presets/{id}", api_base()))).await
}

/// 匿名「使用」：使用计数 +1 并返回完整快照 payload。
#[tauri::command]
pub async fn online_preset_use(id: String) -> IpcResult<Value> {
    let id = preset_id(id)?;
    let client = http_client()?;
    let response = client
        .post(format!("{}/presets/{id}/use", api_base()))
        .send()
        .await
        .map_err(network_error)?;
    read_json(response).await
}

#[tauri::command]
pub async fn online_preset_publish(
    title: String,
    description: Option<String>,
    payload: Value,
) -> IpcResult<Value> {
    let (title, description) = validate_publish_input(title, description, &payload)?;
    let body = serde_json::json!({
        "title": title,
        "description": description,
        "appVersion": env!("CARGO_PKG_VERSION"),
        "payload": payload,
    });
    send_authorized(|client, token| {
        client
            .post(format!("{}/presets", api_base()))
            .bearer_auth(token)
            .json(&body)
    })
    .await
}

#[tauri::command]
pub async fn online_preset_comments(id: String, cursor: Option<String>) -> IpcResult<Value> {
    let id = preset_id(id)?;
    let client = http_client()?;
    let mut params = vec![("limit", "20".to_string())];
    if let Some(cursor) = cursor {
        params.push(("cursor", preset_id(cursor)?));
    }
    send_public(
        client
            .get(format!("{}/presets/{id}/comments", api_base()))
            .query(&params),
    )
    .await
}

/// 继续加载某条根评论下的回复（每页 20 条，返回 items/hasMore/nextCursor）。
#[tauri::command]
pub async fn online_preset_comment_replies(
    id: String,
    parent_id: String,
    cursor: Option<String>,
) -> IpcResult<Value> {
    let id = preset_id(id)?;
    let parent_id = preset_id(parent_id)?;
    let client = http_client()?;
    let mut params = vec![("limit", "20".to_string())];
    if let Some(cursor) = cursor {
        params.push(("cursor", preset_id(cursor)?));
    }
    send_public(
        client
            .get(format!(
                "{}/presets/{id}/comments/{parent_id}/replies",
                api_base()
            ))
            .query(&params),
    )
    .await
}

/// 点赞目标：`preset` 或 `comment`。
pub(super) fn like_path(target: &str, id: String) -> IpcResult<String> {
    let id = preset_id(id)?;
    match target {
        "preset" => Ok(format!("presets/{id}/like")),
        "comment" => Ok(format!("comments/{id}/like")),
        _ => Err(IpcError::new(
            "online_presets.invalid_target",
            "点赞对象无效",
        )),
    }
}

#[tauri::command]
pub async fn online_preset_like(target: String, id: String, liked: bool) -> IpcResult<Value> {
    let path = like_path(&target, id)?;
    send_authorized(|client, token| {
        let url = format!("{}/{path}", api_base());
        let request = if liked {
            client.put(url)
        } else {
            client.delete(url)
        };
        request.bearer_auth(token)
    })
    .await
}

/// 作者修改标题与说明（不改变配置内容与版本号）。
#[tauri::command]
pub async fn online_preset_update_info(
    id: String,
    title: String,
    description: Option<String>,
) -> IpcResult<Value> {
    let id = preset_id(id)?;
    let (title, description) = validate_info(title, description)?;
    let body = serde_json::json!({ "title": title, "description": description });
    send_authorized(|client, token| {
        client
            .patch(format!("{}/presets/{id}", api_base()))
            .bearer_auth(token)
            .json(&body)
    })
    .await
}

/// 作者下架（或管理员移除）。下架后作者仍可在「我的预设」中重新上架。
#[tauri::command]
pub async fn online_preset_remove(id: String) -> IpcResult<Value> {
    let id = preset_id(id)?;
    send_authorized(|client, token| {
        client
            .delete(format!("{}/presets/{id}", api_base()))
            .bearer_auth(token)
    })
    .await
}

/// 重新上架作者自己下架的预设；被管理员下架的预设服务端会拒绝。
#[tauri::command]
pub async fn online_preset_restore(id: String) -> IpcResult<Value> {
    let id = preset_id(id)?;
    send_authorized(|client, token| {
        client
            .post(format!("{}/presets/{id}/restore", api_base()))
            .bearer_auth(token)
    })
    .await
}

/// 用当前本地配置发布新版本：保留预设链接、点赞、使用数与评论。
#[tauri::command]
pub async fn online_preset_revise(
    id: String,
    payload: Value,
    note: Option<String>,
) -> IpcResult<Value> {
    let id = preset_id(id)?;
    let note = validate_version_note(note, &payload)?;
    let body = serde_json::json!({
        "appVersion": env!("CARGO_PKG_VERSION"),
        "payload": payload,
        "note": note,
    });
    send_authorized(|client, token| {
        client
            .post(format!("{}/presets/{id}/versions", api_base()))
            .bearer_auth(token)
            .json(&body)
    })
    .await
}

#[tauri::command]
pub async fn online_preset_versions(id: String) -> IpcResult<Value> {
    let id = preset_id(id)?;
    let client = http_client()?;
    send_public(client.get(format!("{}/presets/{id}/versions", api_base()))).await
}

/// 读取当前账号在预设服务中的资料（显示名、是否有邮箱、回复邮件开关）。
#[tauri::command]
pub async fn online_preset_profile() -> IpcResult<Value> {
    send_authorized(|client, token| client.get(format!("{}/me", api_base())).bearer_auth(token))
        .await
}

#[tauri::command]
pub async fn online_preset_set_reply_mail(enabled: bool) -> IpcResult<Value> {
    let body = serde_json::json!({ "replies": enabled });
    send_authorized(|client, token| {
        client
            .put(format!("{}/me/notifications", api_base()))
            .bearer_auth(token)
            .json(&body)
    })
    .await
}

#[tauri::command]
pub async fn online_preset_comment_create(
    id: String,
    body: String,
    parent_id: Option<String>,
) -> IpcResult<Value> {
    let id = preset_id(id)?;
    let body = validate_comment_body(body)?;
    let request = serde_json::json!({ "body": body, "parentId": parent_id });
    send_authorized(|client, token| {
        client
            .post(format!("{}/presets/{id}/comments", api_base()))
            .bearer_auth(token)
            .json(&request)
    })
    .await
}

#[tauri::command]
pub async fn online_preset_report(
    id: String,
    reason: String,
    detail: Option<String>,
) -> IpcResult<Value> {
    let id = preset_id(id)?;
    if reason.trim().is_empty() || reason.len() > 64 {
        return Err(IpcError::new(
            "online_presets.invalid_report",
            "举报原因无效",
        ));
    }
    let request = serde_json::json!({ "reason": reason, "detail": detail });
    send_authorized(|client, token| {
        client
            .post(format!("{}/presets/{id}/report", api_base()))
            .bearer_auth(token)
            .json(&request)
    })
    .await
}

#[cfg(test)]
mod publish_tests {
    include!(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../tests/rust/src-tauri/online_presets_publish.test.rs"
    ));
}

#[cfg(test)]
mod manage_tests {
    include!(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../tests/rust/src-tauri/online_presets_manage.test.rs"
    ));
}

#[cfg(test)]
mod auth_rejection_tests {
    include!(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../tests/rust/src-tauri/online_presets_auth_rejection.test.rs"
    ));
}
