<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import {useI18n} from 'vue-i18n';
import {
  getApexGameSettings,
  getApexLaunchOption,
  getApexLaunchOptionEa,
  getApexVideoConfig,
  getPrimaryDisplayInfo,
} from '@/ipc/commands.ts';
import {useToast} from 'vue-toastification';
import {useApexStore} from '@/stores/game/apex.ts';
import CloseRunningProcessesDialog from '@/components/game/common/CloseRunningProcessesDialog.vue';
import GameTipDialog from '@/components/game/common/GameTipDialog.vue';
import ApexNumberInput from '@/components/game/apex/common/ApexNumberInput.vue';
import ApexVideoConfigRecoveryNotice from '@/components/game/apex/video_config/ApexVideoConfigRecoveryNotice.vue';
import ApexLaunchOptionsConfig from '@/data/apex_launch_options_config.ts';
import ApexVideoConfig from '@/data/apex_video_config.ts';
import {
  FPS_CAP_MAX,
  FPS_CAP_MIN,
  clampQuickPresetMouseSensitivity,
  graphicsQualityPresets,
  QUICK_PRESET_MOUSE_SENSITIVITY_DEFAULT,
  QUICK_PRESET_MOUSE_SENSITIVITY_MAX,
  QUICK_PRESET_MOUSE_SENSITIVITY_MIN,
  QUICK_PRESET_MOUSE_SENSITIVITY_STEP,
  quickPresetBindingToggles,
  quickPresetLaunchOptionToggles,
  quickPresetGameSettingToggles,
  quickPresetVideoConfigToggles,
  findAspectPresetByValue,
  roundAspectValue,
  sortedAspectPresets,
} from '@/data/presets/apex_quick_preset.ts';
import type {
  ApexQuickPresetLaunchOptionToggle,
  ApexQuickPresetSelection,
  ApexQuickPresetVideoToggle,
  PrimaryDisplayInfo,
  ResolutionLockAxis,
} from '@/types/apex_quick_preset.ts';
import {isApexVideoConfigImpl} from '@/types/apex.ts';
import {hasOutOfPresetVideoValues} from '@/utils/game/apex_store_helpers.ts';
import ApexAspectCustomInput from '@/components/game/apex/common/ApexAspectCustomInput.vue';
import {isSteamLaunchOptionsImpl} from '@/types/steam.ts';
import {
  buildQuickPresetPreview,
  clampFpsCap,
  defaultFpsCap,
  findLaunchOptionRef,
  formatAspectRatioLabel,
  initGameSettingOptionsForDialog,
  initLaunchOptionsForDialog,
  initVideoOptionsForDialog,
  predictQuickPresetVideoValues,
  resolveQuickPresetInitialControls,
  resolveQuickPresetInitialAspectValue,
} from '@/utils/game/apex_quick_preset.ts';
import {
  detectRunningProcesses,
  useCloseLauncherThenApply,
} from '@/composables/useCloseLauncherThenApply.ts';
import {getCurrentWindow} from '@tauri-apps/api/window';
import {convertFileSrc} from '@tauri-apps/api/core';
import type {UnlistenFn} from '@tauri-apps/api/event';
import ApexGameSettingTip from '@/components/game/apex/settings/ApexGameSettingTip.vue';
import {listenApexConfigChanged} from '@/utils/game/apex_config_events.ts';
import {steamAvatarUrl} from '@/utils/game/steam.ts';
import EAIcon from '@/components/icons/EAIcon.vue';
import type {ApexLauncherAccount} from '@/types/apex.ts';

type TauriRuntimeWindow = Window & {__TAURI_INTERNALS__?: unknown};
const isTauriRuntime = typeof window !== 'undefined'
  && Boolean((window as TauriRuntimeWindow).__TAURI_INTERNALS__);

const { t } = useI18n();
const toast = useToast();
const apex_store = useApexStore();

const display_loading = ref(false);
const config_refreshing = ref(false);
const display_error = ref<string | null>(null);
const local_display = ref<PrimaryDisplayInfo | null>(null);

const fps_cap = ref(144);
const aspect_value = ref<number | null>(null);
/** 比例按钮组的“自定义”项；选中时才显示 W:H 输入。 */
const ASPECT_CUSTOM_OPTION = 'custom';
const DEFAULT_CUSTOM_ASPECT = roundAspectValue(21 / 9);
const aspect_custom_mode = ref(false);
const aspect_toggle_value = computed<number | typeof ASPECT_CUSTOM_OPTION | null>({
  get: () => (aspect_custom_mode.value ? ASPECT_CUSTOM_OPTION : aspect_value.value),
  set: (next) => {
    if (next === ASPECT_CUSTOM_OPTION) {
      aspect_custom_mode.value = true;
      aspect_value.value ??= DEFAULT_CUSTOM_ASPECT;
      return;
    }
    aspect_custom_mode.value = false;
    aspect_value.value = next ?? null;
  },
});

/** 载入比例时，不在预设列表里的值自动切到“自定义”。 */
function set_loaded_aspect(value: number | null) {
  aspect_value.value = value;
  aspect_custom_mode.value = value != null && !findAspectPresetByValue(value);
}
const lock_axis = ref<ResolutionLockAxis>('width');
const enable_resolution_preset = ref(false);
const enable_graphics_preset = ref(false);
const graphics_preset_id = ref(graphicsQualityPresets[0]?.identifier ?? 'competitive');
const simplified_reticle = ref(false);
const launch_options = ref<Record<string, boolean>>(initLaunchOptionsForDialog([]));
const video_options = ref<Record<string, boolean>>(initVideoOptionsForDialog({}));
const enable_mouse_sensitivity = ref(false);
const mouse_sensitivity = ref(QUICK_PRESET_MOUSE_SENSITIVITY_DEFAULT);
const game_setting_options = ref<Record<string, boolean>>(
  initGameSettingOptionsForDialog({}, []),
);
const quick_preset_binding_commands = new Set(['+zoom', '+toggle_zoom', '+forward', '+jump']);
const binding_settings_missing = computed(() => {
  const report = apex_store.game_settings_report;
  if (!report) return false;
  const hasSelectedBinding = quickPresetBindingToggles.some(
    ({key}) => game_setting_options.value[key],
  );
  return hasSelectedBinding
    && (report.settings.exists === false || !report.bindings.some(
      binding => !quick_preset_binding_commands.has(binding.command.toLowerCase()),
    ));
});
const CONFIG_CHANGE_POLL_MS = 2000;
let config_signature: string | null = null;
let config_poll_timer: number | null = null;
let unlisten_config_changed: UnlistenFn | null = null;
let unlisten_focus: (() => void) | null = null;
const target_account = computed(() => apex_store.active_apex_account);
const target_account_label = computed(() => {
  const account = target_account.value;
  if (!account) return t('apexQuickPreset.noAccount');
  const platform = account.kind === 'steam' ? 'Steam' : 'EA';
  const identity = account.user.name?.trim() || account.user.id;
  return `${platform} · ${identity}`;
});
const target_account_avatar = computed(() => account_avatar_src(target_account.value));
const launch_config_file = computed(() => {
  const account = target_account.value;
  return account?.kind === 'ea'
    ? account.user.config_path.split(/[\\/]/).pop() || 'user_*.ini'
    : 'localconfig.vdf';
});

