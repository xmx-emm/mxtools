import {onBeforeUnmount, onMounted} from 'vue';
import {listen, type UnlistenFn} from '@tauri-apps/api/event';
import {useToast} from 'vue-toastification';
import {onlinePresetTakePendingLink} from '@/ipc/commands.ts';
import {openOnlinePresetPreview} from '@/utils/game/apex_online_preset_open.ts';
import {isTauriRuntime} from '@/composables/useOnlineAccount.ts';

/** Must match `PRESET_LINK_EVENT` in `src-tauri/src/preset_link.rs`. */
export const ONLINE_PRESET_LINK_EVENT = 'online-preset-link';

/** Main window only: open `mxtools://preset/{id}` links forwarded by the native side. */
export function useOnlinePresetLinks() {
  const toast = useToast();
  let unlisten: UnlistenFn | null = null;
  let disposed = false;

  async function drain() {
    try {
      const id = await onlinePresetTakePendingLink();
      if (id) await openOnlinePresetPreview(id);
    } catch (error) {
      toast.error(String(error instanceof Error ? error.message : error ?? ''));
    }
  }

  onMounted(async () => {
    if (!isTauriRuntime) return;
    const stop = await listen(ONLINE_PRESET_LINK_EVENT, () => void drain());
    if (disposed) {
      stop();
      return;
    }
    unlisten = stop;
    void drain();
  });

  onBeforeUnmount(() => {
    disposed = true;
    unlisten?.();
  });
}
