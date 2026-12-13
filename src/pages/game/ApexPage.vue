<script setup lang="ts">
import {useI18n} from 'vue-i18n';
import ApexLauncherUser from '@/components/game/apex/ApexLauncherUser.vue';
import {useEaStore} from '@/stores/game/ea.ts';
import {useSteamStore} from '@/stores/game/steam.ts';
import {onMounted, onUnmounted, ref, watch, computed} from 'vue';
import {useToast} from 'vue-toastification';
import {openApexVideoConfigFolder, openConfigFileFolder, openFolderDetached, parentDirOfFile} from '@/utils/open-folder.ts';
import ApexApply from '@/components/game/apex/launch/ApexApply.vue';
import ApexStart from '@/components/game/apex/launch/ApexStart.vue';
import ApexReadonlyLaunchWarning from '@/components/game/apex/launch/ApexReadonlyLaunchWarning.vue';
import ApexApexCopyButton from '@/components/game/apex/launch/ApexCopyButton.vue';
import ApexSelectLaunchOptions from '@/components/game/apex/launch/ApexSelectLaunchOptions.vue';
import ApexSteamManualDownloadMilesLanguage
  from '@/components/game/apex/launch/language/steam/ApexManualDownloadMilesLanguage.vue';
import ApexEaManualDownloadMilesLanguage from '@/components/game/apex/launch/language/ea/ApexManualDownloadMilesLanguage.vue';
import ApexSemiAutomaticDownloadLanguage
  from '@/components/game/apex/launch/language/steam/ApexSemiAutomaticDownloadLanguage.vue';
import ApexAutoDownloadLanguage
  from '@/components/game/apex/launch/language/steam/ApexAutoDownloadLanguage.vue';
import ApexAutoDownloadMilesLanguageEa
  from '@/components/game/apex/launch/language/ea/ApexAutoDownloadMilesLanguageEa.vue';
import ApexVideoConfig from '@/components/game/apex/video_config/ApexVideoConfig.vue';
import ApexVideoConfigApply from '@/components/game/apex/video_config/ApexVideoConfigApply.vue';
import ApexVideoConfigRecoveryNotice from '@/components/game/apex/video_config/ApexVideoConfigRecoveryNotice.vue';
import ApexGameSettings from '@/components/game/apex/settings/ApexGameSettings.vue';
import ApexGameSettingsApply from '@/components/game/apex/settings/ApexGameSettingsApply.vue';
import ApexConfigHistoryDialog from '@/components/game/apex/history/ApexConfigHistoryDialog.vue';
import ApexResetDefaultsDialog from '@/components/game/apex/history/ApexResetDefaultsDialog.vue';
import ApexSyncAccountsDialog from '@/components/game/apex/history/ApexSyncAccountsDialog.vue';
import {openApexConfigSnapshotWindow, openRepairToolWindow} from '@/utils/windows.ts';
import GameRefreshIconButton from '@/components/game/common/GameRefreshIconButton.vue';
import GameVersionStatus from '@/components/game/common/GameVersionStatus.vue';
import GameTipDialog from '@/components/game/common/GameTipDialog.vue';
import {useApexStore} from '@/stores/game/apex.ts';
import {ApexPageTypeEnum} from '@/enum.ts';
import {registerHmrCleanup} from '@/utils/hmr.ts';
import {startTauriStoreOnce} from '@/utils/tauri_store.ts';
import {open} from '@tauri-apps/plugin-dialog';
import {apexIsRunning, explorerFolder, readUtf8File} from '@/ipc/commands.ts';
import {getCurrentWindow} from '@tauri-apps/api/window';
import {
  ApexConfigSnapshotParseError,
  parseApexConfigSnapshot,
} from '@/utils/game/apex_config_snapshot.ts';
import {
  listenApexConfigChanged,
  type ApexConfigChangedPayload,
  type ApexExternalConfigScope,
} from '@/utils/game/apex_config_events.ts';
import {useRouter} from 'vue-router';

type TauriRuntimeWindow = Window & {__TAURI_INTERNALS__?: unknown};
const isTauriRuntime = typeof window !== 'undefined'
  && Boolean((window as TauriRuntimeWindow).__TAURI_INTERNALS__);

const { t } = useI18n();
const toast = useToast();
const steam_store = useSteamStore();
const { check_is_steam_running } = steam_store;
const ea_store = useEaStore();
const apex_store = useApexStore();
const router = useRouter();

const is_initial_content_loading = computed(() => {
  if (apex_store.is_launch_page) {
    return apex_store.is_start_loading
      && apex_store.launch_loaded_for_key !== apex_store.launcher_selection_key;
  }
  if (apex_store.is_video_config_page) {
    return apex_store.is_video_config_loading && !apex_store.video_config_loaded;
  }
  return apex_store.is_game_settings_loading && !apex_store.game_settings_loaded;
});
const is_waiting_for_game_defaults = computed(() => (
  (apex_store.is_video_config_page && apex_store.reset_pending_scopes.includes('video'))
  || (apex_store.is_game_settings_page && apex_store.reset_pending_scopes.includes('gameSettings'))
));

