import {onlinePresetDetail} from '@/ipc/commands.ts';
import {useApexStore} from '@/stores/game/apex.ts';
import type {ApexConfigSnapshot} from '@/types/apex_config_snapshot.ts';
import {
  ApexConfigSnapshotParseError,
  parseApexConfigSnapshot,
} from '@/utils/game/apex_config_snapshot.ts';
import {APEX_PUBLISH_DEVICE_VIDEO_KEYS} from '@/utils/game/apex_publish_payload.ts';
import {openApexConfigSnapshotWindow} from '@/utils/windows.ts';

/**
 * Parse a payload downloaded from the online service. The service accepts any
 * well-formed snapshot, so a preset uploaded outside MxTools may still carry
 * another user's monitor geometry; never offer it for import on this machine.
 */
export function parseOnlinePresetPayload(payload: unknown): ApexConfigSnapshot {
  const snapshot = parseApexConfigSnapshot(JSON.stringify(payload));
  if (snapshot.videoConfig) {
    const video = Object.fromEntries(Object.entries(snapshot.videoConfig)
      .filter(([key]) => !APEX_PUBLISH_DEVICE_VIDEO_KEYS.has(key)));
    if (Object.keys(video).length) snapshot.videoConfig = video;
    else delete snapshot.videoConfig;
  }
  if (!snapshot.launchOptions && !snapshot.videoConfig && !snapshot.gameSettings) {
    throw new ApexConfigSnapshotParseError('apex.configSnapshot.errors.emptySnapshot');
  }
  return snapshot;
}

/** Hand an online payload to the existing import preview; nothing is applied until confirmed there. */
export async function openOnlinePresetSnapshot(payload: unknown): Promise<void> {
  const snapshot = parseOnlinePresetPayload(payload);
  await openApexConfigSnapshotWindow('import', undefined, useApexStore().launcher_selection_key, JSON.stringify(snapshot));
}

/**
 * Open a shared online preset in the existing import preview. Reading the public
 * detail does not count as a use; nothing is applied until the user confirms there.
 */
export async function openOnlinePresetPreview(presetId: string): Promise<void> {
  const detail = await onlinePresetDetail(presetId);
  await openOnlinePresetSnapshot(detail.payload);
}
