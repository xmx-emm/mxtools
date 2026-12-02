<script setup lang="ts">
import {computed, onMounted, ref} from 'vue';
import {isTauri} from '@tauri-apps/api/core';
import {useI18n} from 'vue-i18n';
import {useToast} from 'vue-toastification';
import {useDownloadsStore, isFinishedDownload} from '@/stores/downloads.ts';
import DownloadJobList from '@/components/downloads/DownloadJobList.vue';

const downloads = useDownloadsStore();
const {t, te} = useI18n();
const toast = useToast();
const filter = ref('all');
const busy = ref(false);
const jobs = computed(() => downloads.jobs.filter(job => filter.value === 'all'
  || (filter.value === 'active' ? !isFinishedDownload(job.status) : isFinishedDownload(job.status))));
const filters = computed(() => ['all', 'active', 'history'].map(value => ({value, title: t('downloads.' + value)})));
const terminalCount = computed(() => downloads.jobs.filter(job => isFinishedDownload(job.status)).length);

onMounted(() => { void downloads.initialize().catch(showError); });
function showError(error: unknown) { toast.error(error instanceof Error ? error.message : String(error)); }
function errorMessage(message: string) {
  const key = message.split(':')[0].trim();
  return te(key) ? t(key) : message;
}
async function clearHistory() {
  busy.value = true;
  try { await downloads.clearFinished(); }
  catch (error) { showError(error); }
  finally { busy.value = false; }
}
</script>

<template>
  <div class="app-page downloads-page">
    <header class="app-page__header">
      <div class="app-page__heading">
        <h1 class="app-page__title">{{ t('downloads.title') }}</h1>
        <p class="app-page__subtitle">{{ t('downloads.subtitle') }}</p>
      </div>
      <div class="downloads-actions">
        <v-btn variant="text" icon="mdi-refresh" :aria-label="t('downloads.refresh')" :title="t('downloads.refresh')" :loading="downloads.loading" :disabled="!isTauri()" @click="downloads.refresh()"/>
        <v-btn variant="tonal" :disabled="busy || !terminalCount" @click="clearHistory">
          {{ t('downloads.clearHistory') }}
        </v-btn>
      </div>
    </header>
    <div class="app-page__scroll">
      <main class="app-page__content downloads-content app-reveal">
        <v-alert v-if="!isTauri()" type="info" variant="tonal" density="compact" class="downloads-alert">{{ t('downloads.desktopOnly') }}</v-alert>
        <v-alert v-if="downloads.error" type="error" variant="tonal" density="compact" class="downloads-alert">{{ errorMessage(downloads.error) }}</v-alert>
        <div class="downloads-filter">
          <v-select v-model="filter" :items="filters" :label="t('downloads.filter')" hide-details density="compact" variant="outlined"/>
          <span>{{ t('downloads.count', {count: downloads.unfinished}) }}</span>
        </div>
        <p class="downloads-note">{{ t('downloads.sessionHint') }}</p>
        <section v-if="!jobs.length" class="app-section downloads-empty">
          <v-icon icon="mdi-download" size="28" class="downloads-empty__icon"/>
          <span>{{ t('downloads.empty') }}</span>
        </section>
        <DownloadJobList :jobs="jobs"/>
      </main>
    </div>
  </div>
</template>

<style scoped>
.downloads-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; justify-content: flex-end; }
.downloads-actions :deep(.v-btn) { height: var(--app-control-height-action); border-radius: var(--app-radius-sm); }
.downloads-actions :deep(.v-btn--icon) { width: var(--app-control-height-action); }
.downloads-alert { margin-bottom: 12px; border-radius: var(--app-radius-lg); font-size: 13px; }
.downloads-filter { display: flex; align-items: center; gap: 12px; }
.downloads-filter :deep(.v-input) { flex: 0 1 200px; }
.downloads-filter :deep(.v-field__input) { min-height: var(--app-control-height-field); }
.downloads-filter > span { color: rgba(var(--v-theme-on-surface), .6); font-size: 12px; }
.downloads-note { margin: 10px 0 14px; color: rgba(var(--v-theme-on-surface), .56); font-size: 12px; line-height: 1.5; }
.downloads-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 40px 20px;
  color: rgba(var(--v-theme-on-surface), .64);
  font-size: 13px;
  text-align: center;
}
.downloads-empty__icon { color: rgba(var(--v-theme-on-surface), .32); }
</style>