function account_avatar_src(account: ApexLauncherAccount | null): string | undefined {
  if (!account) return undefined;
  if (account.kind === 'steam') return steamAvatarUrl(account.user.avatar);
  const avatar = account.user.avatar?.trim() ?? '';
  if (!avatar) return undefined;
  if (/^https?:\/\//i.test(avatar)) return avatar;
  try {
    return convertFileSrc(avatar);
  } catch {
    return undefined;
  }
}

function account_key(account: ApexLauncherAccount): string {
  return `${account.kind}:${account.user.id}`;
}

// 启动项按账户保存；画面与游戏设置为本机共享，勾选后仅额外同步启动项。
const apply_to_all_accounts = ref(false);
const other_accounts = computed(() => apex_store.apex_accounts
  .filter(account => account_key(account) !== apex_store.launcher_selection_key));

async function select_target_account(account: ApexLauncherAccount) {
  if (account_key(account) === apex_store.launcher_selection_key) return;
  apex_store.set_active_apex_account(account);
  await refresh_config();
}

const sorted_aspect_presets = computed(() => sortedAspectPresets());
const graphics_preset_description = computed(() => {
  const key = graphicsQualityPresets.find(
    preset => preset.identifier === graphics_preset_id.value,
  )?.description;
  return key ? t(key) : '';
});

function build_selection(): ApexQuickPresetSelection {
  return {
    fpsCap: clampFpsCap(fps_cap.value),
    aspectValue: aspect_value.value!,
    lockAxis: lock_axis.value,
    enableResolutionPreset: enable_resolution_preset.value,
    enableGraphicsPreset: enable_graphics_preset.value,
    graphicsPresetId: graphics_preset_id.value,
    enableSimplifiedReticle: simplified_reticle.value,
    launchOptions: launch_options.value,
    videoOptions: video_options.value,
    mouseSensitivity: enable_mouse_sensitivity.value
      ? clampQuickPresetMouseSensitivity(mouse_sensitivity.value)
      : null,
    gameSettingOptions: game_setting_options.value,
  };
}

// 预测应用后的最终画面配置；含预设外档位时，落盘后会把 videoconfig.txt 设为只读。
const will_lock_readonly = computed(() =>
  hasOutOfPresetVideoValues(
    predictQuickPresetVideoValues(apex_store.video_config_values, build_selection()),
  ),
);

function select_all_options() {
  enable_resolution_preset.value = true;
  enable_graphics_preset.value = true;
  simplified_reticle.value = true;
  launch_options.value = Object.fromEntries(
    Object.keys(launch_options.value).map(key => [key, true]),
  );
  video_options.value = Object.fromEntries(
    Object.keys(video_options.value).map(key => [key, true]),
  );
  game_setting_options.value = Object.fromEntries(
    Object.keys(game_setting_options.value).map(key => [key, true]),
  );
  enable_mouse_sensitivity.value = true;
}

function update_mouse_sensitivity(value: number) {
  mouse_sensitivity.value = clampQuickPresetMouseSensitivity(value);
  enable_mouse_sensitivity.value = true;
}

const resolution_preview = computed(() => {
  if (!local_display.value || aspect_value.value == null) return null;
  return buildQuickPresetPreview(local_display.value, {
    aspectValue: aspect_value.value,
    lockAxis: lock_axis.value,
  });
});

function sync_options_from_store(info: PrimaryDisplayInfo) {
  const controls = resolveQuickPresetInitialControls(info, apex_store, apex_store.video_config_values);
  fps_cap.value = controls.fpsCap;
  set_loaded_aspect(controls.aspectValue);
  lock_axis.value = controls.lockAxis;
  enable_resolution_preset.value = controls.enableResolutionPreset;
  enable_graphics_preset.value = controls.enableGraphicsPreset;
  graphics_preset_id.value = controls.graphicsPresetId;
  simplified_reticle.value = apex_store.options_selection.some(
    (item) => item.identifier === 'reticle_color',
  );
  launch_options.value = initLaunchOptionsForDialog(apex_store.options_selection);
  video_options.value = initVideoOptionsForDialog(apex_store.video_config_values);
  const current_mouse_sensitivity = Number(
    apex_store.game_settings_values.settings.mouse_sensitivity,
  );
  mouse_sensitivity.value = clampQuickPresetMouseSensitivity(
    Number.isFinite(current_mouse_sensitivity)
      ? current_mouse_sensitivity
      : QUICK_PRESET_MOUSE_SENSITIVITY_DEFAULT,
  );
  enable_mouse_sensitivity.value = false;
  game_setting_options.value = initGameSettingOptionsForDialog(
    apex_store.game_settings_values.profile,
    apex_store.game_settings_bindings,
  );
}

async function read_config_signature(): Promise<string> {
  const account = apex_store.active_apex_account;
  if (!account) throw new Error(t('apexQuickPreset.noAccount'));
  const launchRequest = account.kind === 'steam'
    ? getApexLaunchOption({id: Number(account.user.id)})
    : getApexLaunchOptionEa({eaUserId: account.user.id});
  const [launchOptions, videoConfig, gameSettings] = await Promise.all([
    launchRequest,
    getApexVideoConfig(),
    getApexGameSettings(),
  ]);
  return JSON.stringify({
    account: apex_store.launcher_selection_key,
    launchOptions,
    videoConfig: Object.entries(videoConfig).sort(([left], [right]) => left.localeCompare(right)),
    settingsRevision: gameSettings.settings.revision,
    profileRevision: gameSettings.profile.revision,
  });
}

async function refresh_config(silent = false) {
  if (!isTauriRuntime || display_loading.value || config_refreshing.value
    || is_apply_running.value || apex_store.quick_preset_applying) return;
  config_refreshing.value = true;
  try {
    await Promise.all([
      apex_store.load_launch_data({force: true}),
      apex_store.load_apex_video_config({silent: true, force: true}),
      apex_store.load_apex_game_settings({silent: true, force: true, discardLocal: true}),
    ]);
    const key = apex_store.launcher_selection_key;
    if (!key || apex_store.launch_loaded_for_key !== key
      || apex_store.launch_load_status !== 'ready') {
      throw new Error(t('apexQuickPreset.launchLoadFailed'));
    }
    if (!apex_store.video_config_loaded
      || apex_store.video_config_load_status !== 'ready') {
      throw new Error(t('apexQuickPreset.videoLoadFailed'));
    }
    if (!apex_store.game_settings_report
      || apex_store.game_settings_load_status !== 'ready') {
      throw new Error(t('apexQuickPreset.gameSettingsLoadFailed'));
    }
    if (local_display.value) sync_options_from_store(local_display.value);
    config_signature = await read_config_signature();
  } catch (error) {
    if (silent) {
      console.warn('refresh Apex quick preset configuration failed', error);
    } else {
      const detail = error instanceof Error ? error.message : String(error);
      toast.error(`${t('apexQuickPreset.refreshFailed')}: ${detail}`);
    }
  } finally {
    config_refreshing.value = false;
  }
}

async function refresh_if_config_changed() {
  if (!isTauriRuntime || document.visibilityState !== 'visible'
    || display_loading.value || config_refreshing.value
    || is_apply_running.value || apex_store.quick_preset_applying) return;
  try {
    const nextSignature = await read_config_signature();
    if (config_signature === null) {
      config_signature = nextSignature;
    } else if (nextSignature !== config_signature) {
      await refresh_config(true);
    }
  } catch (error) {
    console.warn('check Apex quick preset configuration failed', error);
  }
}

async function load_display_info() {
  display_loading.value = true;
  display_error.value = null;
  try {
    if (!isTauriRuntime) {
      const info: PrimaryDisplayInfo = {
        width: 1920,
        height: 1080,
        aspectRatio: 16 / 9,
        maxRefreshRate: 144,
      };
      local_display.value = info;
      apex_store.set_quick_preset_display(info);
      fps_cap.value = defaultFpsCap(info.maxRefreshRate);
      set_loaded_aspect(resolveQuickPresetInitialAspectValue(
        false,
        info.aspectRatio,
        info.aspectRatio,
      ));
      return;
    }
    const info = await getPrimaryDisplayInfo();
    local_display.value = info;
    apex_store.set_quick_preset_display(info);
    const key = apex_store.launcher_selection_key;
    if (!key) throw new Error(t('apexQuickPreset.launchLoadFailed'));
    if (apex_store.launch_loaded_for_key !== key
      || apex_store.launch_load_status !== 'ready') {
      await apex_store.load_launch_data({force: true});
    }
    if (apex_store.launch_loaded_for_key !== key
      || apex_store.launch_load_status !== 'ready') {
      throw new Error(t('apexQuickPreset.launchLoadFailed'));
    }
    if (!apex_store.video_config_loaded
      || apex_store.video_config_load_status !== 'ready') {
      await apex_store.load_apex_video_config({silent: true, force: true});
    }
    if (apex_store.video_config_load_status !== 'ready') {
      throw new Error(t('apexQuickPreset.videoLoadFailed'));
    }
    if (!apex_store.game_settings_report
      || apex_store.game_settings_load_status !== 'ready') {
      await apex_store.load_apex_game_settings({silent: true, force: true});
    }
    if (!apex_store.game_settings_report || apex_store.game_settings_load_status !== 'ready') {
      throw new Error(t('apexQuickPreset.gameSettingsLoadFailed'));
    }
    sync_options_from_store(info);
    config_signature = await read_config_signature();
  } catch (e) {
    display_error.value = String(e);
    local_display.value = null;
  } finally {
    display_loading.value = false;
  }
}

function on_close() {
  if (apex_store.quick_preset_applying) return;
  void getCurrentWindow().close();
}

function option_hover_text(description?: string): string {
  const more = t('apexLaunchOptions.ui.rightClickMore');
  const text = description ? t(description).trim() : '';
  return text ? `${text}
${more}` : more;
}

function launch_option_hover(toggle: ApexQuickPresetLaunchOptionToggle): string {
  return option_hover_text(findLaunchOptionRef(toggle)?.description);
}

function reticle_hover(): string {
  return option_hover_text('apexLaunchOptions.reticleColor.description');
}

function video_option_hover(toggle: ApexQuickPresetVideoToggle): string {
  const row = ApexVideoConfig.find(
    (item) => typeof item !== 'string' && isApexVideoConfigImpl(item) && item.identifier === toggle.tipIdentifier,
  );
  return option_hover_text(row && typeof row !== 'string' ? row.description : undefined);
}

function game_setting_hover(fieldId: string): string {
  return option_hover_text(`apexGameSettings.fields.${fieldId}.description`);
}

function show_launch_option_tip(toggle: ApexQuickPresetLaunchOptionToggle) {
  const ref = findLaunchOptionRef(toggle);
  if (ref) apex_store.showTip(ref);
}

function show_reticle_tip() {
  for (const row of ApexLaunchOptionsConfig) {
    if (isSteamLaunchOptionsImpl(row) && row.identifier === 'reticle_color') {
      apex_store.showTip(row);
      return;
    }
  }
}

function show_video_option_tip(toggle: ApexQuickPresetVideoToggle) {
  if (!toggle.tipIdentifier) return;
  for (const row of ApexVideoConfig) {
    if (typeof row === 'string') continue;
    if (isApexVideoConfigImpl(row) && row.identifier === toggle.tipIdentifier) {
      apex_store.showTip(row);
      return;
    }
  }
}

function show_game_setting_tip(fieldId: string) {
  apex_store.showTip({
    tip: ApexGameSettingTip,
    tipProps: {fieldId},
  });
}

async function run_persist() {
  if (!local_display.value) return;
  if (enable_resolution_preset.value && aspect_value.value == null) {
    toast.warning('apexQuickPreset.selectAspect');
    return;
  }
  const will_init_defaults = binding_settings_missing.value;
  try {
    await apex_store.ensure_configs_loaded_for_preset();
    apex_store.prepare_quick_preset(local_display.value, build_selection());
    const applied = await apex_store.apply_quick_preset_persist();
    if (applied && apply_to_all_accounts.value && other_accounts.value.length) {
      const {failed} = await apex_store.sync_launch_options_to_accounts(other_accounts.value);
      if (failed.length) {
        toast.error(t('apexQuickPreset.applyAllAccountsFailed', {count: failed.length}), {timeout: 8000});
        return;
      }
      toast.success(t('apexQuickPreset.applyAllAccountsSuccess', {count: other_accounts.value.length + 1}));
    }
    if (applied) {
      if (will_init_defaults) {
        toast.info('apexQuickPreset.bindingDefaultsGenerated', {timeout: 8000});
      }
      await getCurrentWindow().close();
    }
  } catch (e) {
    if (String(e) === 'Error: GRAPHICS_PRESET_NOT_FOUND') {
      toast.error('apexQuickPreset.graphicsNotFound');
    } else {
      const detail = (e instanceof Error ? e.message : String(e ?? '')).trim();
      toast.error(
        detail ? `apexQuickPreset.applyError\n${detail}` : 'apexQuickPreset.applyError',
        {timeout: 8000},
      );
    }
  }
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
  apply: run_persist,
  beforeApply: async () => {
    if (config_refreshing.value || display_loading.value || apex_store.is_video_config_saving) return false;
    const hasVideoSelection = enable_resolution_preset.value || enable_graphics_preset.value
      || Object.values(video_options.value).some(Boolean);
    if (hasVideoSelection && apex_store.video_config_needs_generation) {
      toast.warning('apex.videoConfigNeedsGeneration');
      return false;
    }
    if (!apex_store.active_apex_account) {
      toast.warning('apex.noLauncherAccount');
      return false;
    }
    if (!local_display.value) {
      toast.error('apexQuickPreset.displayLoadFailed');
      return false;
    }
    if (enable_resolution_preset.value && aspect_value.value == null) {
      toast.warning('apexQuickPreset.selectAspect');
      return false;
    }
    if (!await apex_store.check_miles_language()) {
      toast.error('toast.milesLanguageNotFound');
      apex_store.open_miles_auto_download();
      return false;
    }
    return true;
  },
  resolveCloseProcesses: async () => {
    const acc = apex_store.active_apex_account;
    if (!acc) return [];
    const kinds = new Set<'steam' | 'ea'>([acc.kind]);
    if (apply_to_all_accounts.value) other_accounts.value.forEach(account => kinds.add(account.kind));
    return detectRunningProcesses(['apex', ...kinds]);
  },
});

