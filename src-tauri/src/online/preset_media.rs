//! 在线预设的作者名片与封面图。
//!
//! 作者头像来自第三方域名，封面由预设服务直接返回原始图片；两者都由 Rust 侧
//! 下载、校验后以 data URL 交给前端，WebView 的 `img-src` 不需要放宽。
//! 前端只能传入作者 id 或预设 id，不能指定任意下载地址。

use base64::Engine;
use serde_json::Value;
use std::collections::HashMap;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use super::avatar::{download_avatar, normalize_avatar_url, to_data_url};
use super::presets::{error_from_response, network_error, preset_id, send_authorized, send_public};
use super::{http_client, preset_api_base as api_base};
use crate::ipc_error::{IpcError, IpcResult};

/// 封面上限与服务端一致（200KB），超出说明响应异常，直接放弃。
pub(super) const MAX_COVER_BYTES: usize = 200 * 1024;
const COVER_TYPES: [&str; 3] = ["image/webp", "image/jpeg", "image/png"];
/// 作者名片缓存时长：列表滚动、反复悬停时不重复请求。
const AUTHOR_TTL: Duration = Duration::from_secs(300);
const CACHE_LIMIT: usize = 128;

type AuthorCache = HashMap<String, (Instant, Value)>;
static AUTHOR_CACHE: Mutex<Option<AuthorCache>> = Mutex::new(None);
static COVER_CACHE: Mutex<Option<HashMap<String, String>>> = Mutex::new(None);

/// 作者 id 与服务端 `authorId()` 相同的字符集与长度。
pub(super) fn author_id(id: String) -> IpcResult<String> {
    let valid = !id.is_empty()
        && id.len() <= 128
        && id
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || b"_.:|@-".contains(&byte));
    if valid {
        Ok(id)
    } else {
        Err(IpcError::new(
            "online_presets.invalid_author",
            "作者标识无效",
        ))
    }
}

/// 作者 id 允许 `:`、`|`、`@`，放进路径前做百分号编码。
pub(super) fn url_escape(value: &str) -> String {
    value
        .bytes()
        .map(|byte| {
            if byte.is_ascii_alphanumeric() || matches!(byte, b'_' | b'.' | b'-') {
                (byte as char).to_string()
            } else {
                format!("%{byte:02X}")
            }
        })
        .collect()
}

/// 解析前端画布导出的 data URL，只接受白名单类型且不超过封面上限。
pub(super) fn parse_cover_data_url(value: &str) -> IpcResult<(&'static str, String)> {
    let invalid = || IpcError::new("online_presets.invalid_cover", "封面图片无效");
    let rest = value.strip_prefix("data:").ok_or_else(invalid)?;
    let (mime, data) = rest.split_once(";base64,").ok_or_else(invalid)?;
    let mime = COVER_TYPES
        .iter()
        .copied()
        .find(|allowed| *allowed == mime)
        .ok_or_else(invalid)?;
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(data)
        .map_err(|_| invalid())?;
    if bytes.is_empty() || bytes.len() > MAX_COVER_BYTES {
        return Err(invalid());
    }
    Ok((mime, data.to_string()))
}

fn insert_bounded<T>(cache: &mut HashMap<String, T>, key: String, value: T) {
    if cache.len() >= CACHE_LIMIT {
        cache.clear();
    }
    cache.insert(key, value);
}

/// 作者名片：发布数、总使用数、总点赞数与头像（data URL，无头像或下载失败为 null）。
#[tauri::command]
pub async fn online_preset_author(author: String) -> IpcResult<Value> {
    let author = author_id(author)?;
    {
        let mut guard = AUTHOR_CACHE.lock().expect("author cache lock poisoned");
        if let Some((at, card)) = guard.get_or_insert_with(HashMap::new).get(&author) {
            if at.elapsed() < AUTHOR_TTL {
                return Ok(card.clone());
            }
        }
    }
    let client = http_client()?;
    let path = format!("{}/authors/{}", api_base(), url_escape(&author));
    let mut card = send_public(client.get(path)).await?;
    let avatar = match normalize_avatar_url(card.get("avatarUrl").and_then(Value::as_str)) {
        Some(url) => download_avatar(&url).await,
        None => None,
    };
    if let Some(object) = card.as_object_mut() {
        object.remove("avatarUrl");
        object.insert("avatar".into(), avatar.map_or(Value::Null, Value::String));
    }
    let mut guard = AUTHOR_CACHE.lock().expect("author cache lock poisoned");
    insert_bounded(
        guard.get_or_insert_with(HashMap::new),
        author,
        (Instant::now(), card.clone()),
    );
    Ok(card)
}

/// 预设封面的 data URL；`version` 为列表返回的 coverVersion，用作缓存键。
/// 没有封面或响应不合规返回 `null`（前端显示生成的占位封面）。
#[tauri::command]
pub async fn online_preset_cover(id: String, version: String) -> IpcResult<Option<String>> {
    let id = preset_id(id)?;
    let key = format!("{id}@{version}");
    {
        let mut guard = COVER_CACHE.lock().expect("cover cache lock poisoned");
        if let Some(data_url) = guard.get_or_insert_with(HashMap::new).get(&key) {
            return Ok(Some(data_url.clone()));
        }
    }
    let client = http_client()?;
    let mut response = client
        .get(format!("{}/presets/{id}/cover", api_base()))
        .send()
        .await
        .map_err(network_error)?;
    if response.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(None);
    }
    if !response.status().is_success() {
        return Err(error_from_response(response).await);
    }
    let content_type = response
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|value| value.to_str().ok())
        .and_then(|value| {
            COVER_TYPES
                .iter()
                .copied()
                .find(|allowed| *allowed == value)
        });
    let Some(content_type) = content_type else {
        return Ok(None);
    };
    let mut bytes = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(network_error)? {
        if bytes.len() + chunk.len() > MAX_COVER_BYTES {
            return Ok(None);
        }
        bytes.extend_from_slice(&chunk);
    }
    if bytes.is_empty() {
        return Ok(None);
    }
    let data_url = to_data_url(content_type, &bytes);
    let mut guard = COVER_CACHE.lock().expect("cover cache lock poisoned");
    insert_bounded(
        guard.get_or_insert_with(HashMap::new),
        key,
        data_url.clone(),
    );
    Ok(Some(data_url))
}

/// 作者设置（data URL）或移除（`null`）封面。前端负责先缩放到 640×360。
#[tauri::command]
pub async fn online_preset_set_cover(id: String, image: Option<String>) -> IpcResult<Value> {
    let id = preset_id(id)?;
    let body = image
        .as_deref()
        .map(parse_cover_data_url)
        .transpose()?
        .map(|(mime, data)| serde_json::json!({ "type": mime, "data": data }));
    send_authorized(|client, token| {
        let url = format!("{}/presets/{id}/cover", api_base());
        match &body {
            Some(body) => client.put(url).bearer_auth(token).json(body),
            None => client.delete(url).bearer_auth(token),
        }
    })
    .await
}

#[cfg(test)]
mod tests {
    include!(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../tests/rust/src-tauri/online_preset_media.test.rs"
    ));
}
