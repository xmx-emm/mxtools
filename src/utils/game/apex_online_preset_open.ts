import {onlinePresetDetail} from '@/ipc/commands.ts';
import {useApexStore} from '@/stores/game/apex.ts';
import {parseApexConfigSnapshot} from '@/utils/game/apex_config_snapshot.ts';
import {openApexConfigSnapshotWindow} from '@/utils/windows.ts';

/**
 * Open a shared online preset in the existing import preview. Reading the public
 * detail does not count as a use; nothing is applied until the user confirms there.
 */
export async function openOnlinePresetPreview(presetId: string): Promise<void> {
  const detail = await onlinePresetDetail(presetId);
  const snapshot = parseApexConfigSnapshot(JSON.stringify(detail.payload));
  await openApexConfigSnapshotWindow('import', undefined, useApexStore().launcher_selection_key, JSON.stringify(snapshot));
}