const visited_launch_tab = ref(true);
const visited_video_tab = ref(false);
const visited_game_settings_tab = ref(false);
const launch_refresh_loading = ref(false);
const video_refresh_loading = ref(false);
const game_settings_refresh_loading = ref(false);
let page_bootstrapped = false;
let unlisten_window_focus: (() => void) | null = null;
let unlisten_config_changed: (() => void) | null = null;
let external_config_refresh: Promise<void> | null = null;
const pending_external_scopes = new Set<ApexExternalConfigScope>();
const shown_external_notifications = new Set<string>();
const pending_defaults_refreshing = ref(false);

function show_external_config_notification(payload: ApexConfigChangedPayload) {
  if (payload.notification !== 'quickPresetApplied'
    || shown_external_notifications.has(payload.revision)) return;
  shown_external_notifications.add(payload.revision);
  toast.success('apexQuickPreset.applySuccess');
}

async function refresh_external_config(scopes: ApexExternalConfigScope[]) {
  if (!isTauriRuntime) return;
  for (const scope of scopes) pending_external_scopes.add(scope);
  if (external_config_refresh) return external_config_refresh;
  external_config_refresh = (async () => {
    while (pending_external_scopes.size > 0) {
      const selected = new Set(pending_external_scopes);
      pending_external_scopes.clear();
      const requests: Promise<unknown>[] = [];
      if (selected.has('launch') && apex_store.active_apex_account) {
        requests.push(apex_store.reload_launch_page());
      }
      if (selected.has('video')) {
        requests.push(apex_store.load_apex_video_config({silent: true, force: true}));
      }
      if (selected.has('gameSettings')) {
        requests.push(apex_store.load_apex_game_settings({
          silent: true,
          force: true,
          discardLocal: true,
        }));
      }
      await Promise.all(requests);
      const failed: ApexExternalConfigScope[] = [];
      if (selected.has('launch') && apex_store.active_apex_account
        && (apex_store.launch_load_status !== 'ready'
          || apex_store.launch_loaded_for_key !== apex_store.launcher_selection_key)) {
        failed.push('launch');
      }
      if (selected.has('video')
        && (apex_store.video_config_load_status !== 'ready'
          || !apex_store.video_config_loaded)) {
        failed.push('video');
      }
      if (selected.has('gameSettings')
        && (apex_store.game_settings_load_status !== 'ready'
          || !apex_store.game_settings_loaded
          || !apex_store.game_settings_report)) {
        failed.push('gameSettings');
      }
      if (failed.length > 0) {
        throw new Error(`Apex external configuration refresh failed: ${failed.join(', ')}`);
      }
    }
  })().finally(() => {
    external_config_refresh = null;
    if (pending_external_scopes.size > 0) {
      void refresh_external_config([]);
    }
  });
  return external_config_refresh;
}

async function refresh_running_for_active_account() {
  if (!isTauriRuntime) return;
  const acc = apex_store.active_apex_account;
  if (!acc) return;
  if (acc.kind === 'steam') {
    await check_is_steam_running();
  } else {
    await ea_store.check_is_ea_desktop_running();
  }
}

async function refresh_pending_defaults() {
  if (!isTauriRuntime) return;
  if (!apex_store.reset_pending_scopes.length || pending_defaults_refreshing.value) return;
  pending_defaults_refreshing.value = true;
  try {
    if (await apexIsRunning().catch(() => true)) return;
    const requests: Promise<void>[] = [];
    if (apex_store.reset_pending_scopes.includes('video')) {
      requests.push(apex_store.load_apex_video_config({silent: true, force: true}));
    }
    if (apex_store.reset_pending_scopes.includes('gameSettings')) {
      requests.push(apex_store.load_apex_game_settings({silent: true, force: true}));
    }
    await Promise.all(requests);
  } finally {
    pending_defaults_refreshing.value = false;
  }
}

function on_app_focus() {
  if (apex_store.active_apex_account) {
    void refresh_running_for_active_account();
  }
  void refresh_pending_defaults();
}

function on_visibility_change() {
  if (document.visibilityState === 'visible' && apex_store.active_apex_account) {
    on_app_focus();
  }
}

