//! Rounded window corners for frameless windows.
//!
//! The main window, the account login window and frameless auxiliary windows
//! draw their own title bars (`decorations: false`). Windows 11 provides the
//! system rounded corners and shadow through DWM. Windows 10 rejects that
//! attribute and paints the undecorated-window shadow as a grey frame, so the
//! shadow is turned off there (tauri-apps/tauri#11321):
//! - App windows are created `transparent` and round themselves in CSS
//!   (`src/utils/window_corners.ts`), which gives anti-aliased edges.
//! - The login window shows an external page, so it is clipped to a rounded
//!   region that follows resize instead.
//!
//! Maximized and fullscreen windows stay square on both systems.

use tauri::{Runtime, WebviewWindow};

/// How the calling window gets its rounded corners.
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "lowercase")]
pub enum WindowCornerMode {
    /// Decorated window or non-Windows platform: nothing to draw.
    None,
    /// Windows 11 DWM rounds the window.
    Native,
    /// The page must round itself (Windows 10).
    Css,
}

/// Matches the Windows 11 system corner radius (logical pixels).
#[cfg(windows)]
const FALLBACK_RADIUS: f64 = 8.0;

#[cfg(windows)]
fn dwm_round_corners(hwnd: windows::Win32::Foundation::HWND) -> bool {
    use windows::Win32::Graphics::Dwm::{
        DwmSetWindowAttribute, DWMWA_WINDOW_CORNER_PREFERENCE, DWMWCP_ROUND,
        DWM_WINDOW_CORNER_PREFERENCE,
    };
    let preference: DWM_WINDOW_CORNER_PREFERENCE = DWMWCP_ROUND;
    // SAFETY: hwnd belongs to a live window; the pointer and size describe a
    // stack value that outlives the call.
    unsafe {
        DwmSetWindowAttribute(
            hwnd,
            DWMWA_WINDOW_CORNER_PREFERENCE,
            std::ptr::from_ref(&preference).cast(),
            std::mem::size_of::<DWM_WINDOW_CORNER_PREFERENCE>() as u32,
        )
    }
    .is_ok()
}

/// Round a frameless window natively when DWM can, otherwise drop the
/// Windows 10 shadow frame and leave the corners to the caller.
#[cfg(windows)]
fn prepare_corners<R: Runtime>(window: &WebviewWindow<R>) -> WindowCornerMode {
    if window.is_decorated().unwrap_or(true) {
        return WindowCornerMode::None;
    }
    let Ok(hwnd) = window.hwnd() else {
        return WindowCornerMode::None;
    };
    if dwm_round_corners(hwnd) {
        return WindowCornerMode::Native;
    }
    let _ = window.set_shadow(false);
    WindowCornerMode::Css
}

#[cfg(not(windows))]
fn prepare_corners<R: Runtime>(_window: &WebviewWindow<R>) -> WindowCornerMode {
    WindowCornerMode::None
}

/// Rounds a frameless app window whose page draws the Windows 10 corners.
pub fn apply_rounded_corners<R: Runtime>(window: &WebviewWindow<R>) {
    prepare_corners(window);
}

/// Windows 10 fallback for windows whose page cannot round itself: clip the
/// window to a rounded region sized to its current outer size, or remove the
/// clip while it is maximized.
#[cfg(windows)]
fn apply_region<R: Runtime>(window: &WebviewWindow<R>) {
    use windows::Win32::Graphics::Gdi::{CreateRoundRectRgn, SetWindowRgn, HRGN};
    let Ok(hwnd) = window.hwnd() else {
        return;
    };
    let maximized =
        window.is_maximized().unwrap_or(false) || window.is_fullscreen().unwrap_or(false);
    let size = window.outer_size().ok();
    // SAFETY: hwnd is live. On success SetWindowRgn takes ownership of the
    // region, so it is not deleted here.
    unsafe {
        match size {
            Some(size) if !maximized && size.width > 0 && size.height > 0 => {
                let scale = window.scale_factor().unwrap_or(1.0);
                let diameter = (FALLBACK_RADIUS * 2.0 * scale).round() as i32;
                let region = CreateRoundRectRgn(
                    0,
                    0,
                    size.width as i32 + 1,
                    size.height as i32 + 1,
                    diameter,
                    diameter,
                );
                if !region.is_invalid() {
                    SetWindowRgn(hwnd, Some(region), true);
                }
            }
            _ => {
                SetWindowRgn(hwnd, None::<HRGN>, true);
            }
        }
    }
}

/// Rounds a frameless window that shows external content (the login page).
#[cfg(windows)]
pub fn apply_clipped_rounded_corners<R: Runtime>(window: &WebviewWindow<R>) {
    if prepare_corners(window) != WindowCornerMode::Css {
        return;
    }
    apply_region(window);
    let follower = window.clone();
    window.on_window_event(move |event| {
        if matches!(
            event,
            tauri::WindowEvent::Resized(_) | tauri::WindowEvent::ScaleFactorChanged { .. }
        ) {
            apply_region(&follower);
        }
    });
}

#[cfg(not(windows))]
pub fn apply_clipped_rounded_corners<R: Runtime>(_window: &WebviewWindow<R>) {}

/// Every app window asks once it is mounted; `css` means the page rounds
/// itself in its transparent window.
#[tauri::command]
pub fn window_apply_rounded_corners(window: WebviewWindow) -> WindowCornerMode {
    prepare_corners(&window)
}
