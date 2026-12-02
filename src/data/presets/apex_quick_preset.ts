import type {
  ApexAspectPreset,
  ApexAspectResolutionEntry,
  ApexGraphicsQualityPreset,
  ApexQuickPresetLaunchOptionToggle,
  ApexQuickPresetVideoToggle,
} from '@/types/apex_quick_preset.ts';

/** Apex 锁帧下限(Hz) */
export const FPS_CAP_MIN = 24;

/** Apex 锁帧上限(Hz) */
export const FPS_CAP_MAX = 279;

/** 快速预设使用的最小宽高比；有效范围1–2，游戏缺省值为1.59。 */
export const ASPECT_LETTERBOX_MIN_DEFAULT = 1;

/** 快速预设中的鼠标灵敏度范围，与 Apex 游戏设置页面保持一致。 */
export const QUICK_PRESET_MOUSE_SENSITIVITY_MIN = 0.1;
export const QUICK_PRESET_MOUSE_SENSITIVITY_MAX = 20;
export const QUICK_PRESET_MOUSE_SENSITIVITY_STEP = 0.01;
export const QUICK_PRESET_MOUSE_SENSITIVITY_DEFAULT = 1;

export function clampQuickPresetMouseSensitivity(value: number): number {
  const number = Number(value);
  if (!Number.isFinite(number)) return QUICK_PRESET_MOUSE_SENSITIVITY_DEFAULT;
  return Math.min(
    Math.max(QUICK_PRESET_MOUSE_SENSITIVITY_MIN, number),
    QUICK_PRESET_MOUSE_SENSITIVITY_MAX,
  );
}

/** 自定义比例允许的范围：仅横屏(宽≥高)，上限覆盖 32:9 等超宽带鱼屏。 */
export const ASPECT_CUSTOM_MIN = 1;
export const ASPECT_CUSTOM_MAX = 4;

