//! `mxtools://preset/{id}` 深链：好友分享的在线预设在客户端内打开。
//!
//! 链接只携带公开预设 id；客户端随后匿名读取公开详情并进入导入预览，
//! 应用前仍需用户确认。冷启动时主窗口前端尚未监听，因此先暂存 id，
//! 再发事件通知；前端在挂载和收到事件时都调用 take 取走待处理 id。

use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, Runtime};

pub const PRESET_LINK_EVENT: &str = "online-preset-link";

#[derive(Default)]
pub struct PendingPresetLink(Mutex<Option<String>>);

fn is_preset_id(id: &str) -> bool {
    id.len() == 25
        && id.starts_with('c')
        && id
            .bytes()
            .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit())
}

/// 只接受 `mxtools://preset/{id}`（容忍 `presets` 与末尾斜杠），其余一律忽略。
pub fn preset_id_from_url(url: &str) -> Option<String> {
    let parsed = reqwest::Url::parse(url.trim()).ok()?;
    if parsed.scheme() != "mxtools" || !parsed.username().is_empty() || parsed.password().is_some()
    {
        return None;
    }
    if !matches!(parsed.host_str(), Some("preset" | "presets")) || parsed.port().is_some() {
        return None;
    }
    let id = parsed.path().trim_matches('/');
    is_preset_id(id).then(|| id.to_string())
}

pub fn handle_urls<R: Runtime, S: AsRef<str>>(app: &AppHandle<R>, urls: &[S]) {
    let Some(id) = urls.iter().find_map(|url| preset_id_from_url(url.as_ref())) else {
        return;
    };
    if let Some(pending) = app.try_state::<PendingPresetLink>() {
        if let Ok(mut slot) = pending.0.lock() {
            slot.replace(id);
        }
    }
    if let Err(error) = crate::background_runtime::ensure_main_window(app) {
        crate::log_error!("Failed to show the main window for a preset link: {error}");
    }
    let _ = app.emit(PRESET_LINK_EVENT, ());
}

#[tauri::command]
pub fn online_preset_take_pending_link(
    state: tauri::State<'_, PendingPresetLink>,
) -> Option<String> {
    state.0.lock().ok().and_then(|mut slot| slot.take())
}

#[cfg(test)]
mod tests {
    include!(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../tests/rust/src-tauri/preset_link.rs"
    ));
}
