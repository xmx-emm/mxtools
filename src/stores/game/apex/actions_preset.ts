import {useToast} from 'vue-toastification';
import {
  ASPECT_LETTERBOX_MIN_DEFAULT,
  clampQuickPresetMouseSensitivity,
  findGraphicsQualityPreset,
  QUICK_PRESET_AIM_MOUSE_RIGHT_KEY,
  QUICK_PRESET_FORWARD_WHEEL_UP_KEY,
  QUICK_PRESET_JUMP_WHEEL_DOWN_KEY,
  quickPresetGameSettingToggles,
} from '@/data/presets/apex_quick_preset.ts';
import type {ApexQuickPresetSelection, PrimaryDisplayInfo} from '@/types/apex_quick_preset.ts';
import type {ApexBinding} from '@/types/apex_game_settings.ts';
import {
  applyQuickPresetLaunchOptions,
  clampFpsCap,
  applyQuickPresetVideoOptions,
  buildVideoResolutionValues,
  quickPresetVideoValueMismatches,
  uncheckedQuickPresetVideoKeys,
  resolveGameResolution,
} from '@/utils/game/apex_quick_preset.ts';
import {
  ensureOptionInSelection,
  removeOptionFromSelection,
} from '@/utils/game/apex_store_helpers.ts';
import type {ApexStoreThis} from './types.ts';
import {
  createApexHistoryTransactionId,
  toApexLauncherRef,
} from '@/utils/game/apex_history.ts';
import {normalizeVideoConfigMap} from '@/utils/game/apex_store_helpers.ts';
import {apexIsRunning, mutateApexConfig} from '@/ipc/commands.ts';
import {emitApexConfigChanged} from '@/utils/game/apex_config_events.ts';
import {isApexVideoConfigInitialized} from '@/utils/game/apex_video_config.ts';
import {
  adoptApexGameSettingsReport,
  buildApexGameSettingsMutation,
} from './actions_settings.ts';

const ensure_option_in_selection = ensureOptionInSelection;
const remove_option_from_selection = removeOptionFromSelection;

function sameBindingCommand(actual: string, expected: string): boolean {
  return actual.toLowerCase() === expected.toLowerCase();
}

function sameBindingAction(left: ApexBinding, right: ApexBinding): boolean {
  return sameBindingCommand(left.command, right.command)
    && (left.heldCommand ?? '').toLowerCase() === (right.heldCommand ?? '').toLowerCase();
}

type PresetBindingTarget = {
  templateId?: string;
  binding?: ApexBinding;
  command: '+zoom' | '+forward' | '+jump';
  input: 'MOUSE2' | 'MWHEELUP' | 'MWHEELDOWN';
  context: 0 | 1;
};

function clearBinding(store: ApexStoreThis, binding: ApexBinding) {
  if (!binding.editable) {
    throw new Error(`apex.gameSettings.errors.bindingConflict: ${binding.input}`);
  }
  store.set_game_binding_slot(
    binding.templateId ?? binding.id,
    binding.id,
    '',
    binding.context === 1 ? 1 : 0,
  );
}

function resolvePresetAimBinding(store: ApexStoreThis): {
  binding?: ApexBinding;
  command: '+zoom';
  context: 0 | 1;
} {
  const candidates = store.game_settings_bindings.filter(binding => (
    binding.editable && sameBindingCommand(binding.command, '+zoom')
  ));
  const mouseAim = candidates.find(binding => binding.input.toUpperCase() === 'MOUSE2');
  if (mouseAim) {
    return {
      binding: mouseAim,
      command: '+zoom',
      context: mouseAim.context === 1 ? 1 : 0,
    };
  }

  const binding = candidates.find(candidate => !candidate.heldCommand) ?? candidates[0];
  if (!binding) return {command: '+zoom', context: 0};
  const sameAction = candidates.filter(candidate => sameBindingAction(candidate, binding));
  const contexts = new Set(sameAction.filter(candidate => candidate.input).map(candidate => candidate.context));
  if (!contexts.has(1)) return {binding, command: '+zoom', context: 1};
  if (!contexts.has(0)) return {binding, command: '+zoom', context: 0};
  return {
    binding,
    command: '+zoom',
    context: binding.context === 1 ? 1 : 0,
  };
}

