import {openUrl} from '@tauri-apps/plugin-opener';

/** Public website continuation only; never attach account tokens or other state. */
export async function openOnlinePresetComments(presetId: string): Promise<boolean> {
  if (!/^c[a-z0-9]{24}$/.test(presetId)) return false;
  await openUrl('https://mxtools.0w0.online/presets/' + encodeURIComponent(presetId) + '#comments');
  return true;
}
