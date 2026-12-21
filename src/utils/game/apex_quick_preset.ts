import ApexLaunchOptionsConfig from '@/data/apex_launch_options_config.ts';
import {
  aspectResolutionTable,
  ASPECT_LETTERBOX_MIN_DEFAULT,
  closestAspectPresetValue,
  findAspectPresetByValue,
  formatAspectRatio,
  normalizeCustomAspectValue,
  FPS_CAP_MAX,
  FPS_CAP_MIN,
  findGraphicsQualityPreset,
  graphicsQualityPresets,
  QUICK_PRESET_AIM_MOUSE_RIGHT_KEY,
  QUICK_PRESET_FORWARD_WHEEL_UP_KEY,
  QUICK_PRESET_JUMP_WHEEL_DOWN_KEY,
  quickPresetGameSettingToggles,
  quickPresetLaunchOptionToggles,
  quickPresetVideoConfigToggles,
} from '@/data/presets/apex_quick_preset.ts';
import type {
  ApexQuickPresetLaunchOptionToggle,
  ApexQuickPresetSelection,
  PrimaryDisplayInfo,
  ResolutionLockAxis,
} from '@/types/apex_quick_preset.ts';
import {isSteamLaunchOptionsImpl, type SteamLaunchOptionsImpl} from '@/types/steam.ts';
import type {ApexBinding} from '@/types/apex_game_settings.ts';
import type {ApexLaunchBuildInput} from '@/utils/game/apex_launch_build.ts';
import {isApexVideoConfigInitialized} from '@/utils/game/apex_video_config.ts';

export function screenKey(width: number, height: number): string {
  return `${width}x${height}`;
}

export function clampFpsCap(fps: number): number {
  const n = Math.round(Number(fps));
  if (!Number.isFinite(n)) return FPS_CAP_MIN;
  return Math.min(Math.max(FPS_CAP_MIN, n), FPS_CAP_MAX);
}

export function defaultFpsCap(maxRefresh: number): number {
  return clampFpsCap(maxRefresh);
}

/** 屏幕原生比例与预设匹配的容差 */
export const ASPECT_SCREEN_MATCH_EPS = 0.02;

export function isAspectMatchingScreen(
  aspectValue: number,
  screenAspect: number,
  eps = ASPECT_SCREEN_MATCH_EPS,
): boolean {
  return Math.abs(aspectValue - screenAspect) <= eps;
}

/** 屏幕比例命中预设时才返回对应值,否则 null */
export function matchScreenAspectPresetValue(
  screenAspect: number,
  eps = ASPECT_SCREEN_MATCH_EPS,
): number | null {
  const closest = closestAspectPresetValue(screenAspect);
  if (closest == null) return null;
  return isAspectMatchingScreen(closest, screenAspect, eps) ? closest : null;
}

/**
 * 打开快速预设时初始比例: 已有 letterbox 设置取最近预设;
 * 否则按屏幕比例匹配,屏幕无对应预设则不选.
 */
export function resolveQuickPresetInitialAspectValue(
  hasLetterboxAspect: boolean,
  configuredAspect: number,
  screenAspect: number,
): number | null {
  if (hasLetterboxAspect) {
    // 预设值或合法的自定义比例原样保留，只有越界值才贴靠最近的预设。
    return findAspectPresetByValue(configuredAspect)?.aspectValue
      ?? normalizeCustomAspectValue(configuredAspect)
      ?? closestAspectPresetValue(configuredAspect);
  }
  return matchScreenAspectPresetValue(screenAspect);
}

export interface ComputedResolution {
  width: number;
  height: number;
  fromTable: boolean;
}

/** 按比例算出的那一边取整到的像素步长，避免出现 2048 这类个位非零的分辨率。 */
export const RESOLUTION_ROUNDING_STEP = 10;

function roundToResolutionStep(value: number): number {
  const step = RESOLUTION_ROUNDING_STEP;
  return Math.max(step, Math.round(value / step) * step);
}