function resolvePresetActionBinding(
  store: ApexStoreThis,
  command: '+forward' | '+jump',
): ApexBinding | undefined {
  const candidates = store.game_settings_bindings.filter(binding => (
    binding.editable && sameBindingCommand(binding.command, command)
  ));
  return candidates.find(candidate => !candidate.heldCommand) ?? candidates[0];
}

function bindingMatchesTarget(binding: ApexBinding, target: PresetBindingTarget): boolean {
  if (target.binding) return sameBindingAction(binding, target.binding);
  return sameBindingCommand(binding.command, target.command) && !binding.heldCommand;
}

function createPresetBinding(store: ApexStoreThis, target: PresetBindingTarget) {
  if (target.templateId) {
    store.set_game_binding_slot(target.templateId, null, target.input, target.context);
    return;
  }
  const sequence = ++store.game_settings_binding_draft_sequence;
  store.game_settings_bindings.push({
    id: `binding:quick-preset:${sequence}`,
    input: target.input,
    command: target.command,
    context: target.context,
    heldCommand: null,
    editable: true,
    occurrence: sequence,
    createCommand: target.command,
  });
}

function replacePresetBindings(
  store: ApexStoreThis,
  targets: readonly PresetBindingTarget[],
) {
  const wantedInputs = new Set(targets.map(target => target.input));

  // Phase 1: remove every occupied physical key and every stale copy of the
  // target action/context. The backend then validates only the clean final set.
  for (const binding of [...store.game_settings_bindings]) {
    const occupiesInput = Boolean(binding.input)
      && wantedInputs.has(binding.input.toUpperCase() as PresetBindingTarget['input']);
    const occupiesTargetSlot = targets.some(target => (
      bindingMatchesTarget(binding, target)
      && binding.context === target.context
    ));
    if (!occupiesInput && !occupiesTargetSlot) continue;
    clearBinding(store, binding);
  }

  // Phase 2: create each desired slot from its original on-disk template.
  for (const target of targets) {
    createPresetBinding(store, target);
  }
}

function selectedPresetBindingTargets(
  store: ApexStoreThis,
  enabledOptions: Record<string, boolean>,
): PresetBindingTarget[] {
  const targets: PresetBindingTarget[] = [];
  if (enabledOptions[QUICK_PRESET_AIM_MOUSE_RIGHT_KEY]) {
    const aim = resolvePresetAimBinding(store);
    targets.push({
      templateId: aim.binding?.templateId ?? aim.binding?.id,
      binding: aim.binding,
      command: aim.command,
      input: 'MOUSE2',
      context: aim.context,
    });
  }
  if (enabledOptions[QUICK_PRESET_FORWARD_WHEEL_UP_KEY]) {
    const binding = resolvePresetActionBinding(store, '+forward');
    targets.push({
      templateId: binding?.templateId ?? binding?.id,
      binding,
      command: '+forward',
      input: 'MWHEELUP',
      context: 1,
    });
  }
  if (enabledOptions[QUICK_PRESET_JUMP_WHEEL_DOWN_KEY]) {
    const binding = resolvePresetActionBinding(store, '+jump');
    targets.push({
      templateId: binding?.templateId ?? binding?.id,
      binding,
      command: '+jump',
      input: 'MWHEELDOWN',
      context: 1,
    });
  }
  return targets;
}

function prepareQuickPresetGameSettings(
  store: ApexStoreThis,
  enabledOptions: Record<string, boolean>,
) {
  for (const [id, key, value] of quickPresetGameSettingToggles) {
    if (enabledOptions[id]) {
      store.set_game_setting_value('profile', key, value);
    }
  }

  const targets = selectedPresetBindingTargets(store, enabledOptions);
  if (!targets.length) return;
  replacePresetBindings(store, targets);
}