onMounted(async () => {
  if (!isTauriRuntime) {
    page_bootstrapped = true;
    if (apex_store.is_video_config_page) visited_video_tab.value = true;
    if (apex_store.is_game_settings_page) visited_game_settings_tab.value = true;
    return;
  }
  await startTauriStoreOnce('apex', () => apex_store.$tauri.start());
  unlisten_config_changed = await listenApexConfigChanged(async (payload) => {
    try {
      await refresh_external_config(payload.scopes);
      show_external_config_notification(payload);
    } catch (error) {
      console.warn('refresh live Apex configuration failed', error);
    }
  });
  page_bootstrapped = true;
  if (apex_store.is_video_config_page) visited_video_tab.value = true;
  if (apex_store.is_game_settings_page) visited_game_settings_tab.value = true;

  if (apex_store.accounts_loaded) {
    if (apex_store.is_video_config_page) apex_store.start_video_config();
    else if (apex_store.is_game_settings_page) apex_store.start_game_settings();
    else apex_store.start_launch();
  }

  await apex_store.refresh_apex_accounts({silent: apex_store.accounts_loaded});
  if (apex_store.is_video_config_page) {
    visited_video_tab.value = true;
    apex_store.start_video_config();
  } else if (apex_store.is_game_settings_page) {
    visited_game_settings_tab.value = true;
    apex_store.start_game_settings();
  } else {
    apex_store.start_launch();
  }
  await refresh_running_for_active_account();
  document.addEventListener('visibilitychange', on_visibility_change);
  unlisten_window_focus = await getCurrentWindow().onFocusChanged(({payload}) => {
    if (payload) on_app_focus();
  });
  void refresh_pending_defaults();
  if (import.meta.env.DEV) {
    registerHmrCleanup(() => {
      document.removeEventListener('visibilitychange', on_visibility_change);
      unlisten_window_focus?.();
      unlisten_window_focus = null;
      unlisten_config_changed?.();
      unlisten_config_changed = null;
    });
  }
});

watch(
  () => apex_store.launcher_selection_key,
  async (key, prevKey) => {
    if (!isTauriRuntime || !page_bootstrapped || prevKey == null || key === prevKey) return;
    await refresh_running_for_active_account();
    if (apex_store.is_launch_page) {
      apex_store.start_launch();
    }
  },
);

watch(
  () => apex_store.page_type,
  (page, prev) => {
    if (!page_bootstrapped || prev === undefined) return;
    if (page === ApexPageTypeEnum.video_config) {
      visited_video_tab.value = true;
      if (isTauriRuntime) apex_store.start_video_config();
    } else if (page === ApexPageTypeEnum.game_settings) {
      visited_game_settings_tab.value = true;
      if (isTauriRuntime) apex_store.start_game_settings();
    } else {
      visited_launch_tab.value = true;
      if (isTauriRuntime) apex_store.start_launch();
    }
  },
);

onUnmounted(() => {
  document.removeEventListener('visibilitychange', on_visibility_change);
  unlisten_window_focus?.();
  unlisten_window_focus = null;
  unlisten_config_changed?.();
  unlisten_config_changed = null;
});

async function reload_apex_launch_options() {
  if (!isTauriRuntime) return;
  if (launch_refresh_loading.value) return;
  launch_refresh_loading.value = true;
  try {
    await apex_store.reload_launch_page();
  } finally {
    launch_refresh_loading.value = false;
  }
}

async function reload_apex_video_config() {
  if (!isTauriRuntime) return;
  if (video_refresh_loading.value) return;
  video_refresh_loading.value = true;
  try {
    await apex_store.load_apex_video_config({force: true});
  } finally {
    video_refresh_loading.value = false;
  }
}

async function reload_apex_game_settings() {
  if (!isTauriRuntime) return;
  if (game_settings_refresh_loading.value) return;
  game_settings_refresh_loading.value = true;
  try {
    await apex_store.load_apex_game_settings({force: true});
  } finally {
    game_settings_refresh_loading.value = false;
  }
}

async function open_launch_config_folder() {
  if (!isTauriRuntime) return;
  const acc = apex_store.active_apex_account;
  if (!acc) {
    toast.warning(t('apex.noLauncherAccount'));
    return;
  }
  try {
    await openConfigFileFolder(acc.user.config_path);
  } catch (e) {
    if (String(e).includes('NO_CONFIG_PATH')) {
      toast.warning(t('apex.noLauncherAccount'));
    } else {
      toast.error(String(e));
    }
  }
}

async function open_video_config_folder() {
  if (!isTauriRuntime) return;
  try {
    await openApexVideoConfigFolder();
  } catch (e) {
    toast.error(String(e));
  }
}

async function open_game_settings_folder() {
  if (!isTauriRuntime) return;
  const path = apex_store.game_settings_report?.settings.path;
  if (!path) return;
  try {
    await openFolderDetached(parentDirOfFile(path));
  } catch (e) {
    toast.error(String(e));
  }
}

function on_page_type_change(value: ApexPageTypeEnum | null) {
  if (value != null) {
    apex_store.set_page_type(value);
  }
}

