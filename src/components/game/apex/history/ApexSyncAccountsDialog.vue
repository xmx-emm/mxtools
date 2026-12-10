<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import {useI18n} from 'vue-i18n';
import {useToast} from 'vue-toastification';
import {useApexStore} from '@/stores/game/apex.ts';
import type {ApexLauncherAccount} from '@/types/apex.ts';
import {mergeApexLaunchSyncItems, splitApexLaunchSyncItems} from '@/utils/game/apex_launch_sync.ts';
import CloseRunningProcessesDialog from '@/components/game/common/CloseRunningProcessesDialog.vue';
import {
  detectRunningProcesses,
  useCloseLauncherThenApply,
} from '@/composables/useCloseLauncherThenApply.ts';

const open = defineModel<boolean>({default: false});

const {t} = useI18n();
const toast = useToast();
const apexStore = useApexStore();

function accountKey(account: ApexLauncherAccount): string {
  return `${account.kind}:${account.user.id}`;
}

const otherAccounts = computed(() => apexStore.apex_accounts
  .filter(account => accountKey(account) !== apexStore.launcher_selection_key));
const selectedKeys = ref<string[]>([]);
const selectedAccounts = computed(() => otherAccounts.value
  .filter(account => selectedKeys.value.includes(accountKey(account))));
const allSelected = computed(() => otherAccounts.value.length > 0
  && selectedAccounts.value.length === otherAccounts.value.length);
const someSelected = computed(() => selectedAccounts.value.length > 0 && !allSelected.value);
const sourceLabel = computed(() => {
  const account = apexStore.active_apex_account;
  if (!account) return t('apexQuickPreset.noAccount');
  return `${account.user.name?.trim() || account.user.id} · ${account.kind === 'steam' ? 'Steam' : 'EA'}`;
});
// Launch options are the only per-account Apex configuration; video and game
// settings live in one machine-wide location, so they need no sync.
const sourceLaunchOptions = computed(() => apexStore.original_launch_options);
// 逐项勾选要同步的启动项；未勾选的项保留目标用户原有设置。
const sourceItems = computed(() => splitApexLaunchSyncItems(sourceLaunchOptions.value));
const selectedItemIndices = ref<number[]>([]);
const selectedItems = computed(() => sourceItems.value.filter((_, index) => selectedItemIndices.value.includes(index)));
const allItemsSelected = computed(() => sourceItems.value.length > 0
  && selectedItems.value.length === sourceItems.value.length);
const someItemsSelected = computed(() => selectedItems.value.length > 0 && !allItemsSelected.value);
const canSync = computed(() => selectedAccounts.value.length > 0
  && (allItemsSelected.value || selectedItems.value.length > 0 || !sourceItems.value.length));

function toggleAllItems(value: boolean | null) {
  selectedItemIndices.value = value ? sourceItems.value.map((_, index) => index) : [];
}

const sourceReady = computed(() => !!apexStore.active_apex_account
  && apexStore.launch_load_status === 'ready'
  && apexStore.launch_loaded_for_key === apexStore.launcher_selection_key);

watch(open, value => {
  if (!value) return;
  selectedKeys.value = otherAccounts.value.map(accountKey);
  toggleAllItems(true);
});

function toggleAll(value: boolean | null) {
  selectedKeys.value = value ? otherAccounts.value.map(accountKey) : [];
}

async function runSync() {
  const targets = selectedAccounts.value;
  if (!targets.length) return;
  // 全选时整串覆盖（与源完全一致）；部分勾选时只替换或追加选中的项。
  const items = selectedItems.value;
  const {synced, failed} = await apexStore.sync_launch_options_to_accounts(
    targets,
    allItemsSelected.value || !sourceItems.value.length
      ? sourceLaunchOptions.value
      : (current: string) => mergeApexLaunchSyncItems(current, items),
  );
  if (failed.length) {
    toast.error(t('apex.syncAccounts.partialFailed', {synced: synced.length, failed: failed.length}), {timeout: 8000});
    return;
  }
  toast.success(t('apex.syncAccounts.success', {count: synced.length}));
  open.value = false;
}

const {
  dialog,
  close_processes,
  is_thoroughly_kill,
  is_apply_running,
  apply_check,
  force_close_launcher,
  cancel,
} = useCloseLauncherThenApply({
  apply: runSync,
  beforeApply: () => sourceReady.value && canSync.value,
  resolveCloseProcesses: () => detectRunningProcesses(
    [...new Set(selectedAccounts.value.map(account => account.kind))],
  ),
});

const closeSteamUser = computed(() => selectedAccounts.value
  .find(account => account.kind === 'steam')?.user ?? null);
</script>

