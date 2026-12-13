import type {
  ApexLaunchRepairAction,
  ApexLaunchRepairCheckResult,
} from '@/types/apex_launch_repair.ts';

/**
 * 强力修复：结束进程、清理可再生缓存和 DISM → SFC。它们不对应任何故障，只在常规修复
 * 无效、游戏卡死或需要释放空间时使用，因此不计入问题、也从不自动勾选。
 */
export const APEX_LAUNCH_REPAIR_POWER_ACTION_IDS: ReadonlySet<string> = new Set([
  'close_apex',
  'close_launcher',
  'clear_apex_pso_cache',
  'clear_apex_assets_cache',
  'clear_directx_shader_cache',
  'clear_nvidia_shader_cache',
  'repair_windows_components',
]);

export function isApexLaunchRepairPowerAction(actionId: string): boolean {
  return APEX_LAUNCH_REPAIR_POWER_ACTION_IDS.has(actionId);
}

/**
 * 汇总所有检查项提供的批量动作。同一动作可能由多个检查项给出（例如关闭启动器），
 * 只要任一检查项建议执行就保留建议标记，管理员与重启要求同样取并集，
 * 避免后出现的检查项覆盖前面的建议。
 */
export function mergeApexLaunchRepairBatchActions(
  results: readonly ApexLaunchRepairCheckResult[],
): ApexLaunchRepairAction[] {
  const byId = new Map<string, ApexLaunchRepairAction>();
  for (const result of results) {
    for (const action of result.actions) {
      if (action.mode !== 'batch') continue;
      const existing = byId.get(action.id);
      byId.set(action.id, existing
        ? {
          ...existing,
          recommended: existing.recommended || action.recommended,
          requiresAdmin: existing.requiresAdmin || action.requiresAdmin,
          restartRequired: existing.restartRequired || action.restartRequired,
        }
        : {...action});
    }
  }
  return [...byId.values()];
}

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

export function formatApexLaunchRepairBytes(bytes: number, locale: string): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: unit === 0 ? 0 : 1,
  }).format(value);
  return `${formatted} ${BYTE_UNITS[unit]}`;
}

/** 把后端以字节返回的 `*Bytes` 参数格式化为易读大小，其余参数原样保留。 */
export function formatApexLaunchRepairParams(
  params: ApexLaunchRepairCheckResult['params'],
  locale: string,
): Record<string, string | number | boolean | null> {
  return Object.fromEntries(Object.entries(params).map(([key, value]) => [
    key,
    key.endsWith('Bytes') && typeof value === 'number'
      ? formatApexLaunchRepairBytes(value, locale)
      : value,
  ]));
}