/** 比例值统一保留 4 位小数，与启动项 mat_letterbox_aspect_goal 写入格式一致。 */
export function roundAspectValue(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function aspect(width: number, height: number, label = `${width}:${height}`): ApexAspectPreset {
  return { label, width, height, aspectValue: roundAspectValue(width / height) };
}

/** 比例预设(与启动项 letterbox aspect 一致; 仅宽≥高的横屏比例)。label 是语言无关的 W:H 文本。 */
export const aspectPresets: ApexAspectPreset[] = [
  aspect(1, 1),
  aspect(5, 4),
  aspect(4, 3),
  aspect(3, 2),
  aspect(16, 10),
  aspect(5, 3),
  aspect(16, 9),
  aspect(17, 9),
  aspect(2, 1),
  aspect(39, 18, '19.5:9'),
  aspect(20, 9),
  aspect(21, 9),
  aspect(32, 9),
];

/** 由 W:H 计算比例值；非正数、非有限值或超出允许范围时返回 null。 */
export function aspectValueFromRatio(width: number, height: number): number | null {
  const w = Number(width);
  const h = Number(height);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null;
  const value = roundAspectValue(w / h);
  return value >= ASPECT_CUSTOM_MIN && value <= ASPECT_CUSTOM_MAX ? value : null;
}

/** 把比例值还原成 W:H；先查预设，再找分母不超过 20 的整数比，都不匹配时返回 null。 */
export function aspectRatioParts(value: number | null | undefined): { width: number; height: number } | null {
  if (value == null || !Number.isFinite(value) || value <= 0) return null;
  const preset = findAspectPresetByValue(value);
  if (preset) return { width: preset.width, height: preset.height };
  for (let height = 1; height <= 20; height += 1) {
    const width = Math.round(value * height);
    if (width > 0 && Math.abs(roundAspectValue(width / height) - value) < 0.0002) return { width, height };
  }
  return null;
}

/** 比例的显示文本：预设显示其标签，可约成整数比时显示 W:H，否则显示两位小数。 */
export function formatAspectRatio(value: number): string {
  const preset = findAspectPresetByValue(value);
  if (preset) return preset.label;
  const parts = aspectRatioParts(value);
  return parts ? `${parts.width}:${parts.height}` : value.toFixed(2);
}

/** 自定义比例归一化：合法时返回 4 位小数的值，否则 null。 */
export function normalizeCustomAspectValue(value: number): number | null {
  if (!Number.isFinite(value)) return null;
  const rounded = roundAspectValue(value);
  return rounded >= ASPECT_CUSTOM_MIN && rounded <= ASPECT_CUSTOM_MAX ? rounded : null;
}

export function sortedAspectPresets(values: ApexAspectPreset[] = aspectPresets): ApexAspectPreset[] {
  return [...values].sort((a, b) => a.aspectValue - b.aspectValue);
}

export function findAspectPresetByValue(
  value: number,
  values: ApexAspectPreset[] = aspectPresets,
): ApexAspectPreset | undefined {
  return values.find((p) => Math.abs(p.aspectValue - value) < 0.001);
}

/** 与预设列表中某一档最接近的比例值 */
export function closestAspectPresetValue(
  value: number,
  values: ApexAspectPreset[] = aspectPresets,
): number | null {
  if (values.length === 0) return null;
  let best = values[0];
  for (const preset of values) {
    if (Math.abs(preset.aspectValue - value) < Math.abs(best.aspectValue - value)) {
      best = preset;
    }
  }
  return best.aspectValue;
}

/**
 * 比例 + 屏幕分辨率查表；未命中时由算法按锁宽/锁高计算。
 * 后续可直接在此追加 screenToGame 条目。
 *   {
 *     aspectValue: 1.7778,
 *     screenToGame: {
 *       '1920x1080': { width: 1920, height: 1080 },
 *       '2560x1440': { width: 2560, height: 1440 },
 *       '3840x2160': { width: 3840, height: 2160 },
 *     },
 *   },
 *   {
 *     aspectValue: 2.3333,
 *     screenToGame: {
 *       '2560x1080': { width: 2560, height: 1080 },
 *       '3440x1440': { width: 3440, height: 1440 },
 *     },
 *   },
 *   {
 *     aspectValue: 1.3333,
 *     screenToGame: {
 *       '1920x1080': { width: 1440, height: 1080 },
 *       // '2560x1440': { width: 1920, height: 1440 },
 *     },
 *   },
 */
export const aspectResolutionTable: ApexAspectResolutionEntry[] = [
];

/**
 * 画面设置画质档位。
 * values 键名对应 videoconfig.txt 中 setting.*，与 apex_video_config 枚举档位一致。
 */
export const graphicsQualityPresets: ApexGraphicsQualityPreset[] = [
  {
    identifier: 'competitive',
    name: 'apexQuickPreset.graphicsPresets.competitive',
    description: 'apexQuickPreset.graphicsPresets.competitiveDesc',
    values: {
      'setting.stream_memory': '0',
      'setting.mat_picmip': '3',
      'setting.dynamic_streaming_budget': '0',
      'setting.r_lod_switch_scale': '1',
    },
  },
  {
    identifier: 'low',
    name: 'apexVideoConfig.options.low',
    description: 'apexQuickPreset.graphicsPresets.lowDesc',
    values: {
      'setting.stream_memory': '300000',
      'setting.mat_picmip': '0',
      'setting.dynamic_streaming_budget': '1',
      'setting.r_lod_switch_scale': '0.6',
    },
  },
  {
    identifier: 'medium',
    name: 'apexVideoConfig.options.medium',
    description: 'apexQuickPreset.graphicsPresets.mediumDesc',
    values: {
      'setting.stream_memory': '600000',
      'setting.mat_picmip': '0',
      'setting.dynamic_streaming_budget': '1',
      'setting.r_lod_switch_scale': '0.8',
    },
  },
  {
    identifier: 'high',
    name: 'apexVideoConfig.options.high',
    description: 'apexQuickPreset.graphicsPresets.highDesc',
    values: {
      'setting.stream_memory': '1000000',
      'setting.mat_picmip': '0',
      'setting.dynamic_streaming_budget': '1',
      'setting.r_lod_switch_scale': '1',
    },
  },
  {
    identifier: 'very_high',
    name: 'apexVideoConfig.options.veryHigh',
    description: 'apexQuickPreset.graphicsPresets.veryHighDesc',
    values: {
      'setting.stream_memory': '2000000',
      'setting.mat_picmip': '0',
      'setting.dynamic_streaming_budget': '1',
      'setting.r_lod_switch_scale': '2',
    },
  },
  {
    identifier: 'ultra',
    name: 'apexVideoConfig.options.ultra',
    description: 'apexQuickPreset.graphicsPresets.ultraDesc',
    values: {
      'setting.stream_memory': '3000000',
      'setting.mat_picmip': '0',
      'setting.dynamic_streaming_budget': '1',
      'setting.r_lod_switch_scale': '3',
    },
  },
];

export function findGraphicsQualityPreset(id: string): ApexGraphicsQualityPreset | undefined {
  return graphicsQualityPresets.find((p) => p.identifier === id);
}

/** 快速预设可选启动项(默认全部勾选) */
export const quickPresetLaunchOptionToggles: ApexQuickPresetLaunchOptionToggle[] = [
  {
    key: 'fov_scale',
    label: 'apexLaunchOptions.fov.name',
    identifier: 'fov_scale',
    defaultEnabled: true,
  },
  {
    key: 'show_fps',
    label: 'apexLaunchOptions.showFps.name',
    identifier: 'show_fps',
    defaultEnabled: true,
  },
  {
    key: 'show_pos',
    label: 'apexLaunchOptions.showPos.name',
    parameter: '+cl_showpos 1',
    defaultEnabled: true,
  },
  {
    key: 'skip_intro_animation',
    label: 'apexLaunchOptions.skipIntro.name',
    identifier: 'skip_intro_animation',
    defaultEnabled: true,
  },
  {
    key: 'red_knockdown',
    label: 'apexLaunchOptions.redKnockdown.name',
    parameter: '+cl_is_softened_locale 1',
    defaultEnabled: true,
  },
];

export function buildDefaultLaunchOptions(): Record<string, boolean> {
  return Object.fromEntries(
    quickPresetLaunchOptionToggles.map((opt) => [opt.key, opt.defaultEnabled]),
  );
}

/** 快速预设可选视频配置开关 */
export const quickPresetVideoConfigToggles: ApexQuickPresetVideoToggle[] = [
  {
    key: 'disable_vsync',
    label: 'apexQuickPreset.video.disableVsync',
    tipIdentifier: 'setting.mat_vsync_mode',
    defaultEnabled: true,
    onValues: { 'setting.mat_vsync_mode': '0', 'setting.mat_backbuffer_count': '1' },
  },
  {
    key: 'antialias',
    label: 'apexQuickPreset.video.enableAntialias',
    tipIdentifier: 'setting.mat_antialias_mode',
    defaultEnabled: true,
    onValues: {
      'setting.mat_antialias_mode': '12',
      'setting.dvs_enable': '0',
    },
  },
  {
    key: 'map_detail_low',
    label: 'apexQuickPreset.video.lowMapDecorations',
    tipIdentifier: 'group.mapDetailLevel',
    defaultEnabled: true,
    onValues: { 'setting.map_detail_level': '1' },
  },
  {
    key: 'reduce_fade_dist_scale',
    label: 'apexQuickPreset.video.reduceFadeDistScale',
    tipIdentifier: 'group.fadeDistScale',
    defaultEnabled: false,
    onValues: { 'setting.fadeDistScale': '1' },
  },
  {
    key: 'texture_filter_aniso16',
    label: 'apexQuickPreset.video.aniso16',
    tipIdentifier: 'group.textureFilter',
    defaultEnabled: true,
    onValues: { 'setting.mat_forceaniso': '16', 'setting.mat_mip_linear': '1' },
  },
  {
    key: 'disable_sun_shadows',
    label: 'apexQuickPreset.video.disableSunShadows',
    tipIdentifier: 'group.csm',
    defaultEnabled: true,
    onValues: { 'setting.csm_enabled': '0', 'setting.csm_coverage': '1' },
  },
  {
    key: 'disable_decals',
    label: 'apexQuickPreset.video.disableDecals',
    tipIdentifier: 'group.decals',
    defaultEnabled: true,
    onValues: { 'setting.r_createmodeldecals': '0', 'setting.r_decals': '0' },
  },
  {
    key: 'disable_point_lights',
    label: 'apexQuickPreset.video.disablePointLights',
    tipIdentifier: 'group.shadowDetail',
    defaultEnabled: true,
    onValues: {
      'setting.shadow_enable': '0',
      'setting.shadow_depth_dimen_min': '0',
      'setting.shadow_depth_upres_factor_max': '0',
      'setting.shadow_maxdynamic': '0',
    },
  },
  {
    key: 'disable_ssao',
    label: 'apexQuickPreset.video.disableSsao',
    tipIdentifier: 'group.ssaoQuality',
    defaultEnabled: true,
    onValues: { 'setting.ssao_quality': '0' },
  },
  {
    key: 'disable_volumetric',
    label: 'apexQuickPreset.video.disableVolumetric',
    tipIdentifier: 'setting.volumetric_lighting',
    defaultEnabled: true,
    onValues: { 'setting.volumetric_lighting': '0', 'setting.volumetric_fog': '0' },
  },
];

export function buildDefaultVideoOptions(): Record<string, boolean> {
  return Object.fromEntries(
    quickPresetVideoConfigToggles.map((opt) => [opt.key, opt.defaultEnabled]),
  );
}

/** [field id, profile.cfg key, optimized value, explicit target-state label] */
export const quickPresetGameSettingToggles = [
  ['damageClosesDeathbox', 'player_setting_damage_closes_deathbox_menu', '0', 'damageClosesDeathboxOff'],
  ['stickySprint', 'player_setting_stickysprintforward', '1', 'stickySprintOn'],
  ['autoSprint', 'player_setting_autosprint', '1', 'autoSprintOn'],
  ['rotateMinimap', 'hud_setting_minimapRotate', '1', 'rotateMinimapOn'],
  ['subtitles', 'closecaption', '0', 'subtitlesOff'],
  ['abilityFovScaling', 'fov_disableAbilityScaling', '1', 'abilityFovScalingOff'],
  ['viewShake', 'sprint_view_shake_style', '1', 'viewShakeLowest'],
] as const;

export const QUICK_PRESET_AIM_MOUSE_RIGHT_KEY = 'aimMouseRight';
export const QUICK_PRESET_FORWARD_WHEEL_UP_KEY = 'forwardWheelUp';
export const QUICK_PRESET_JUMP_WHEEL_DOWN_KEY = 'jumpWheelDown';

export const quickPresetBindingToggles = [
  {
    key: QUICK_PRESET_AIM_MOUSE_RIGHT_KEY,
    actionLabel: 'apexGameSettings.bindings.holdAim',
    inputLabel: 'apexQuickPreset.bindingInputs.mouseRight',
  },
  {
    key: QUICK_PRESET_FORWARD_WHEEL_UP_KEY,
    actionLabel: 'apexGameSettings.bindings.moveForward',
    inputLabel: 'apexQuickPreset.bindingInputs.wheelUp',
  },
  {
    key: QUICK_PRESET_JUMP_WHEEL_DOWN_KEY,
    actionLabel: 'apexGameSettings.bindings.jump',
    inputLabel: 'apexQuickPreset.bindingInputs.wheelDown',
  },
] as const;

export function buildDefaultGameSettingOptions(): Record<string, boolean> {
  return Object.fromEntries(
    [
      ...quickPresetGameSettingToggles.map(([id]) => [id, true] as const),
      ...quickPresetBindingToggles.map(({key}) => [key, true] as const),
    ],
  );
}
