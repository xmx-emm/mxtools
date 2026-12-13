<script setup lang="ts">
import {computed} from 'vue';
import {isTauri} from '@tauri-apps/api/core';
import {openUrl} from '@tauri-apps/plugin-opener';
import {useI18n} from 'vue-i18n';
import {useAppUpdateStore} from '@/stores/app_update.ts';
import {useSettingsStore} from '@/stores/settings.ts';
import {useApexStore} from '@/stores/game/apex.ts';
import {usePubgStore} from '@/stores/game/pubg.ts';
import {useDownloadsStore} from '@/stores/downloads.ts';
import AppReleaseCard from '@/components/common/AppReleaseCard.vue';
import AppUpdateProgress from '@/components/common/AppUpdateProgress.vue';

const {t} = useI18n();
const update = useAppUpdateStore();
const settings = useSettingsStore();
const apex = useApexStore();
const pubg = usePubgStore();
const downloads = useDownloadsStore();
const blocked = computed(() => apex.is_launch_options_modified || apex.is_video_config_modified
  || apex.is_game_settings_modified || pubg.is_launch_options_modified || downloads.unfinished > 0);
const status = computed(() => {
  const availability = update.info?.availability;
  // Store builds still check for releases; the Store installs them.
  return availability && availability !== 'ready' && availability !== 'store' ? availability : update.phase;
});
const storeHint = computed(() => t(update.info?.storeReady === true ? 'updates.storeReady'
  : update.info?.storeReady === false ? 'updates.storeReview' : 'updates.storeMaybeReview'));
function releasePage() { void openUrl('https://github.com/xmx-emm/mxtools/releases/latest'); }
async function install() {
  if (blocked.value) return;
  await update.install();
}
</script>

<template>
  <section class="app-section settings-section">
    <header class="settings-section-header">
      <div>
        <h2>{{ t('updates.title') }}</h2>
        <p role="status">{{ t('updates.' + status) }}</p>
      </div>
      <span v-if="update.info" class="update-version">{{ update.info.currentVersion }}</span>
    </header>
    <div class="settings-rows">
      <label class="setting-row">
        <span><strong>{{ t('updates.automatic') }}</strong></span>
        <v-switch v-model="settings.autoCheckUpdates" hide-details color="primary"/>
      </label>
    </div>
    <div class="update-details">
      <AppReleaseCard
        v-if="update.info?.version"
        class="update-release"
        :version="update.info.version"
        :current-version="update.info.currentVersion"
        :date="update.info.date"
        :notes="update.info.notes"
      />
      <p v-if="update.error" class="text-error">{{ update.error }}</p>
      <AppUpdateProgress/>
      <p v-if="update.viaStore && update.info?.version" :class="{'text-warning': update.info.storeReady === false}">{{ storeHint }}</p>
      <p v-else-if="blocked && update.info?.version" class="text-warning">{{ t('updates.pendingWork') }}</p>
    </div>
    <div class="update-actions">
      <v-btn v-if="!update.viaStore" variant="text" :disabled="!isTauri() || update.busy" @click="releasePage">{{ t('updates.releases') }}</v-btn>
      <v-btn variant="text" :disabled="!isTauri() || update.busy" :loading="update.phase === 'checking'" @click="update.check()">{{ t('updates.check') }}</v-btn>
      <v-btn v-if="update.phase === 'available' && update.viaStore" variant="flat" color="primary" prepend-icon="mdi-store-outline" @click="update.openStore()">{{ t('updates.openStore') }}</v-btn>
      <v-btn v-else-if="update.phase === 'available'" variant="flat" color="primary" prepend-icon="mdi-download" :disabled="blocked" @click="install">{{ t('updates.install') }}</v-btn>
    </div>
  </section>
</template>

<style scoped>
.update-version { margin-left: auto; color: rgba(var(--v-theme-on-surface), 0.6); font-size: 12px; font-variant-numeric: tabular-nums; }
.update-details { display: grid; gap: 8px; padding: 16px; border-top: 1px solid var(--app-border); font-size: 12px; line-height: 1.5; }
.update-details:empty { display: none; }
.update-details p { margin: 0; overflow-wrap: anywhere; }
.update-actions {
  display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px;
  padding: 10px 16px; border-top: 1px solid var(--app-border);
}
.update-actions :deep(.v-btn) { height:var(--app-control-height-compact); }
.v-card-actions :deep(.v-btn) { height: var(--app-control-height-action); }
</style>