const close_steam_apply_user = computed(() => {
  const acc = apex_store.active_apex_account;
  return acc?.kind === 'steam' ? acc.user : null;
});

void load_display_info();

onMounted(async () => {
  if (!isTauriRuntime) return;
  unlisten_config_changed = await listenApexConfigChanged(() => refresh_config(true));
  unlisten_focus = await getCurrentWindow().onFocusChanged(({payload}) => {
    if (payload) void refresh_if_config_changed();
  });
  config_poll_timer = window.setInterval(() => {
    void refresh_if_config_changed();
  }, CONFIG_CHANGE_POLL_MS);
});

onBeforeUnmount(() => {
  if (config_poll_timer !== null) window.clearInterval(config_poll_timer);
  config_poll_timer = null;
  unlisten_config_changed?.();
  unlisten_config_changed = null;
  unlisten_focus?.();
  unlisten_focus = null;
});
</script>

<template>
  <div class="quick-preset-shell--window">
    <section class="quick-preset-workbench">
      <v-progress-linear
        v-if="display_loading"
        indeterminate
        color="primary"
        height="3"
        class="quick-preset-progress"
      />
      <v-alert
        v-else-if="display_error"
        type="error"
        density="compact"
        variant="tonal"
        class="quick-preset-state-alert"
        :text="display_error"
      >
        <template #append>
          <v-btn
            class="quick-preset-inline-action"
            variant="text"
            prepend-icon="mdi-refresh"
            @click="load_display_info"
          >
            {{ t('apexQuickPreset.retry') }}
          </v-btn>
        </template>
      </v-alert>

      <main class="quick-preset-scroll">
        <template v-if="local_display">
          <ApexVideoConfigRecoveryNotice :disabled="is_apply_running || config_refreshing"/>
          <section class="quick-preset-section quick-preset-overview-section">
            <dl class="info-grid">
              <div class="info-item">
                <dt class="info-key">{{ t('apexQuickPreset.targetAccount') }}</dt>
                <dd class="info-val is-account">
                  <v-menu location="bottom start" :close-on-content-click="true">
                    <template #activator="{ props }">
                      <v-btn
                        v-bind="props"
                        class="quick-preset-account-trigger"
                        variant="text"
                        :disabled="config_refreshing || is_apply_running || apex_store.quick_preset_applying"
                        :aria-label="t('apexQuickPreset.targetAccount')"
                      >
                        <v-avatar size="24" class="quick-preset-account-avatar">
                          <v-img v-if="target_account_avatar" :src="target_account_avatar" cover alt="" />
                          <v-icon v-else-if="target_account?.kind === 'steam'" icon="mdi-steam" size="small" />
                          <EAIcon v-else-if="target_account?.kind === 'ea'" :size="18" />
                          <v-icon v-else icon="mdi-account" size="small" />
                        </v-avatar>
                        <span class="quick-preset-account-label">{{ target_account_label }}</span>
                        <span
                          v-if="apply_to_all_accounts && other_accounts.length"
                          class="quick-preset-all-accounts-badge"
                          :title="t('apexQuickPreset.applyAllAccountsTip')"
                        >{{ t('apexQuickPreset.applyAllAccountsBadge') }}</span>
                        <v-icon icon="mdi-chevron-down" size="small" />
                      </v-btn>
                    </template>
                    <v-list density="compact" min-width="230">
                      <v-list-item
                        v-for="account in apex_store.apex_accounts"
                        :key="account_key(account)"
                        :active="account_key(account) === apex_store.launcher_selection_key"
                        @click="void select_target_account(account)"
                      >
                        <template #prepend>
                          <v-avatar size="28">
                            <v-img v-if="account_avatar_src(account)" :src="account_avatar_src(account)" cover alt="" />
                            <v-icon v-else-if="account.kind === 'steam'" icon="mdi-steam" size="small" />
                            <EAIcon v-else :size="20" />
                          </v-avatar>
                        </template>
                        <v-list-item-title>{{ account.user.name || account.user.id }}</v-list-item-title>
                        <v-list-item-subtitle>{{ account.kind === 'steam' ? 'Steam' : 'EA' }} · {{ account.user.id }}</v-list-item-subtitle>
                      </v-list-item>
                      <v-list-item v-if="!apex_store.apex_accounts.length" :title="t('apexQuickPreset.noAccount')" />
                      <!-- 勾选不关闭菜单：click.stop 阻止菜单的 close-on-content-click。 -->
                      <template v-if="other_accounts.length">
                        <div class="quick-preset-all-accounts-row" @click.stop>
                          <v-checkbox
                            v-model="apply_to_all_accounts"
                            class="quick-preset-all-accounts"
                            density="compact"
                            color="primary"
                            hide-details
                            :label="t('apexQuickPreset.applyAllAccounts')"
                            :title="t('apexQuickPreset.applyAllAccountsTip')"
                          />
                        </div>
                      </template>
                    </v-list>
                  </v-menu>
                </dd>
              </div>
              <div class="info-item">
                <dt class="info-key">{{ t('apexQuickPreset.screenSize') }}</dt>
                <dd class="info-val">
                  {{ local_display.width }} &times; {{ local_display.height }}
                </dd>
              </div>
              <div class="info-item">
                <dt class="info-key">{{ t('apexQuickPreset.screenAspect') }}</dt>
                <dd class="info-val">{{ formatAspectRatioLabel(local_display.aspectRatio) }}</dd>
              </div>
              <div class="info-item">
                <dt class="info-key">{{ t('apexQuickPreset.maxRefresh') }}</dt>
                <dd class="info-val">{{ local_display.maxRefreshRate }} Hz</dd>
              </div>
            </dl>
          </section>

          <section
            class="quick-preset-section quick-preset-section--collapsible"
            data-config-scope="launch video"
          >
            <header class="quick-preset-section__toggle quick-preset-file-header">
              <v-checkbox
                v-model="enable_resolution_preset"
                :label="t('apexQuickPreset.resolutionAspectSettings')"
                density="compact"
                hide-details
                color="primary"
                class="quick-preset-section-checkbox"
              />
              <span class="quick-preset-file-target">{{ launch_config_file }} + videoconfig.txt</span>
            </header>
            <v-expand-transition>
              <div v-if="enable_resolution_preset" class="quick-preset-section__body">
                <div class="quick-preset-expand-content">
                  <div class="quick-preset-subsection-heading">
                    <div class="quick-preset-subsection-label">
                      {{ t('apexQuickPreset.aspectPreset') }}
                    </div>
                    <v-btn-toggle
                      v-model="lock_axis"
                      mandatory
                      density="compact"
                      color="primary"
                      variant="text"
                      class="apex-parameter-toggle game-page-segmented-toggle"
                      border
                      divided
                    >
                      <v-btn size="small" value="width">{{ t('apexQuickPreset.lockWidth') }}</v-btn>
                      <v-btn size="small" value="height">{{ t('apexQuickPreset.lockHeight') }}</v-btn>
                    </v-btn-toggle>
                  </div>
                  <div class="quick-preset-setting-line quick-preset-aspect-line">
                    <div
                      class="quick-preset-segment-scroll"
                      role="region"
                      :aria-label="t('apexQuickPreset.aspectPreset')"
                    >
                      <v-btn-toggle
                        v-model="aspect_toggle_value"
                        density="compact"
                        color="primary"
                        variant="text"
                        class="apex-parameter-toggle aspect-preset-toggle game-page-segmented-toggle"
                        border
                        divided
                      >
                        <v-btn
                          v-for="item in sorted_aspect_presets"
                          :key="item.aspectValue"
                          :value="item.aspectValue"
                          size="small"
                        >
                          {{ item.label }}
                        </v-btn>
                        <v-btn :value="ASPECT_CUSTOM_OPTION" size="small">
                          {{ t('apexQuickPreset.customAspect') }}
                        </v-btn>
                      </v-btn-toggle>
                    </div>
                    <ApexAspectCustomInput
                      v-if="aspect_custom_mode"
                      hide-label
                      :model-value="aspect_value"
                      @apply="aspect_value = $event"
                    />
                    <div v-if="resolution_preview" class="quick-preset-inline-summary">
                      {{ t('apexQuickPreset.resolutionPreview') }}:
                      <strong>{{ resolution_preview.width }} &times; {{ resolution_preview.height }}</strong>
                      <span v-if="resolution_preview.fromTable" class="text-medium-emphasis">
                        ({{ t('apexQuickPreset.fromTable') }})
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </v-expand-transition>
          </section>

          <section class="quick-preset-section" data-config-scope="launch">
            <header class="quick-preset-section__header quick-preset-file-header">
              <h2>{{ t('apexQuickPreset.launchOptionsLabel') }}</h2>
              <span class="quick-preset-file-target">{{ launch_config_file }}</span>
            </header>
            <div class="quick-preset-fps-settings">
              <div class="quick-preset-subsection-heading">
                <label class="quick-preset-subsection-label" for="quick-preset-fps-cap">
                  {{ t('apexQuickPreset.fpsCap') }}
                </label>
                <span class="quick-preset-range">
                  {{ t('apexQuickPreset.fpsCapRange', { min: FPS_CAP_MIN, max: FPS_CAP_MAX }) }}
                </span>
              </div>
              <div class="quick-preset-field-row">
                <ApexNumberInput
                  id="quick-preset-fps-cap"
                  v-model="fps_cap"
                  :step="1"
                  :min="FPS_CAP_MIN"
                  :max="FPS_CAP_MAX"
                />
                <span class="quick-preset-unit">FPS</span>
                <span class="quick-preset-hint">{{ t('apexQuickPreset.lobbyFpsHint') }}</span>
              </div>
            </div>
            <div class="quick-preset-option-list quick-preset-option-grid">
              <div
                v-for="opt in quickPresetLaunchOptionToggles"
                :key="opt.key"
                class="option-tip-wrap game-page-row-tip-host"
                :title="launch_option_hover(opt)"
                @contextmenu.prevent="show_launch_option_tip(opt)"
              >
                <v-checkbox
                  v-model="launch_options[opt.key]"
                  :label="t(opt.label)"
                  density="compact"
                  hide-details
                  color="primary"
                  class="compact-checkbox"
                />
                <v-btn
                  icon="mdi-information-variant"
                  density="compact"
                  variant="text"
                  class="mx-compact-icon-button game-page-row-tip-button"
                  :aria-label="t('apexGameSettings.openTip', {setting: t(opt.label)})"
                  @click.stop="show_launch_option_tip(opt)"
                />
              </div>
              <div
                class="option-tip-wrap game-page-row-tip-host"
                :title="reticle_hover()"
                @contextmenu.prevent="show_reticle_tip()"
              >
                <v-checkbox
                  v-model="simplified_reticle"
                  :label="t('apexQuickPreset.simplifiedReticle')"
                  density="compact"
                  hide-details
                  color="primary"
                  class="compact-checkbox"
                />
                <v-btn
                  icon="mdi-information-variant"
                  density="compact"
                  variant="text"
                  class="mx-compact-icon-button game-page-row-tip-button"
                  :aria-label="t('apexGameSettings.openTip', {setting: t('apexQuickPreset.simplifiedReticle')})"
                  @click.stop="show_reticle_tip()"
                />
              </div>
            </div>
          </section>

          <section class="quick-preset-section" data-config-scope="video">
            <header class="quick-preset-section__header quick-preset-file-header">
              <h2>{{ t('apexQuickPreset.videoConfigLabel') }}</h2>
              <span class="quick-preset-file-target">videoconfig.txt</span>
            </header>
            <div class="quick-preset-graphics-toggle">
              <v-checkbox
                v-model="enable_graphics_preset"
                :label="t('apexQuickPreset.graphicsSettingsLabel')"
                density="compact"
                hide-details
                color="primary"
                class="quick-preset-section-checkbox"
              />
            </div>
            <v-expand-transition>
              <div v-if="enable_graphics_preset" class="quick-preset-graphics-body">
                <div class="quick-preset-expand-content">
                  <div class="quick-preset-setting-line">
                    <div
                      class="quick-preset-segment-scroll"
                      role="region"
                      :aria-label="t('apexQuickPreset.graphicsSettingsLabel')"
                    >
                      <v-btn-toggle
                        v-model="graphics_preset_id"
                        mandatory
                        density="compact"
                        color="primary"
                        variant="text"
                        class="apex-parameter-toggle graphics-preset-toggle game-page-segmented-toggle"
                        border
                        divided
                      >
                        <v-btn
                          v-for="item in graphicsQualityPresets"
                          :key="item.identifier"
                          :value="item.identifier"
                          size="small"
                        >
                          {{ t(item.name) }}
                        </v-btn>
                      </v-btn-toggle>
                    </div>
                    <div
                      v-if="graphics_preset_description"
                      class="quick-preset-inline-summary"
                      :title="graphics_preset_description"
                    >
                      {{ graphics_preset_description }}
                    </div>
                  </div>
                </div>
              </div>
            </v-expand-transition>
            <div class="quick-preset-option-list quick-preset-option-grid">
              <div
                v-for="opt in quickPresetVideoConfigToggles"
                :key="opt.key"
                class="option-tip-wrap game-page-row-tip-host"
                :title="video_option_hover(opt)"
                @contextmenu.prevent="show_video_option_tip(opt)"
              >
                <v-checkbox
                  v-model="video_options[opt.key]"
                  :label="t(opt.label)"
                  density="compact"
                  hide-details
                  color="primary"
                  class="compact-checkbox"
                />
                <v-btn
                  icon="mdi-information-variant"
                  density="compact"
                  variant="text"
                  class="mx-compact-icon-button game-page-row-tip-button"
                  :aria-label="t('apexGameSettings.openTip', {setting: t(opt.label)})"
                  @click.stop="show_video_option_tip(opt)"
                />
              </div>
            </div>
          </section>

          <section class="quick-preset-section" data-config-scope="profile">
            <header class="quick-preset-section__header quick-preset-file-header">
              <h2>{{ t('apexQuickPreset.gameOptimizationsLabel') }}</h2>
              <span class="quick-preset-file-target">profile.cfg</span>
            </header>
            <div class="quick-preset-option-list quick-preset-option-grid">
              <div
                v-for="opt in quickPresetGameSettingToggles"
                :key="opt[0]"
                class="option-tip-wrap game-page-row-tip-host"
                :title="game_setting_hover(opt[0])"
                @contextmenu.prevent="show_game_setting_tip(opt[0])"
              >
                <v-checkbox
                  v-model="game_setting_options[opt[0]]"
                  :label="t(`apexQuickPreset.optimizations.${opt[3]}`)"
                  density="compact"
                  hide-details
                  color="primary"
                  class="compact-checkbox"
                />
                <v-btn
                  icon="mdi-information-variant"
                  density="compact"
                  variant="text"
                  class="mx-compact-icon-button game-page-row-tip-button"
                  :aria-label="t('apexGameSettings.openTip', {setting: t(`apexGameSettings.fields.${opt[0]}.name`)})"
                  @click.stop="show_game_setting_tip(opt[0])"
                />
              </div>
            </div>
          </section>

          <section class="quick-preset-section" data-config-scope="settings">
            <header class="quick-preset-section__header quick-preset-file-header">
              <h2>{{ t('apexQuickPreset.bindingOptimizationsLabel') }}</h2>
              <span class="quick-preset-file-target">settings.cfg</span>
            </header>
            <div class="quick-preset-number-setting">
              <div
                class="quick-preset-number-setting-row game-page-row-tip-host"
                :title="game_setting_hover('mouseSensitivity')"
                @contextmenu.prevent="show_game_setting_tip('mouseSensitivity')"
              >
                <div class="quick-preset-number-setting-label">
                  <v-checkbox
                    v-model="enable_mouse_sensitivity"
                    :label="t('apexQuickPreset.mouseSensitivity')"
                    density="compact"
                    hide-details
                    color="primary"
                    class="quick-preset-section-checkbox"
                  />
                  <span class="quick-preset-range">{{ t('apexQuickPreset.mouseSensitivityRange', {min: QUICK_PRESET_MOUSE_SENSITIVITY_MIN, max: QUICK_PRESET_MOUSE_SENSITIVITY_MAX}) }}</span>
                </div>
                <div class="quick-preset-number-setting-control">
                  <ApexNumberInput
                    :model-value="mouse_sensitivity"
                    :min="QUICK_PRESET_MOUSE_SENSITIVITY_MIN"
                    :max="QUICK_PRESET_MOUSE_SENSITIVITY_MAX"
                    :step="QUICK_PRESET_MOUSE_SENSITIVITY_STEP"
                    drag-adjustable
                    :aria-label="t('apexQuickPreset.mouseSensitivity')"
                    @update:model-value="update_mouse_sensitivity"
                  />
                <v-btn
                  icon="mdi-information-variant"
                  density="compact"
                  variant="text"
                  class="mx-compact-icon-button game-page-row-tip-button"
                  :title="t('apexQuickPreset.mouseSensitivityHint')"
                  :aria-label="t('apexGameSettings.openTip', {setting: t('apexQuickPreset.mouseSensitivity')})"
                  @click.stop="show_game_setting_tip('mouseSensitivity')"
                />
                </div>
              </div>
            </div>
            <div class="preset-binding-details">
              <div
                v-for="binding in quickPresetBindingToggles"
                :key="binding.key"
                class="preset-binding-row"
              >
                <v-checkbox
                  v-model="game_setting_options[binding.key]"
                  :label="t(binding.actionLabel)"
                  density="compact"
                  hide-details
                  color="primary"
                  class="compact-checkbox preset-binding-checkbox"
                />
                <kbd
                  :class="{
                    'preset-binding-row--disabled': !game_setting_options[binding.key],
                  }"
                >{{ t(binding.inputLabel) }}</kbd>
              </div>
            </div>
            <p class="preset-binding-replacement-hint">
              {{ t('apexQuickPreset.bindingReplacementHint') }}
            </p>
            <p v-if="binding_settings_missing" class="preset-binding-missing-hint">
              {{ t('apexQuickPreset.bindingSettingsMissing') }}
            </p>
          </section>
        </template>
      </main>

      <footer class="quick-preset-footer">
        <v-btn
          class="quick-preset-action quick-preset-select-all"
          variant="text"
          prepend-icon="mdi-check-all"
          :disabled="display_loading || config_refreshing || is_apply_running || apex_store.quick_preset_applying"
          @click="select_all_options"
        >{{ t('apexQuickPreset.selectAll') }}</v-btn>
        <v-btn
          class="quick-preset-action quick-preset-refresh"
          variant="text"
          icon="mdi-refresh"
          :title="t('common.refresh')"
          :aria-label="t('common.refresh')"
          :loading="config_refreshing"
          :disabled="!isTauriRuntime || display_loading || is_apply_running || apex_store.quick_preset_applying"
          @click="refresh_config()"
        />
        <v-tooltip v-if="will_lock_readonly" location="top" max-width="320">
          <template #activator="{ props }">
            <v-icon
              v-bind="props"
              class="quick-preset-readonly-warning"
              icon="mdi-alert-circle"
              color="error"
              size="20"
              tabindex="0"
              role="img"
              :aria-label="t('apexQuickPreset.readonlyWarningTitle')"
            />
          </template>
          <div class="quick-preset-readonly-tip">
            <strong>{{ t('apexQuickPreset.readonlyWarningTitle') }}</strong>
            <span>{{ t('apexQuickPreset.readonlyWarning') }}</span>
          </div>
        </v-tooltip>
        <v-btn
          class="quick-preset-action"
          variant="text"
          prepend-icon="mdi-close"
          :disabled="apex_store.quick_preset_applying"
          @click="on_close"
        >{{ t('common.cancel') }}</v-btn>
        <v-btn
          class="quick-preset-action"
          color="primary"
          variant="flat"
          prepend-icon="mdi-check"
          :loading="apex_store.quick_preset_applying || is_apply_running"
          :disabled="!isTauriRuntime || display_loading || config_refreshing || !local_display || apex_store.is_video_config_saving"
          @click="apply_check"
        >
          {{ t('apex.apply') }}
        </v-btn>
      </footer>
    </section>
  </div>

  <GameTipDialog v-model="apex_store.tip_dialog">
    <component
      :is="apex_store.tip_view"
      v-bind="apex_store.tip_props"
      class="not_select"
      @contextmenu.prevent="apex_store.closeTip()"
    />
  </GameTipDialog>

  <CloseRunningProcessesDialog
    v-model="dialog"
    :processes="close_processes"
    :loading="is_thoroughly_kill"
    :steam-user="close_steam_apply_user"
    @force-close="force_close_launcher"
    @cancel="cancel"
  />
