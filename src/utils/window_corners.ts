import type {Window} from '@tauri-apps/api/window';
import {applyWindowRoundedCorners} from '@/ipc/commands.ts';

/** Set on <html> when the page draws the window corners itself (Windows 10). */
export const WINDOW_CORNERS_ATTR = 'data-mx-window-corners';
/** Set on <html> while the window is maximized or fullscreen (square corners). */
export const WINDOW_MAXIMIZED_ATTR = 'data-mx-window-maximized';

/**
 * Frameless windows are transparent; on Windows 10, where DWM cannot round
 * them, the page clips itself to rounded corners (see global.css).
 */
export async function initWindowCorners(window: Window | null): Promise<void> {
  if (!window) return;
  const root = document.documentElement;
  try {
    if (await applyWindowRoundedCorners() !== 'css') return;
    root.setAttribute(WINDOW_CORNERS_ATTR, 'css');
    const syncMaximized = async () => {
      const square = await window.isMaximized() || await window.isFullscreen();
      root.toggleAttribute(WINDOW_MAXIMIZED_ATTR, square);
    };
    await syncMaximized();
    await window.onResized(() => {
      void syncMaximized().catch(() => undefined);
    });
  } catch (error) {
    console.warn('initialize window corners failed', error);
  }
}