function on_user_update() {
  if (!isTauriRuntime) return;
  if (apex_store.is_launch_page) apex_store.start_launch();
  else if (apex_store.is_video_config_page) apex_store.start_video_config();
  else apex_store.start_game_settings();
}

function open_quick_preset() {
  if (!isTauriRuntime) {
    void router.push({
      path: '/apex-quick-preset',
      query: apex_store.launcher_selection_key
        ? {account: apex_store.launcher_selection_key}
        : undefined,
    });
    return;
  }
  apex_store.open_quick_preset_window();
}

function open_online_presets() {
  if (!isTauriRuntime) {
    void router.push({
      path: '/apex-online-presets',
      query: apex_store.launcher_selection_key
        ? {account: apex_store.launcher_selection_key}
        : undefined,
    });
    return;
  }
  void import('@/utils/windows.ts')
    .then(({openApexOnlinePresetsWindow}) => openApexOnlinePresetsWindow(apex_store.launcher_selection_key))
    .catch((error) => console.warn('open apex online presets failed', error));
}

const sync_accounts_dialog = ref(false);

function open_launch_repair() {
  if (!isTauriRuntime) {
    void router.push({
      path: '/repair-apex-launch',
      query: apex_store.launcher_selection_key
        ? {account: apex_store.launcher_selection_key}
        : undefined,
    });
    return;
  }
  void openRepairToolWindow('apex-launch', apex_store.launcher_selection_key)
    .catch((error) => toast.error(String(error)));
}

async function open_config_export() {
  try {
    const snapshot = await apex_store.build_config_snapshot({launchOptions: true, videoConfig: true,
      gameSettings: true, aiming: true, controller: true, bindings: true});
    await openApexConfigSnapshotWindow('export', undefined, apex_store.launcher_selection_key, JSON.stringify(snapshot));
  } catch (error) {
    toast.error(error instanceof Error ? error.message : String(error));
  }
}