</template>

<style scoped>
.quick-preset-shell--window {
  height: 100%;
}

.quick-preset-workbench {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  color: rgba(var(--v-theme-on-surface), 0.9);
  background: var(--app-layer-raised);
  letter-spacing: 0;
}

.quick-preset-progress {
  flex: 0 0 auto;
}

.quick-preset-state-alert {
  flex: 0 0 auto;
  margin: 0 !important;
  border-radius: 0 !important;
  border-bottom: 1px solid var(--app-border);
  font-size: 11px;
  line-height: 1.5;
}

.quick-preset-inline-action.v-btn {
  min-height: var(--app-control-height-compact) !important;
  height: var(--app-control-height-compact) !important;
  padding-inline: 8px !important;
  border-radius: var(--app-radius-sm) !important;
  letter-spacing: 0;
  text-transform: none;
}

.quick-preset-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

.quick-preset-section {
  min-width: 0;
  padding: 12px 14px;
}

.quick-preset-section + .quick-preset-section {
  border-top: 1px solid var(--app-border);
}

.quick-preset-overview-section {
  position: sticky;
  z-index: 2;
  top: 0;
  padding-block: 8px;
  border-bottom: 1px solid var(--app-border);
  background: var(--app-layer-raised);
}

.quick-preset-section__header {
  display: flex;
  align-items: center;
  min-width: 0;
  margin-bottom: 8px;
}

