<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import {isTauri} from '@tauri-apps/api/core';
import {openUrl} from '@tauri-apps/plugin-opener';
import {useI18n} from 'vue-i18n';
import {useAppUpdateStore} from '@/stores/app_update.ts';
import {useApexStore} from '@/stores/game/apex.ts';
import {usePubgStore} from '@/stores/game/pubg.ts';
import {useDownloadsStore} from '@/stores/downloads.ts';
import AppReleaseCard from '@/components/common/AppReleaseCard.vue';
import AppUpdateProgress from '@/components/common/AppUpdateProgress.vue';

const {t} = useI18n();
const update = useAppUpdateStore();
const apex = useApexStore();
const pubg = usePubgStore();
const downloads = useDownloadsStore();
const open = ref(false);
const dismissedVersion = ref<string | null>(null);

const blocked = computed(() => apex.is_launch_options_modified || apex.is_video_config_modified
  || apex.is_game_settings_modified || pubg.is_launch_options_modified || downloads.unfinished > 0);

watch(() => [update.phase, update.info?.version] as const, ([phase, version]) => {
  if (phase === 'checking') dismissedVersion.value = null;
  if (phase === 'available' && version && version !== dismissedVersion.value) open.value = true;
}, {immediate: true});

/** Store releases pass certification first, so the Store may lag the website. */
const storeHint = computed(() => t(update.info?.storeReady === true ? 'updates.storeReady'
  : update.info?.storeReady === false ? 'updates.storeReview' : 'updates.storeMaybeReview'));

function later() {
  dismissedVersion.value = update.info?.version ?? null;
  open.value = false;
}

function releasePage() {
  void openUrl('https://github.com/xmx-emm/mxtools/releases/latest');
}

async function install() {
  if (blocked.value) return;
  // Stay open so the download, verify and install steps stay visible.
  await update.install();
}
</script>

<template>
  <v-dialog v-if="isTauri()" v-model="open" max-width="640" :persistent="update.busy">
    <v-card class="update-card" :title="t('updates.dialogTitle')">
      <v-card-text class="update-card-text">
        <AppReleaseCard
          class="update-notes"
          :version="update.info?.version ?? ''"
          :current-version="update.info?.currentVersion"
          :date="update.info?.date"
          :notes="update.info?.notes"
        >
          <template #footer>
            <AppUpdateProgress class="update-progress-slot"/>
            <p v-if="update.error" class="text-error update-hint">{{ update.error }}</p>
            <p v-if="update.viaStore" class="update-hint" :class="{'text-warning': update.info?.storeReady === false}">{{ storeHint }}</p>
            <p v-else-if="blocked" class="text-warning update-hint">{{ t('updates.pendingWork') }}</p>
          </template>
        </AppReleaseCard>
      </v-card-text>
      <v-card-actions>
        <v-spacer/>
        <v-btn variant="text" :disabled="update.busy" @click="later">{{ t('updates.later') }}</v-btn>
        <v-btn v-if="!update.viaStore" variant="text" @click="releasePage">{{ t('updates.releases') }}</v-btn>
        <v-btn v-if="update.viaStore" color="primary" variant="flat" prepend-icon="mdi-store-outline" @click="update.openStore()">
          {{ t('updates.openStore') }}
        </v-btn>
        <v-btn v-else color="primary" variant="flat" prepend-icon="mdi-download" :disabled="blocked || update.busy"
          :loading="update.busy" @click="install">
          {{ t('updates.install') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.update-card-text { max-height: min(72vh, 640px); overflow-y: auto; }
.update-progress-slot { margin-top: 4px; }
.update-hint { margin: 4px 0 0; color: rgba(var(--v-theme-on-surface), 0.6); font-size: 12px; line-height: 1.5; }
.update-hint.text-warning { color: rgb(var(--v-theme-warning)); }
.v-card-actions :deep(.v-btn) { height: var(--app-control-height-action); }
</style>