async function open_config_import() {
  if (!isTauriRuntime) return;
  try {
    let defaultPath: string | undefined;
    try {
      const folder = await explorerFolder();
      if (folder) defaultPath = folder;
    } catch {
      // ignore
    }
    const filepath = await open({
      title: t('apex.configSnapshot.importTitle'),
      multiple: false,
      defaultPath,
      filters: [{name: 'JSON', extensions: ['json']}],
    });
    if (!filepath || typeof filepath !== 'string') return;
    const text = await readUtf8File({path: filepath});
    parseApexConfigSnapshot(text);
    void openApexConfigSnapshotWindow('import', filepath, apex_store.launcher_selection_key).catch((error) => toast.error(String(error)));
  } catch (e) {
    console.warn('open apex config import failed', e);
    const key =
      e instanceof ApexConfigSnapshotParseError
        ? e.message
        : (e instanceof Error ? e.message : String(e ?? '')).trim();
    toast.error(key || 'toast.importApexConfigSnapshotError', {timeout: 8000});
  }
}
</script>
<template>
  <v-col cols="12" class="page-content game-page-layout d-flex flex-column h-100 w-100 position-relative">
    <div class="apex-page-toolbar game-page-toolbar">
      <ApexLauncherUser
        class="apex-page-toolbar-user"
        @update_user="on_user_update"
      />
      <div class="apex-page-toolbar-controls">
        <div class="apex-toolbar-utility-actions">
          <div class="apex-toolbar-control-slot">
            <v-btn
              size="small"
              variant="text"
              density="compact"
              class="apex-preset-btn apex-quick-preset-btn"
              :title="t('apex.pagePresetTip')"
              :aria-label="t('apex.pagePresetTip')"
              @click="open_quick_preset"
            >
              <span class="apex-bolt" aria-hidden="true">
                <svg class="apex-bolt-arcs" viewBox="0 0 28 28" focusable="false">
                  <path class="apex-bolt-arc apex-bolt-arc--1" d="M2 8l4 2.5-2 2.5 4.5 2"/>
                  <path class="apex-bolt-arc apex-bolt-arc--2" d="M26 10l-4 2 2.5 2.5-4.5 2.5"/>
                  <path class="apex-bolt-arc apex-bolt-arc--3" d="M9 26l3-3.5 2 2 3.5-3.5"/>
                </svg>
                <v-icon icon="mdi-lightning-bolt" size="small" class="apex-bolt-icon" />
              </span>
            </v-btn>
          </div>
          <div class="apex-toolbar-control-slot">
            <v-btn
              size="small"
              variant="text"
              density="compact"
              class="apex-preset-btn apex-cloud-preset-btn"
              :title="t('apex.onlinePresets.toolbarTip')"
              :aria-label="t('apex.onlinePresets.toolbarTip')"
              @click="open_online_presets"
            >
              <span class="apex-cloud" aria-hidden="true">
                <span class="apex-cloud-dot apex-cloud-dot--1"/>
                <span class="apex-cloud-dot apex-cloud-dot--2"/>
                <span class="apex-cloud-dot apex-cloud-dot--3"/>
                <v-icon icon="mdi-cloud-outline" size="small" class="apex-cloud-icon" />
              </span>
            </v-btn>
          </div>
          <div class="apex-toolbar-control-slot">
            <v-btn
              size="small"
              variant="text"
              density="compact"
              class="apex-preset-btn apex-repair-preset-btn"
              :title="t('apex.launchRepairTip')"
              :aria-label="t('apex.launchRepairTip')"
              @click="open_launch_repair"
            >
              <span class="apex-heart" aria-hidden="true">
                <span class="apex-heart-ring"/>
                <v-icon icon="mdi-heart-pulse" size="small" class="apex-heart-icon" />
              </span>
            </v-btn>
          </div>
          <div class="apex-toolbar-control-slot">
            <v-menu open-on-hover open-on-click location="bottom end" :open-delay="80" :close-delay="160">
              <template #activator="{ props }">
                <v-btn
                  v-bind="props"
                  icon="mdi-dots-horizontal"
                  size="small"
                  variant="text"
                  density="compact"
                  class="apex-preset-btn"
                  :aria-label="t('apex.toolbarMore')"
                />
              </template>
              <v-list density="compact" min-width="220" class="apex-toolbar-more-menu">
                <v-list-item
                  prepend-icon="mdi-tray-arrow-down"
                  :title="t('apex.configSnapshot.importTip')"
                  @click="open_config_import"
                />
                <v-list-item
                  prepend-icon="mdi-tray-arrow-up"
                  :title="t('apex.configSnapshot.exportTip')"
                  @click="open_config_export"
                />
                <v-divider/>
                <v-list-item
                  prepend-icon="mdi-account-sync-outline"
                  :title="t('apex.syncAccounts.menu')"
                  :disabled="!apex_store.active_apex_account"
                  @click="sync_accounts_dialog = true"
                />
              </v-list>
            </v-menu>
          </div>
        </div>
        <div class="apex-page-switcher" role="region" :aria-label="t('apex.pageSwitcherLabel')">
          <v-btn-toggle
            :model-value="apex_store.page_type"
            @update:model-value="on_page_type_change"
            class="apex-page-type-toggle game-page-segmented-toggle"
            mandatory
            divided
            density="compact"
            color="primary"
            variant="text"
            border
            :disabled="apex_store.is_config_snapshot_applying"
          >
            <v-btn
              size="small"
              :value="ApexPageTypeEnum.launch"
              :title="t('apex.pageLaunch')"
              prepend-icon="mdi-rocket-launch-outline"
            >
              {{ t('apex.pageLaunch') }}
            </v-btn>
            <v-btn
              size="small"
              :value="ApexPageTypeEnum.video_config"
              :title="t('apex.pageVideoConfig')"
              prepend-icon="mdi-tune-variant"
            >
              {{ t('apex.pageVideoConfig') }}
            </v-btn>
            <v-btn
              size="small"
              :value="ApexPageTypeEnum.game_settings"
              :title="t('apex.pageGameSettings')"
              prepend-icon="mdi-gamepad-variant-outline"
            >
              {{ t('apex.pageGameSettings') }}
            </v-btn>
          </v-btn-toggle>
        </div>
      </div>
    </div>

    <div class="game-page-gap"/>

    <div class="game-page-main" style="flex:1;min-height:0;display:flex">
      <div v-if="is_initial_content_loading" class="apex-initial-loading">
        <v-skeleton-loader type="list-item-two-line@7" />
      </div>
      <div v-else-if="is_waiting_for_game_defaults" class="apex-defaults-pending text-medium-emphasis">
        <ApexVideoConfigRecoveryNotice v-if="apex_store.is_video_config_page"/>
        <template v-else>
          <v-icon icon="mdi-progress-wrench" size="32"/>
          <span>{{ t('apex.history.pendingDefaults') }}</span>
        </template>
      </div>
      <ApexSelectLaunchOptions
        v-else-if="apex_store.is_launch_page"
        style="flex:1;min-height:0;"/>
      <ApexVideoConfig
        v-else-if="apex_store.is_video_config_page && visited_video_tab"
        style="flex:1;min-height:0;"/>
      <ApexGameSettings
        v-else-if="visited_game_settings_tab"
        style="flex:1;min-height:0;"/>
    </div>

    <div class="game-page-gap"/>

    <div class="game-page-actions">
      <template v-if="apex_store.is_launch_page">
        <v-btn-group density="compact" divided>
          <ApexApexCopyButton/>
          <GameRefreshIconButton
            :loading="launch_refresh_loading"
            :title="`${t('apex.reloadLaunchOptions')} · ${t('common.rightClickOpenConfigFolder')}`"
            @click="reload_apex_launch_options"
            @contextmenu="open_launch_config_folder"
          />
          <v-btn
            icon="mdi-history"
            :title="t('apex.history.open')"
            :aria-label="t('apex.history.open')"
            @click="apex_store.open_config_history_dialog()"
          />
          <v-btn
            class="apex-restore-action"
            icon="mdi-restore-alert"
            :title="t('apex.history.resetTitle')"
            :aria-label="t('apex.history.resetTitle')"
            @click="apex_store.open_reset_defaults_dialog()"
          />
        </v-btn-group>
        <GameVersionStatus game="apex" :platform="apex_store.active_account_is_ea ? 'ea' : 'steam'"
          :ea-user-id="apex_store.active_apex_account?.kind === 'ea' ? apex_store.active_apex_account.user.id : null"/>
        <v-spacer></v-spacer>
        <ApexReadonlyLaunchWarning/>
        <v-btn-group density="compact" divided>
          <ApexStart/>
          <ApexApply/>
        </v-btn-group>
      </template>
      <template v-else-if="apex_store.is_video_config_page">
        <v-btn-group density="compact" divided>
          <GameRefreshIconButton
            :loading="video_refresh_loading"
            :title="`${t('apex.reloadVideoConfig')} · ${t('common.rightClickOpenConfigFolder')}`"
            @click="reload_apex_video_config"
            @contextmenu="open_video_config_folder"
          />
          <v-btn icon="mdi-history" :title="t('apex.history.open')" :aria-label="t('apex.history.open')" @click="apex_store.open_config_history_dialog()"/>
          <v-btn class="apex-restore-action" icon="mdi-restore-alert" :title="t('apex.history.resetTitle')" :aria-label="t('apex.history.resetTitle')" @click="apex_store.open_reset_defaults_dialog()"/>
        </v-btn-group>
        <GameVersionStatus game="apex" :platform="apex_store.active_account_is_ea ? 'ea' : 'steam'"
          :ea-user-id="apex_store.active_apex_account?.kind === 'ea' ? apex_store.active_apex_account.user.id : null"/>
        <v-spacer></v-spacer>
        <ApexReadonlyLaunchWarning/>
        <v-btn-group density="compact" divided>
          <ApexStart/>
          <ApexVideoConfigApply/>
        </v-btn-group>
      </template>
      <template v-else>
        <v-btn-group density="compact" divided>
          <GameRefreshIconButton
            :loading="game_settings_refresh_loading"
            :title="`${t('apex.gameSettings.reload')} · ${t('common.rightClickOpenConfigFolder')}`"
            @click="reload_apex_game_settings"
            @contextmenu="open_game_settings_folder"
          />
          <v-btn icon="mdi-history" :title="t('apex.history.open')" :aria-label="t('apex.history.open')" @click="apex_store.open_config_history_dialog()"/>
          <v-btn class="apex-restore-action" icon="mdi-restore-alert" :title="t('apex.history.resetTitle')" :aria-label="t('apex.history.resetTitle')" @click="apex_store.open_reset_defaults_dialog()"/>
        </v-btn-group>
        <GameVersionStatus game="apex" :platform="apex_store.active_account_is_ea ? 'ea' : 'steam'"
          :ea-user-id="apex_store.active_apex_account?.kind === 'ea' ? apex_store.active_apex_account.user.id : null"/>
        <v-spacer></v-spacer>
        <ApexReadonlyLaunchWarning/>
        <v-btn-group density="compact" divided>
          <ApexStart/>
          <ApexGameSettingsApply/>
        </v-btn-group>
      </template>
    </div>

    <GameTipDialog v-model="apex_store.tip_dialog">
      <component
        :is="apex_store.tip_view"
        v-bind="apex_store.tip_props"
        class="not_select"
        @contextmenu.prevent="apex_store.closeTip()"
      />
    </GameTipDialog>
    <ApexSteamManualDownloadMilesLanguage v-if="apex_store.download_miles_language_manual_dialog"/>
    <ApexEaManualDownloadMilesLanguage v-if="apex_store.download_miles_language_manual_dialog_ea"/>
    <ApexSemiAutomaticDownloadLanguage v-if="apex_store.download_miles_language_semi_automatic_dialog"/>
    <ApexAutoDownloadLanguage v-if="apex_store.download_miles_language_auto_dialog"/>
    <ApexAutoDownloadMilesLanguageEa v-if="apex_store.download_miles_language_auto_dialog_ea"/>
    <ApexConfigHistoryDialog/>
    <ApexResetDefaultsDialog/>
    <ApexSyncAccountsDialog v-model="sync_accounts_dialog"/>
  </v-col>