/** 查表或按锁宽/锁高计算游戏分辨率；锁定边保持屏幕原生值，计算边四舍五入到 10 的倍数。 */
export function resolveGameResolution(
  screen: PrimaryDisplayInfo,
  aspectValue: number,
  lockAxis: ResolutionLockAxis = 'width',
): ComputedResolution {
  const key = screenKey(screen.width, screen.height);
  const tableEntry = aspectResolutionTable.find((e) => e.aspectValue === aspectValue);
  const fromTable = tableEntry?.screenToGame[key];
  if (fromTable) {
    return { width: fromTable.width, height: fromTable.height, fromTable: true };
  }

  if (lockAxis === 'width') {
    const width = screen.width;
    const height = roundToResolutionStep(width / aspectValue);
    return { width, height, fromTable: false };
  }

  const height = screen.height;
  const width = roundToResolutionStep(height * aspectValue);
  return { width, height, fromTable: false };
}

export const VIDEO_RESOLUTION_KEYS = {
  defaultWidth: 'setting.defaultres',
  defaultHeight: 'setting.defaultresheight',
  lastWidth: 'setting.last_display_width',
  lastHeight: 'setting.last_display_height',
} as const;

/** 将分辨率写入 videoconfig 四处键 */
export function buildVideoResolutionValues(width: number, height: number): Record<string, string> {
  return {
    [VIDEO_RESOLUTION_KEYS.defaultWidth]: String(width),
    [VIDEO_RESOLUTION_KEYS.defaultHeight]: String(height),
    [VIDEO_RESOLUTION_KEYS.lastWidth]: String(width),
    [VIDEO_RESOLUTION_KEYS.lastHeight]: String(height),
  };
}

export function formatAspectRatioLabel(aspectValue: number): string {
  return `${formatAspectRatio(aspectValue)} (${aspectValue.toFixed(4)})`;
}

export function buildQuickPresetPreview(
  screen: PrimaryDisplayInfo,
  selection: Pick<ApexQuickPresetSelection, 'aspectValue' | 'lockAxis'>,
): ComputedResolution {
  return resolveGameResolution(screen, selection.aspectValue, selection.lockAxis);
}

export function findLaunchOptionRef(
  toggle: ApexQuickPresetLaunchOptionToggle,
): SteamLaunchOptionsImpl | undefined {
  for (const row of ApexLaunchOptionsConfig) {
    if (!isSteamLaunchOptionsImpl(row)) continue;
    if (toggle.identifier && row.identifier === toggle.identifier) return row;
    if (toggle.parameter && typeof row.parameter === 'string' && row.parameter === toggle.parameter) {
      return row;
    }
  }
  return undefined;
}

function findLaunchOptionSelectionIndex(
  selection: SteamLaunchOptionsImpl[],
  toggle: ApexQuickPresetLaunchOptionToggle,
): number {
  return selection.findIndex((item) => {
    if (toggle.identifier && item.identifier === toggle.identifier) return true;
    if (
      toggle.parameter
      && typeof item.parameter === 'string'
      && item.parameter === toggle.parameter
    ) {
      return true;
    }
    return false;
  });
}

export function isQuickPresetLaunchOptionSelected(
  selection: SteamLaunchOptionsImpl[],
  toggle: ApexQuickPresetLaunchOptionToggle,
): boolean {
  return findLaunchOptionSelectionIndex(selection, toggle) >= 0;
}

/** 打开对话框时按当前启动项初始化勾选。 */
export function initLaunchOptionsForDialog(
  selection: SteamLaunchOptionsImpl[],
): Record<string, boolean> {
  return Object.fromEntries(
    quickPresetLaunchOptionToggles.map((opt) => [
      opt.key,
      isQuickPresetLaunchOptionSelected(selection, opt),
    ]),
  );
}

export function applyQuickPresetLaunchOptions(
  selection: SteamLaunchOptionsImpl[],
  toggles: Record<string, boolean>,
): void {
  for (const opt of quickPresetLaunchOptionToggles) {
    const enabled = toggles[opt.key] ?? opt.defaultEnabled;
    const idx = findLaunchOptionSelectionIndex(selection, opt);
    if (!enabled) {
      if (idx >= 0) selection.splice(idx, 1);
      continue;
    }
    const option = findLaunchOptionRef(opt);
    if (!option) continue;
    if (idx < 0) {
      selection.push(option);
    }
  }
}

function videoConfigValueEquals(a: string, b: string): boolean {
  if (a === b) return true;
  const na = Number(a);
  const nb = Number(b);
  if (Number.isFinite(na) && Number.isFinite(nb)) {
    return Math.abs(na - nb) < 1e-6;
  }
  return false;
}