.quick-preset-file-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
}

.quick-preset-file-target {
  min-width: 0;
  color: rgba(var(--v-theme-on-surface), 0.52);
  font-family: monospace;
  font-size: 11px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

/* “应用到所有用户”放在目标账户菜单底部。 */
.quick-preset-all-accounts-row {
  margin-top: 4px;
  padding: 2px 8px 0;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.quick-preset-all-accounts-badge {
  flex: 0 0 auto;
  margin-left: 6px;
  padding: 0 5px;
  border: 1px solid rgba(var(--v-theme-primary), 0.5);
  border-radius: var(--app-radius-sm);
  color: rgb(var(--v-theme-primary));
  font-size: 11px;
  line-height: 16px;
}

.info-val.is-account .quick-preset-account-trigger.v-btn {
  flex: 0 1 auto;
  min-width: 0;
}

.quick-preset-readonly-warning {
  flex: 0 0 auto;
  margin-right: 2px;
  cursor: help;
  outline: none;
}

.quick-preset-readonly-warning:focus-visible {
  border-radius: 50%;
  box-shadow: 0 0 0 2px rgba(var(--v-theme-error), 0.45);
}

.quick-preset-readonly-tip {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  line-height: 1.5;
}

.quick-preset-all-accounts :deep(.v-label) {
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.quick-preset-account-trigger.v-btn {
  min-height: var(--app-control-height-compact) !important;
  height: var(--app-control-height-compact) !important;
  max-width: 100%;
  /* 负外边距抵消按钮内边距，让头像左缘与上方“目标账户”对齐。 */
  margin-left: -4px;
  padding: 0 6px 0 4px !important;
  border-radius: var(--app-radius-sm) !important;
  color: inherit;
  font-size: inherit;
  font-weight: 600;
  letter-spacing: 0;
  text-transform: none;
}

.quick-preset-account-avatar {
  flex: 0 0 auto;
  margin-right: 6px;
}

.quick-preset-account-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quick-preset-section h2 {
  margin: 0;
  color: rgba(var(--v-theme-on-surface), 0.86);
  font-size: 13px;
  font-weight: 650;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.quick-preset-section--collapsible {
  padding: 0;
}

.quick-preset-section__toggle {
  min-height: 44px;
  padding: 6px 14px;
}

.quick-preset-section-checkbox {
  width: 100%;
}

.quick-preset-file-header .quick-preset-section-checkbox {
  flex: 1 1 200px;
  width: auto;
  min-width: 0;
}

.quick-preset-section-checkbox :deep(.v-selection-control) {
  min-height: var(--app-control-height-compact);
}

.quick-preset-section-checkbox :deep(.v-label) {
  color: rgba(var(--v-theme-on-surface), 0.84);
  font-size: 13px;
  font-weight: 650;
  line-height: 1.4;
  white-space: normal;
  overflow-wrap: anywhere;
}

.quick-preset-section__body {
  min-width: 0;
  overflow: hidden;
}

.quick-preset-expand-content {
  min-width: 0;
  padding: 0 14px 8px;
}

.quick-preset-fps-settings,
.quick-preset-number-setting,
.quick-preset-graphics-body {
  min-width: 0;
  overflow: hidden;
}

.quick-preset-graphics-body .quick-preset-expand-content {
  padding-inline: 14px;
  padding-bottom: 10px;
}

.quick-preset-number-setting {
  overflow-x: auto;
}

.quick-preset-number-setting-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 140px);
  align-items: center;
  width: min(100%, 480px);
  min-width: 0;
  min-height: var(--app-control-height-compact);
  column-gap: 12px;
  white-space: nowrap;
}

.quick-preset-number-setting-label,
.quick-preset-number-setting-control {
  display: flex;
  min-width: 0;
  align-items: center;
}

.quick-preset-number-setting-label {
  gap: 8px;
}

.quick-preset-number-setting-control {
  gap: 4px;
}

.quick-preset-number-setting-row .quick-preset-section-checkbox {
  flex: 0 0 auto;
  width: auto;
}

.quick-preset-number-setting-row .quick-preset-section-checkbox :deep(.v-label) {
  color: rgba(var(--v-theme-on-surface), 0.84);
  font-size: 12px;
  font-weight: 400;
  line-height: 1.4;
  white-space: nowrap;
}

.quick-preset-number-setting-row .quick-preset-hint {
  min-width: max-content;
  flex: 0 0 auto;
}

.quick-preset-graphics-toggle {
  margin-bottom: 4px;
}

.quick-preset-subsection-label {
  color: rgba(var(--v-theme-on-surface), 0.58);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
}

.quick-preset-subsection-heading {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.info-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) repeat(3, minmax(0, 1fr));
  align-items: stretch;
  margin: 0;
}

/* 每格固定为“小标题 + 一行值”，值行统一为紧凑控件高度，账户按钮与纯文本对齐。 */
.info-item {
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  padding: 0 14px;
  border-left: 1px solid var(--app-border);
}

.info-item:first-child {
  padding-left: 0;
  border-left: 0;
}

.info-key {
  color: rgba(var(--v-theme-on-surface), 0.5);
  font-size: 10px;
  line-height: 1.4;
}

.info-val {
  display: flex;
  align-items: center;
  min-height: var(--app-control-height-compact);
  margin: 0;
  min-width: 0;
  color: rgba(var(--v-theme-on-surface), 0.86);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.quick-preset-field-row {
  display: flex;
  align-items: center;
  min-width: 0;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-preset-unit,
.quick-preset-range,
.quick-preset-hint {
  font-size: 11px;
  line-height: 1.45;
}

.quick-preset-unit {
  color: rgba(var(--v-theme-on-surface), 0.75);
  font-weight: 650;
}

.quick-preset-range,
.quick-preset-hint {
  color: rgba(var(--v-theme-on-surface), 0.52);
}

.quick-preset-hint {
  min-width: min(100%, 220px);
  flex: 1 1 220px;
}

.apex-parameter-toggle {
  min-width: 0;
  max-width: 100%;
}

.quick-preset-segment-scroll {
  flex: 0 1 auto;
  max-width: 100%;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-color: rgba(var(--v-theme-on-surface), 0.22) transparent;
  scrollbar-width: thin;
}

.quick-preset-setting-line {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 12px;
}

/* 比例预设较多：按钮组独占一行完整显示，自定义输入与分辨率预览放到下一行。 */
.quick-preset-aspect-line {
  flex-wrap: wrap;
  row-gap: 8px;
}

.quick-preset-aspect-line > .quick-preset-segment-scroll {
  flex-basis: 100%;
}

.quick-preset-inline-summary {
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  color: rgba(var(--v-theme-on-surface), 0.58);
  font-size: 11px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quick-preset-segment-scroll::-webkit-scrollbar {
  height: 4px;
}

.quick-preset-segment-scroll::-webkit-scrollbar-thumb {
  border-radius: 2px;
  background: rgba(var(--v-theme-on-surface), 0.22);
}

.quick-preset-segment-scroll > .apex-parameter-toggle {
  width: max-content;
  min-width: max-content;
  max-width: none;
  flex-wrap: nowrap !important;
}

.aspect-preset-toggle :deep(.v-btn),
.graphics-preset-toggle :deep(.v-btn) {
  min-width: max-content;
  flex: 0 0 auto;
  white-space: nowrap;
}

.compact-checkbox {
  flex: 1 1 auto;
  min-width: 0;
}

.compact-checkbox :deep(.v-selection-control) {
  min-height: var(--app-control-height-compact);
}

.compact-checkbox :deep(.v-label) {
  min-width: 0;
  font-size: 12px;
  line-height: 1.4;
  white-space: normal;
  overflow-wrap: anywhere;
}

.option-tip-wrap {
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 34px;
  /* Keep option checkboxes on the same 14px section content baseline as
   * section toggles and compact settings rows. Vuetify owns the checkbox
   * icon's internal 28px control box; this wrapper must not add an offset. */
  padding-left: 0;
  border-top: 1px solid var(--app-border);
  cursor: default;
  transition: background-color var(--app-motion-fast) var(--app-ease-standard);
}

.quick-preset-option-list .option-tip-wrap:first-child {
  border-top: 0;
}

.quick-preset-option-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 24px;
}

.quick-preset-option-grid .option-tip-wrap:nth-child(2) {
  border-top: 0;
}

.preset-binding-checkbox {
  width: 100%;
}

.preset-binding-details {
  display: grid;
  width: min(100%, 480px);
  min-width: 0;
  gap: 4px;
  /* Match the shared section content baseline used by option-tip-wrap. */
  padding-left: 0;
  transition: opacity var(--app-motion-fast) var(--app-ease-standard);
}

.preset-binding-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 140px);
  align-items: center;
  min-width: 0;
  column-gap: 12px;
  transition: opacity var(--app-motion-fast) var(--app-ease-standard);
}

.preset-binding-row kbd.preset-binding-row--disabled {
  opacity: 0.5;
}

.preset-binding-row kbd {
  min-width: 0;
  color: rgba(var(--v-theme-on-surface), 0.76);
  font-family: inherit;
  font-size: 10px;
  font-weight: 650;
  line-height: 1.45;
  text-align: left;
  overflow-wrap: anywhere;
}

.preset-binding-replacement-hint {
  margin: 4px 0 0;
  color: rgba(var(--v-theme-on-surface), 0.5);
  font-size: 10.5px;
  line-height: 1.45;
}

.preset-binding-missing-hint {
  margin: 4px 0 0;
  color: rgb(var(--v-theme-warning));
  font-size: 10.5px;
  line-height: 1.45;
}

.quick-preset-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex: 0 0 auto;
  min-height: 56px;
  gap: 6px;
  padding: 9px 14px;
  border-top: 1px solid var(--app-border);
  background: rgba(var(--v-theme-on-surface), 0.02);
}