</template>
<style scoped>
.apex-initial-loading {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}

.apex-defaults-pending {
  display: flex;
  flex: 1 1 auto;
  min-height: 160px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 8px;
  text-align: center;
}

/* 游戏页头：不加外框，账户在左；工具组与页面切换是两组同规格的 28px 描边控件。 */
.apex-page-toolbar {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-width: 0;
  min-height: 40px;
  padding: 0;
}

.apex-page-toolbar-user {
  flex: 0 1 auto;
  min-width: 0;
}

.apex-page-toolbar-controls {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  margin-left: auto;
}

.apex-toolbar-utility-actions {
  display: flex;
  flex-direction: row;
  align-items: center;
  flex-shrink: 0;
  height: var(--game-page-control-height);
  border: thin solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: var(--app-radius-sm);
  overflow: visible;
}

.apex-toolbar-utility-actions > .apex-toolbar-control-slot + .apex-toolbar-control-slot {
  border-left: thin solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.apex-page-switcher {
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: thin;
}

.apex-page-switcher :deep(.apex-page-type-toggle) {
  width: max-content;
}

.apex-toolbar-control-slot {
  position: relative;
  display: flex;
  align-items: center;
  height: 100%;
}

.apex-toolbar-control-slot :deep(.v-btn-toggle),
.apex-toolbar-control-slot :deep(.v-btn-group) {
  height: var(--game-page-control-height);
}

.apex-preset-btn {
  min-width: 32px !important;
  width: 32px !important;
  max-width: 32px !important;
  height: calc(var(--game-page-control-height) - 2px) !important;
  min-height: 0 !important;
  padding-inline: 0 !important;
  margin: 0 !important;
  border-radius: 0 !important;
  color: rgba(var(--v-theme-on-surface), 0.62) !important;
}

.apex-preset-btn:not(.apex-quick-preset-btn):not(.apex-cloud-preset-btn):not(.apex-repair-preset-btn):hover {
  color: rgba(var(--v-theme-on-surface), 0.92) !important;
}

.apex-preset-btn :deep(.v-btn__content) {
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.apex-preset-btn :deep(.v-icon) {
  font-size: 16px;
}

/* 快速预设：闪电持续放电；减少动态效果时保持静止。 */
.apex-quick-preset-btn {
  overflow: visible !important;
  color: #ffc83d !important;
}

.apex-quick-preset-btn :deep(.v-btn__overlay),
.apex-quick-preset-btn :deep(.v-btn__underlay) {
  border-radius: inherit;
}

.apex-bolt,
.apex-cloud,
.apex-heart {
  transition: transform var(--app-motion-base, 150ms) ease;
}

/* 悬停只放大外层容器，不改子元素动画参数，避免动画被重置打断。 */
.apex-quick-preset-btn:hover .apex-bolt,
.apex-quick-preset-btn:focus-visible .apex-bolt,
.apex-cloud-preset-btn:hover .apex-cloud,
.apex-cloud-preset-btn:focus-visible .apex-cloud,
.apex-repair-preset-btn:hover .apex-heart,
.apex-repair-preset-btn:focus-visible .apex-heart {
  transform: scale(1.15);
}

.apex-bolt {
  position: relative;
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
}

.apex-bolt-icon {
  position: relative;
  z-index: 1;
  color: #ffc83d;
  filter: drop-shadow(0 0 2px rgba(255, 200, 61, 0.8));
  animation: apex-bolt-flicker 1.6s linear infinite;
}

.apex-bolt-arcs {
  position: absolute;
  inset: -6px;
  width: 28px;
  height: 28px;
  overflow: visible;
  pointer-events: none;
}

.apex-bolt-arc {
  fill: none;
  stroke: #9fe3ff;
  stroke-width: 1.1;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 14;
  stroke-dashoffset: 14;
  opacity: 0;
  filter: drop-shadow(0 0 1.5px #4fc3ff);
  animation: apex-bolt-arc 1.2s linear infinite;
}

.apex-bolt-arc--2 { animation-delay: 0.4s; }
.apex-bolt-arc--3 { animation-delay: 0.8s; }


@keyframes apex-bolt-flicker {
  0%, 100% { filter: drop-shadow(0 0 2px rgba(255, 200, 61, 0.8)); color: #ffc83d; }
  18% { filter: drop-shadow(0 0 4px #ffe680) drop-shadow(0 0 8px #ffb300); color: #fff3b8; }
  24% { filter: drop-shadow(0 0 1px rgba(255, 210, 80, 0.5)); color: #e8b232; }
  32% { filter: drop-shadow(0 0 5px #fff2a8) drop-shadow(0 0 10px #ffb300); color: #ffffff; }
  50% { filter: drop-shadow(0 0 3px #ffd54f); color: #ffd54f; }
  72% { filter: drop-shadow(0 0 4px #ffe680) drop-shadow(0 0 7px #ffb300); color: #fff3b8; }
}

@keyframes apex-bolt-arc {
  0% { stroke-dashoffset: 14; opacity: 0; }
  15% { stroke-dashoffset: 6; opacity: 1; }
  45% { stroke-dashoffset: -4; opacity: 0.85; }
  70%, 100% { stroke-dashoffset: -14; opacity: 0; }
}

/* 在线预设：云朵轻浮，下方数据点持续上行同步。 */
.apex-cloud-preset-btn {
  overflow: visible !important;
  color: #7cc8ff !important;
}

.apex-cloud {
  position: relative;
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
}

.apex-cloud-icon {
  position: relative;
  z-index: 1;
  filter: drop-shadow(0 0 2px rgba(124, 200, 255, 0.55));
  animation: apex-cloud-float 2.4s ease-in-out infinite;
}

.apex-cloud-dot {
  position: absolute;
  bottom: -3px;
  width: 2px;
  height: 2px;
  border-radius: 50%;
  background: #9fe3ff;
  box-shadow: 0 0 3px #4fc3ff;
  opacity: 0;
  animation: apex-cloud-sync 1.5s ease-out infinite;
}

.apex-cloud-dot--1 { left: 4px; }
.apex-cloud-dot--2 { left: 7px; animation-delay: 0.5s; }
.apex-cloud-dot--3 { left: 10px; animation-delay: 1s; }


@keyframes apex-cloud-float {
  0%, 100% { transform: translateY(0); filter: drop-shadow(0 0 2px rgba(124, 200, 255, 0.45)); }
  50% { transform: translateY(-1.5px); filter: drop-shadow(0 0 5px rgba(124, 200, 255, 0.85)); }
}

@keyframes apex-cloud-sync {
  0% { transform: translateY(0); opacity: 0; }
  25% { opacity: 1; }
  100% { transform: translateY(-9px); opacity: 0; }
}

/* 启动修复：心电图图标按“咚-咚”双拍跳动，外圈随第一拍扩散。 */
.apex-repair-preset-btn {
  overflow: visible !important;
  color: #ff6b81 !important;
}

.apex-heart {
  position: relative;
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
}

.apex-heart-icon {
  position: relative;
  z-index: 1;
  filter: drop-shadow(0 0 2px rgba(255, 107, 129, 0.55));
  animation: apex-heartbeat 1.4s ease-in-out infinite;
}

.apex-heart-ring {
  position: absolute;
  inset: 0;
  border: 1px solid rgba(255, 107, 129, 0.75);
  border-radius: 50%;
  opacity: 0;
  pointer-events: none;
  animation: apex-heart-ring 1.4s ease-out infinite;
}

@keyframes apex-heartbeat {
  0%, 40%, 100% { transform: scale(1); filter: drop-shadow(0 0 2px rgba(255, 107, 129, 0.45)); }
  10% { transform: scale(1.2); filter: drop-shadow(0 0 5px rgba(255, 107, 129, 0.9)); }
  18% { transform: scale(1); }
  26% { transform: scale(1.12); filter: drop-shadow(0 0 4px rgba(255, 107, 129, 0.75)); }
}

@keyframes apex-heart-ring {
  0%, 6% { transform: scale(0.8); opacity: 0; }
  12% { opacity: 0.8; }
  55%, 100% { transform: scale(1.9); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .apex-bolt-icon,
  .apex-bolt-arc,
  .apex-cloud-icon,
  .apex-cloud-dot,
  .apex-heart-icon,
  .apex-heart-ring {
    animation: none;
  }
}

.apex-page-type-toggle {
  flex-shrink: 0;
}

.apex-page-type-toggle :deep(.v-btn:focus-visible) {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 1px;
}

.apex-page-type-toggle :deep(.v-btn__prepend) {
  margin-inline: 2px 6px;
}

.apex-page-type-toggle :deep(.v-btn__prepend .v-icon) {
  font-size: 16px;
}

.apex-page-type-toggle :deep(.v-btn__content) {
  padding-inline: 2px;
}

.apex-restore-action :deep(.v-icon) {
  color: rgba(var(--v-theme-error), 0.68);
}

@media (max-width: 840px) {
  .apex-page-toolbar {
    flex-wrap: wrap;
  }

  .apex-page-toolbar-user {
    flex-basis: 100%;
  }

  .apex-page-toolbar-controls {
    width: 100%;
    flex-basis: 100%;
    margin-left: 0;
    justify-content: space-between;
  }


  .apex-page-switcher {
    flex: 1 1 auto;
  }
}

@media (max-width: 560px) {
  .apex-page-toolbar-controls {
    flex-wrap: wrap;
    justify-content: flex-start;
  }

  .apex-page-switcher {
    flex-basis: 100%;
    width: 100%;
  }
}

.apex-tab-panel {
  display: none;
}

.apex-tab-panel--active {
  display: flex;
}
</style>
