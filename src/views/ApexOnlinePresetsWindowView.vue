<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue';
import {useI18n} from 'vue-i18n';
import {getCurrentWindow} from '@tauri-apps/api/window';
import {useRoute} from 'vue-router';
import type {UnlistenFn} from '@tauri-apps/api/event';
import AppTopBar from '@/components/AppTopBar.vue';
import ApexOnlinePresetsPanel from '@/components/game/apex/preset/ApexOnlinePresetsPanel.vue';
import OnlineLoginDialog from '@/components/settings/OnlineLoginDialog.vue';
import {applyWindowRoundedCorners} from '@/ipc/commands.ts';
import {useApexStore} from '@/stores/game/apex.ts';
import {startTauriStoreOnce} from '@/utils/tauri_store.ts';
import {listenApexOnlinePresetsAccount} from '@/utils/game/apex_config_events.ts';

type TauriRuntimeWindow = Window & {__TAURI_INTERNALS__?: unknown};
const isTauriRuntime = typeof window !== 'undefined'
  && Boolean((window as TauriRuntimeWindow).__TAURI_INTERNALS__);

const {t} = useI18n();
const route = useRoute();
const apexStore = useApexStore();
const ready = ref(false);
const error = ref<string | null>(null);
let unlistenAccount: UnlistenFn | null = null;
let initializeGeneration = 0;
let requestedAccountKey = typeof route.query.account === 'string'
  ? route.query.account
  : null;

/**
 * 在线预设本身不依赖游戏账号；账号只决定「使用」打开的导入预览写到哪个启动器，
 * 以及发布/更新版本时读取哪份本机配置。切换账号不重建列表。
 */
async function initialize(accountKey = requestedAccountKey) {
  const generation = ++initializeGeneration;
  requestedAccountKey = accountKey;
  error.value = null;
  try {
    await startTauriStoreOnce('apex', () => apexStore.$tauri.start());
    if (generation !== initializeGeneration) return;
    if (accountKey) apexStore.launcher_selection_key = accountKey;
    await apexStore.refresh_apex_accounts({silent: true});
    if (generation !== initializeGeneration) return;
    ready.value = true;
  } catch (reason) {
    if (generation !== initializeGeneration) return;
    error.value = String(reason);
  }
}

onMounted(async () => {
  if (!isTauriRuntime) {
    ready.value = true;
    return;
  }
  const currentWindow = getCurrentWindow();
  void currentWindow.setDecorations(false)
    .then(() => applyWindowRoundedCorners())
    .catch(() => undefined);
  unlistenAccount = await listenApexOnlinePresetsAccount(({accountKey}) => {
    if (accountKey === requestedAccountKey) return;
    void initialize(accountKey);
  });
  await initialize();
});

onBeforeUnmount(() => {
  unlistenAccount?.();
  unlistenAccount = null;
});
</script>

<template>
  <v-main class="online-presets-window-root">
    <AppTopBar :title="t('apex.onlinePresets.dialogTitle')" :minimizable="false"/>
    <div class="online-presets-window-body">
      <ApexOnlinePresetsPanel v-if="ready"/>
      <div v-else-if="error" class="online-presets-window-state">
        <v-alert type="error" variant="tonal" density="compact" class="online-presets-window-error" :text="error">
          <template #append>
            <v-btn
              class="online-presets-window-retry"
              variant="text"
              prepend-icon="mdi-refresh"
              @click="initialize()"
            >
              {{ t('common.retry') }}
            </v-btn>
          </template>
        </v-alert>
      </div>
      <div v-else class="online-presets-window-state online-presets-window-loading">
        <v-progress-circular indeterminate color="primary" :size="24" :width="2"/>
      </div>
    </div>
    <OnlineLoginDialog/>
  </v-main>
</template>

<style scoped>
.online-presets-window-root {
  display: flex;
  flex-flow: column;
  height: 100vh;
  overflow: hidden;
  color: rgba(var(--v-theme-on-surface), 0.9);
  background: rgb(var(--v-theme-background));
  letter-spacing: 0;
}

.online-presets-window-body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.online-presets-window-body > * {
  flex: 1 1 auto;
  min-height: 0;
}

.online-presets-window-state {
  display: flex;
  min-height: 0;
  overflow: hidden;
}

.online-presets-window-error {
  width: 100%;
  margin: 0 !important;
  border-radius: 0 !important;
  font-size: 11px;
  line-height: 1.5;
}

.online-presets-window-retry.v-btn {
  height: var(--app-control-height-compact) !important;
  min-height: var(--app-control-height-compact) !important;
  padding-inline: 8px !important;
  border-radius: var(--app-radius-sm) !important;
  letter-spacing: 0;
  text-transform: none;
}

.online-presets-window-loading {
  display: grid;
  place-items: center;
}
</style>