.quick-preset-action.v-btn {
  min-height: var(--app-control-height-action) !important;
  height: var(--app-control-height-action) !important;
  padding-inline: 11px !important;
  border-radius: var(--app-radius-sm) !important;
  letter-spacing: 0;
  text-transform: none;
}

.quick-preset-select-all {
  flex: 0 0 auto;
}

.quick-preset-refresh.v-btn {
  width: var(--app-control-height-action) !important;
  min-width: var(--app-control-height-action) !important;
  padding-inline: 0 !important;
  margin-right: auto;
}

.quick-preset-dialog.v-card {
  border-radius: var(--app-radius-md);
}

.quick-preset-dialog :deep(.v-card-title) {
  font-size: 15px;
  font-weight: 680;
  line-height: 1.4;
}

.quick-preset-dialog :deep(.v-card-text) {
  font-size: 12px;
  line-height: 1.55;
}

@media (hover: hover) {
  .option-tip-wrap:hover {
    background: var(--app-hover);
  }
}

@media (max-width: 680px) {
  .info-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .info-item:nth-child(odd) {
    padding-left: 0;
    border-left: 0;
  }

  .info-item:nth-child(n + 3) {
    margin-top: 7px;
    padding-top: 7px;
    border-top: 1px solid var(--app-border);
  }

  .quick-preset-option-grid {
    grid-template-columns: 1fr;
  }

  .quick-preset-option-grid .option-tip-wrap:nth-child(2) {
    border-top: 1px solid var(--app-border);
  }
}

@media (max-width: 480px) {
  .quick-preset-section,
  .quick-preset-section__toggle {
    padding-inline: 12px;
  }

  .quick-preset-section__body {
    padding-inline: 0;
  }

  .quick-preset-expand-content,
  .quick-preset-graphics-body .quick-preset-expand-content {
    padding-inline: 12px;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }

  .info-item,
  .info-item:nth-child(odd) {
    padding: 7px 0;
    border-top: 1px solid var(--app-border);
    border-left: 0;
  }

  .info-item:first-child {
    padding-top: 0;
    border-top: 0;
  }

  .quick-preset-footer {
    align-items: stretch;
    flex-direction: column;
  }

  .quick-preset-footer .v-btn {
    width: 100%;
  }

  .quick-preset-select-all {
    margin-right: 0;
  }

  .quick-preset-refresh.v-btn {
    width: 100% !important;
    margin-right: 0;
  }
}
</style>