function getVideoConfigValue(
  values: Record<string, string>,
  key: string,
): string | undefined {
  return values[key] ?? values[`"${key}"`];
}

export function matchesVideoToggleValues(
  values: Record<string, string>,
  toggleValues: Record<string, string>,
): boolean {
  return Object.entries(toggleValues).every(([key, expected]) => {
    const actual = getVideoConfigValue(values, key);
    return actual != null && videoConfigValueEquals(actual, expected);
  });
}

/** 打开对话框时按当前视频配置初始化勾选。 */
export function initVideoOptionsForDialog(
  values: Record<string, string>,
): Record<string, boolean> {
  return Object.fromEntries(
    quickPresetVideoConfigToggles.map((opt) => [
      opt.key,
      isApexVideoConfigInitialized(values) && matchesVideoToggleValues(values, opt.onValues),
    ]),
  );
}

type QuickPresetLaunchState = Pick<ApexLaunchBuildInput,
  'options_selection' | 'settings_config' | 'fps' | 'lobby_max_fps'
  | 'width' | 'height' | 'mat_letterbox_aspect_min' | 'mat_letterbox_aspect_goal'>;

/** Reconstruct controls from current config, never from a previous dialog's defaults. */
export function resolveQuickPresetInitialControls(
  screen: PrimaryDisplayInfo,
  launch: QuickPresetLaunchState,
  videoValues: Record<string, string>,
) {
  const selected = (id: string) => launch.options_selection.some(item => item.identifier === id);
  const hasFpsCap = selected('fps') && launch.settings_config.fps?.includes('X');
  const configuredFps = hasFpsCap ? launch.fps
    : !selected('fps') && selected('lobby_max_fps') ? launch.lobby_max_fps : undefined;
  const fpsCap = configuredFps != null && Number.isFinite(configuredFps) && configuredFps > 0
    ? clampFpsCap(configuredFps) : defaultFpsCap(screen.maxRefreshRate);
  const aspectValue = resolveQuickPresetInitialAspectValue(
    selected('letterbox_aspect'), launch.mat_letterbox_aspect_goal, screen.aspectRatio,
  );
  const matchingAxis = aspectValue == null ? undefined
    : (['width', 'height'] as const).find(axis => {
      const resolution = resolveGameResolution(screen, aspectValue, axis);
      return resolution.width === launch.width && resolution.height === launch.height;
    });
  const enableResolutionPreset = selected('forced_resolution') && selected('letterbox_aspect')
    && isApexVideoConfigInitialized(videoValues)
    && matchingAxis != null && aspectValue != null
    && Math.abs(launch.mat_letterbox_aspect_goal - aspectValue) < 0.0001
    && Math.abs(launch.mat_letterbox_aspect_min - ASPECT_LETTERBOX_MIN_DEFAULT) < 0.000001
    // In-game saves rewrite last_display_* to the desktop's physical size, so
    // only the requested default resolution identifies the preset.
    && matchesVideoToggleValues(videoValues, {
      [VIDEO_RESOLUTION_KEYS.defaultWidth]: String(launch.width),
      [VIDEO_RESOLUTION_KEYS.defaultHeight]: String(launch.height),
    });

  // Independent video toggles may override quality-preset fields. Only the
  // fields owned exclusively by the quality control identify its level.
  const toggleKeys = new Set(quickPresetVideoToggleKeys());
  const graphicsPreset = graphicsQualityPresets.find(preset => {
    const entries = Object.entries(preset.values).filter(([key]) => !toggleKeys.has(key));
    return entries.length > 0 && matchesVideoToggleValues(videoValues, Object.fromEntries(entries));
  });
  return {
    fpsCap,
    aspectValue,
    lockAxis: matchingAxis ?? 'width' as ResolutionLockAxis,
    enableResolutionPreset,
    enableGraphicsPreset: isApexVideoConfigInitialized(videoValues) && graphicsPreset != null,
    graphicsPresetId: graphicsPreset?.identifier ?? graphicsQualityPresets[0]!.identifier,
  };
}

