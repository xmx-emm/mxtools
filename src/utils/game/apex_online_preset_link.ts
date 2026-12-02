import {openUrl} from '@tauri-apps/plugin-opener';

const PRESET_ID = /^c[a-z0-9]{24}$/;
const WEB_ORIGIN = 'https://mxtools.0w0.online';

export function isOnlinePresetId(value: string): boolean {
  return PRESET_ID.test(value);
}

/**
 * Public share link. Chat apps only make https links clickable, so friends get the
 * website detail page, which offers "open in MxTools" via `mxtools://preset/{id}`.
 */
export function onlinePresetShareUrl(presetId: string): string | null {
  if (!isOnlinePresetId(presetId)) return null;
  return `${WEB_ORIGIN}/presets/${presetId}`;
}

/** Accepts a bare id, the website share link, or a `mxtools://preset/{id}` deep link. */
export function parseOnlinePresetReference(text: string): string | null {
  const value = text.trim();
  if (isOnlinePresetId(value)) return value;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.username || url.password || url.port) return null;
  let path: string;
  if (url.protocol === 'https:' && url.hostname === 'mxtools.0w0.online') {
    path = url.pathname.replace(/^\/presets\//, '');
    if (path === url.pathname) return null;
  } else if (url.protocol === 'mxtools:' && (url.hostname === 'preset' || url.hostname === 'presets')) {
    path = url.pathname.replace(/^\//, '');
  } else {
    return null;
  }
  const id = path.replace(/\/$/, '');
  return isOnlinePresetId(id) ? id : null;
}

/** Public website continuation only; never attach account tokens or other state. */
export async function openOnlinePresetComments(presetId: string): Promise<boolean> {
  const url = onlinePresetShareUrl(presetId);
  if (!url) return false;
  await openUrl(url + '#comments');
  return true;
}
