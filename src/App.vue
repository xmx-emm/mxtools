<script setup lang="ts">
import {useUiStyleStore} from '@/stores/style.ts';
import {defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {useStateStore} from '@/stores/state.ts';
import {getCurrentWindow} from '@tauri-apps/api/window';
import {useSettingsStore} from '@/stores/settings.ts';
import {appConfirmationState} from '@/utils/app_confirmation.ts';

const AppConfirmationDialog = defineAsyncComponent(
  () => import('@/components/common/AppConfirmationDialog.vue'),
);
const AppContextMenu = defineAsyncComponent(
  () => import('@/components/common/AppContextMenu.vue'),
);
const AppUpdateDialog = defineAsyncComponent(
  () => import('@/components/common/AppUpdateDialog.vue'),
);
const confirmationLoaded = ref(false);
// Keep the dialog mounted while its hidden asynchronous action is still pending.
watch(() => appConfirmationState.open, (open) => {
  if (open) confirmationLoaded.value = true;
}, {immediate: true});

type TauriRuntimeWindow = Window & {__TAURI_INTERNALS__?: unknown};
const isTauriRuntime = typeof window !== 'undefined'
  && Boolean((window as TauriRuntimeWindow).__TAURI_INTERNALS__);

const ui = useUiStyleStore();
const settings = useSettingsStore();
let stopSystemThemeListener: (() => void) | undefined;

const SPLASH_MIN_MS = 600;

// Secondary windows are created hidden (see utils/windows.ts) so the empty
// WebView never flashes; show them once the app shell has painted.
function revealSecondaryWindow() {
  const current = getCurrentWindow();
  if (current.label === 'main') return;
  requestAnimationFrame(() => {
    void current.show()
      .then(() => current.setFocus())
      .catch(() => undefined);
  });
}

function dismissSplash() {
  const el = document.getElementById('splash');
  if (!el) return;
  el.classList.add('splash-hidden');
  if (settings.performanceMode) {
    el.remove();
    return;
  }
  el.addEventListener('transitionend', () => el.remove(), { once: true });
}

watch(() => settings.performanceMode, (enabled) => {
  document.documentElement.toggleAttribute('data-mx-performance-mode', enabled);
}, {immediate: true});

onMounted(() => {
  stopSystemThemeListener = ui.watchSystemTheme();
  if (isTauriRuntime) {
    void useStateStore().updateState().catch((error) => {
      console.warn('update state failed', error);
    });
  }
  if (isTauriRuntime) revealSecondaryWindow();
  nextTick(() => {
    const elapsed = Date.now() - (window.__splashStart ?? 0);
    const remaining = Math.max(0, SPLASH_MIN_MS - elapsed);
    if (remaining > 0) {
      setTimeout(dismissSplash, remaining);
    } else {
      dismissSplash();
    }
  });
});

onBeforeUnmount(() => {
  stopSystemThemeListener?.();
});
</script>

<template>
  <v-app :theme="ui.themeStyle" class="not_select">
    <router-view class="not_scrollbar"/>
    <AppConfirmationDialog v-if="confirmationLoaded"/>
    <AppUpdateDialog v-if="isTauriRuntime"/>
    <AppContextMenu/>
  </v-app>
</template>

<style scoped>
</style>
<style>

</style>