function inputHasOnlyTargetBinding(
  bindings: ApexBinding[],
  input: string,
  commands: readonly string[],
  context?: number,
): boolean {
  const inputBindings = bindings.filter(binding => (
    binding.input.toUpperCase() === input
  ));
  return inputBindings.length === 1
    && commands.some(command => inputBindings[0]!.command.toLowerCase() === command)
    && (context == null || inputBindings[0]!.context === context);
}

/** 按 profile.cfg 与当前键位初始化游戏设置优化勾选。 */
export function initGameSettingOptionsForDialog(
  profileValues: Record<string, string>,
  bindings: ApexBinding[],
): Record<string, boolean> {
  return {
    ...Object.fromEntries(
      quickPresetGameSettingToggles.map(([id, key, optimizedValue]) => [
        id,
        profileValues[key] === optimizedValue,
      ]),
    ),
    [QUICK_PRESET_AIM_MOUSE_RIGHT_KEY]: inputHasOnlyTargetBinding(
      bindings,
      'MOUSE2',
      ['+zoom'],
    ),
    [QUICK_PRESET_FORWARD_WHEEL_UP_KEY]: inputHasOnlyTargetBinding(
      bindings,
      'MWHEELUP',
      ['+forward'],
      1,
    ),
    [QUICK_PRESET_JUMP_WHEEL_DOWN_KEY]: inputHasOnlyTargetBinding(
      bindings,
      'MWHEELDOWN',
      ['+jump'],
      1,
    ),
  };
}

/** 勾选时写入 onValues；未勾选不修改(由调用方在应用竞技基线后恢复原有值) */
export function applyQuickPresetVideoOptions(
  setValue: (identifier: string, value: string) => void,
  toggles: Record<string, boolean>,
): void {
  for (const opt of quickPresetVideoConfigToggles) {
    const enabled = toggles[opt.key] ?? opt.defaultEnabled;
    if (!enabled) continue;
    for (const [key, value] of Object.entries(opt.onValues)) {
      setValue(key, value);
    }
  }
}

/**
 * Compare every selected quick-preset video option with a fresh videoconfig
 * readback. This keeps an accepted file write separate from the game's actual
 * serialized value and gives the caller a precise failed-key list.
 */
export function quickPresetVideoValueMismatches(
  values: Record<string, string>,
  expectedValues: Record<string, string>,
): string[] {
  return Object.entries(expectedValues).flatMap(([key, expected]) => {
    const actual = getVideoConfigValue(values, key);
    return actual == null || !videoConfigValueEquals(actual, expected)
      ? [`${key}=${expected}`]
      : [];
  });
}

export function quickPresetVideoToggleKeys(): string[] {
  return [
    ...new Set(
      quickPresetVideoConfigToggles.flatMap((opt) => Object.keys(opt.onValues)),
    ),
  ];
}

/** 未勾选的视频开关所涉及的 videoconfig 键(竞技基线与应用时均跳过) */
/**
 * 预测快速预设落盘后的视频配置：在当前配置上叠加画面档位与勾选的视频项，
 * 规则与 store 的 prepare 一致，用于提前判断是否需要只读锁定。
 */
export function predictQuickPresetVideoValues(
  base: Record<string, string>,
  selection: Pick<ApexQuickPresetSelection, 'enableGraphicsPreset' | 'graphicsPresetId' | 'videoOptions'>,
): Record<string, string> {
  const values = {...base};
  const set = (key: string, value: string) => {
    values[key] = value;
  };
  if (selection.enableGraphicsPreset) {
    const skip = uncheckedQuickPresetVideoKeys(selection.videoOptions);
    const gfx = findGraphicsQualityPreset(selection.graphicsPresetId);
    for (const [key, value] of Object.entries(gfx?.values ?? {})) {
      if (!skip.has(key)) set(key, value);
    }
  }
  applyQuickPresetVideoOptions(set, selection.videoOptions);
  return values;
}

export function uncheckedQuickPresetVideoKeys(
  toggles: Record<string, boolean>,
): Set<string> {
  const keys = new Set<string>();
  for (const opt of quickPresetVideoConfigToggles) {
    const enabled = toggles[opt.key] ?? opt.defaultEnabled;
    if (enabled) continue;
    for (const key of Object.keys(opt.onValues)) {
      keys.add(key);
    }
  }
  return keys;
}