export const apexPresetActions = {
  open_quick_preset_window(this: ApexStoreThis) {
    void import('@/utils/windows.ts')
      .then(({openApexQuickPresetWindow}) => (
        openApexQuickPresetWindow(this.launcher_selection_key)
      ))
      .catch((error) => console.warn('open apex quick preset failed', error));
  },


  set_quick_preset_display(this: ApexStoreThis, info: PrimaryDisplayInfo | null) {
    this.quick_preset_display = info;
  },

  /** 将快速预设选项写入内存状态(启动项 + 视频配置)，不落盘 */
  prepare_quick_preset(this: ApexStoreThis, screen: PrimaryDisplayInfo, selection: ApexQuickPresetSelection) {
    const videoKeys = new Set<string>();
    const setVideoValue = (key: string, value: string) => {
      videoKeys.add(key);
      this.set_video_config_value(key, value);
    };
    // settings.cfg 缺失/不完整时不再阻塞:后端会从内置默认模板初始化完整键位再应用
    const fpsCap = clampFpsCap(selection.fpsCap);
    this.fps = fpsCap;
    this.lobby_max_fps = fpsCap;

    if (selection.enableResolutionPreset) {
      const { width, height } = resolveGameResolution(
        screen,
        selection.aspectValue,
        selection.lockAxis,
      );
      this.width = width;
      this.height = height;
      this.mat_letterbox_aspect_min = ASPECT_LETTERBOX_MIN_DEFAULT;
      this.mat_letterbox_aspect_goal = selection.aspectValue;
      ensure_option_in_selection(this.options_selection, 'forced_resolution');
      ensure_option_in_selection(this.options_selection, 'letterbox_aspect');
      for (const [key, value] of Object.entries(buildVideoResolutionValues(width, height))) {
        setVideoValue(key, value);
      }
    }

    ensure_option_in_selection(this.options_selection, 'fps');
    ensure_option_in_selection(this.options_selection, 'lobby_max_fps');
    applyQuickPresetLaunchOptions(this.options_selection, selection.launchOptions);

    if (selection.enableSimplifiedReticle) {
      ensure_option_in_selection(this.options_selection, 'reticle_color');
    } else {
      remove_option_from_selection(this.options_selection, 'reticle_color');
    }
    this.settings_config['fps'] = '+fps_max X';

    const skip_video_keys = uncheckedQuickPresetVideoKeys(selection.videoOptions);

    if (selection.enableGraphicsPreset) {
      const gfx = findGraphicsQualityPreset(selection.graphicsPresetId);
      if (!gfx) {
        throw new Error('GRAPHICS_PRESET_NOT_FOUND');
      }
      for (const [key, value] of Object.entries(gfx.values)) {
        if (skip_video_keys.has(key)) continue;
        setVideoValue(key, value);
      }
    }
    applyQuickPresetVideoOptions(
      setVideoValue,
      selection.videoOptions,
    );
    if (selection.mouseSensitivity != null) {
      this.set_game_setting_value(
        'settings',
        'mouse_sensitivity',
        String(clampQuickPresetMouseSensitivity(selection.mouseSensitivity)),
      );
    }
    prepareQuickPresetGameSettings(this, selection.gameSettingOptions);
    this.quick_preset_video_keys = [...videoKeys];
  },

  /**
   * 快速预设联合应用：先确保配置已加载，再写启动项与 videoconfig。
   * 调用方需自行处理 Steam/EA 运行中的提示。
   */
  /** 落盘前从磁盘重读启动项、画面与键位(避免重置/外部修改后内存状态过期) */
  async ensure_configs_loaded_for_preset(this: ApexStoreThis): Promise<void> {
    const key = this.launcher_selection_key;
    if (!key) {
      throw new Error('LAUNCH_OPTIONS_LOAD_FAILED');
    }
    await this.load_launch_data({force: true});
    if (this.launch_loaded_for_key !== key || this.launch_load_status !== 'ready') {
      throw new Error('LAUNCH_OPTIONS_LOAD_FAILED');
    }
    await this.load_apex_video_config({silent: true, force: true});
    if (this.video_config_load_status !== 'ready') {
      throw new Error('apex.videoConfigLoadFailed');
    }
    await this.load_apex_game_settings({silent: true, force: true, discardLocal: true});
    if (this.game_settings_load_status !== 'ready' || !this.game_settings_report) {
      throw new Error('apex.gameSettings.errors.readFailed');
    }
    if (this.launcher_selection_key !== key) throw new Error('LAUNCH_OPTIONS_LOAD_FAILED');
  },

  /** 快速预设落盘(调用前须 ensure_configs_loaded + prepare_quick_preset) */
  async apply_quick_preset_persist(this: ApexStoreThis): Promise<boolean> {
    if (this.quick_preset_applying) return false;
    const toast = useToast();
    const transactionId = createApexHistoryTransactionId();
    const accountKey = this.launcher_selection_key;
    let committed: Awaited<ReturnType<typeof mutateApexConfig>> | undefined;
    let completed = false;
    this.quick_preset_applying = true;
    try {
      if (!await this.check_miles_language()) {
        toast.error('toast.milesLanguageNotFound');
        return false;
      }

      const apexRunning = await apexIsRunning();
      if (apexRunning) {
        toast.error('apex.apexRunningVideoConfig');
        return false;
      }

      const account = this.active_apex_account;
      if (!account) throw new Error('NO_LAUNCHER_ACCOUNT');
      if (this.launcher_selection_key !== accountKey) throw new Error('apexQuickPreset.accountUnavailable');
      const gameSettingsMutation = buildApexGameSettingsMutation(this);
      const gameSettings = gameSettingsMutation
        && (Object.keys(gameSettingsMutation.settingsUpdates).length
          || Object.keys(gameSettingsMutation.profileUpdates).length
          || gameSettingsMutation.bindingMutations.length)
        ? gameSettingsMutation
        : null;
      const videoUpdates = Object.fromEntries(Object.entries(this.build_video_config_updates())
        .filter(([key]) => this.quick_preset_video_keys === null || this.quick_preset_video_keys.includes(key)));
      if (Object.keys(videoUpdates).length && !isApexVideoConfigInitialized(this.original_video_config)) {
        throw new Error('apex.videoConfigNeedsGeneration');
      }
      // 后端原样回写请求中的启动项，以发送值作为已保存基准。
      const launchOptions = this.launch_options;
      const result = await mutateApexConfig({request: {
        source: 'quickPreset',
        transactionId,
        launcher: toApexLauncherRef(account),
        launchOptions,
        videoUpdates,
        gameSettings,
      }});
      committed = result;
      if (this.launcher_selection_key === accountKey) {
        this.original_launch_options = launchOptions;
        this.launch_loaded_for_key = accountKey;
        this.launch_load_status = 'ready';
      }
      if (result.videoConfig) {
        const values = normalizeVideoConfigMap(result.videoConfig);
        this.video_config_values = {...values};
        this.original_video_config = {...values};
        this.video_config_loaded = true;
        this.video_config_loaded_key = 'machine';
        this.video_config_load_status = 'ready';
      } else {
        this.original_video_config = {...this.video_config_values};
      }
      if (result.gameSettingsReport) {
        adoptApexGameSettingsReport(this, result.gameSettingsReport);
      }
      const mismatches = quickPresetVideoValueMismatches(
        normalizeVideoConfigMap(result.videoConfig ?? {}), videoUpdates,
      );
      if (mismatches.length) {
        if (!result.videoConfig) {
          this.video_config_loaded = false;
          this.video_config_load_status = 'error';
        }
        throw new Error(`apexQuickPreset.videoVerificationFailed: ${mismatches.join(', ')}`);
      }
      // Same rule as the video config page: only values the in-game menu cannot
      // express are reverted by Apex on start, so only a final config holding
      // them needs the read-only lock. Resolution and aspect ratio are re-forced
      // by the launch options on every start, so any other config stays (or is
      // made) writable and in-game quality, brightness and volume edits persist.
      if (this.has_out_of_preset_selection) {
        if (!isApexVideoConfigInitialized(this.original_video_config)) {
          throw new Error('apex.videoConfigNeedsGeneration');
        }
        if (!await this.set_videoconfig_readonly(true)) {
          throw new Error('apexQuickPreset.videoProtectionFailed');
        }
      } else {
        await this.load_videoconfig_readonly();
        if (this.is_videoconfig_readonly && !await this.set_videoconfig_readonly(false)) {
          throw new Error('apexQuickPreset.videoUnlockFailed');
        }
      }
      completed = true;
      return true;
    } catch (err) {
      console.warn('apply_quick_preset_persist failed', err);
      const detail = (err instanceof Error ? err.message : String(err ?? '')).trim();
      toast.error(
        detail ? `apexQuickPreset.applyError\n${detail}` : 'apexQuickPreset.applyError',
        {timeout: 8000},
      );
      return false;
    } finally {
      if (committed) {
        await emitApexConfigChanged(committed.changedScopes,
          completed ? {notification: 'quickPresetApplied'} : undefined,
        ).catch(error => console.warn('notify Apex config change failed', error));
      }
      this.quick_preset_applying = false;
    }
  },
};