<template>
  <v-dialog v-model="open" max-width="460" :persistent="is_apply_running">
    <v-card class="sync-accounts-card" prepend-icon="mdi-account-sync-outline" :title="t('apex.syncAccounts.title')">
      <v-card-text class="sync-accounts-body">
        <p class="sync-accounts-description">
          {{ t('apex.syncAccounts.description', {source: sourceLabel}) }}
        </p>
        <div class="sync-accounts-source">
          <v-checkbox
            v-if="sourceItems.length"
            class="sync-accounts-items-all"
            density="compact"
            color="primary"
            hide-details
            :model-value="allItemsSelected"
            :indeterminate="someItemsSelected"
            :label="t('apex.syncAccounts.launchOptionsCount', {selected: selectedItems.length, total: sourceItems.length})"
            @update:model-value="toggleAllItems"
          />
          <span v-else class="sync-accounts-source-label">{{ t('apex.syncAccounts.launchOptions') }}</span>
          <div v-if="sourceItems.length" class="sync-accounts-items">
            <v-checkbox
              v-for="(item, index) in sourceItems"
              :key="index"
              v-model="selectedItemIndices"
              :value="index"
              density="compact"
              color="primary"
              hide-details
              :title="item.text"
            >
              <template #label>
                <code class="sync-accounts-item">{{ item.text }}</code>
              </template>
            </v-checkbox>
          </div>
          <code v-else class="sync-accounts-source-value">{{ t('apex.syncAccounts.emptyLaunchOptions') }}</code>
          <p v-if="someItemsSelected" class="sync-accounts-partial-hint">{{ t('apex.syncAccounts.partialHint') }}</p>
        </div>
        <v-alert
          v-if="apexStore.is_launch_options_modified"
          type="info"
          variant="tonal"
          density="compact"
          class="mt-3"
        >
          {{ t('apex.syncAccounts.unsavedHint') }}
        </v-alert>
        <template v-if="otherAccounts.length">
          <v-checkbox
            class="sync-accounts-all"
            density="compact"
            color="primary"
            hide-details
            :model-value="allSelected"
            :indeterminate="someSelected"
            :label="t('apex.syncAccounts.allUsers', {count: otherAccounts.length})"
            @update:model-value="toggleAll"
          />
          <v-divider/>
          <div class="sync-accounts-list">
            <v-checkbox
              v-for="account in otherAccounts"
              :key="accountKey(account)"
              v-model="selectedKeys"
              :value="accountKey(account)"
              density="compact"
              color="primary"
              hide-details
            >
              <template #label>
                <span class="sync-accounts-name">{{ account.user.name || account.user.id }}</span>
                <span class="sync-accounts-meta">{{ account.kind === 'steam' ? 'Steam' : 'EA' }} · {{ account.user.id }}</span>
              </template>
            </v-checkbox>
          </div>
        </template>
        <p v-else class="sync-accounts-empty">{{ t('apex.syncAccounts.noOtherAccounts') }}</p>
      </v-card-text>
      <v-card-actions>
        <v-spacer/>
        <v-btn variant="text" :disabled="is_apply_running" @click="open = false">
          {{ t('common.cancel') }}
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          :loading="is_apply_running"
          :disabled="!sourceReady || !canSync"
          @click="apply_check"
        >
          {{ t('apex.syncAccounts.action', {count: selectedAccounts.length}) }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
  <CloseRunningProcessesDialog
    v-model="dialog"
    :processes="close_processes"
    :loading="is_thoroughly_kill"
    :steam-user="closeSteamUser"
    @force-close="force_close_launcher"
    @cancel="cancel"
  />
</template>

<style scoped>
.sync-accounts-description {
  margin: 0 0 10px;
  font-size: 13px;
  color: rgba(var(--v-theme-on-surface), 0.72);
}

.sync-accounts-source {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 10px;
  border-radius: 4px;
  background: rgba(var(--v-theme-on-surface), 0.05);
}

.sync-accounts-source-label {
  font-size: 12px;
  color: rgba(var(--v-theme-on-surface), 0.6);
}

.sync-accounts-items-all :deep(.v-label) {
  font-size: 12px;
  font-weight: 600;
}

.sync-accounts-items {
  max-height: 180px;
  overflow-y: auto;
  padding-left: 8px;
}

.sync-accounts-items :deep(.v-selection-control) {
  min-height: 28px;
}

.sync-accounts-items :deep(.v-selection-control__wrapper) {
  height: 28px;
}

.sync-accounts-item {
  display: block;
  overflow: hidden;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sync-accounts-items :deep(.v-label) {
  min-width: 0;
}

.sync-accounts-partial-hint {
  margin: 4px 0 0;
  font-size: 12px;
  color: rgba(var(--v-theme-on-surface), 0.6);
}

.sync-accounts-source-value {
  font-size: 12px;
  word-break: break-all;
  white-space: pre-wrap;
}

.sync-accounts-all {
  margin-top: 8px;
}

.sync-accounts-list {
  max-height: 240px;
  overflow-y: auto;
}

.sync-accounts-name {
  font-size: 13px;
  font-weight: 600;
}

.sync-accounts-meta {
  margin-left: 8px;
  font-size: 12px;
  color: rgba(var(--v-theme-on-surface), 0.56);
}

.sync-accounts-empty {
  margin: 12px 0 0;
  font-size: 13px;
  color: rgba(var(--v-theme-on-surface), 0.6);
}
</style>
