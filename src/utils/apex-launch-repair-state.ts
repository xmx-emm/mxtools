import type {ApexLaunchRepairCheckResult} from '@/types/apex_launch_repair.ts';
import {isApexLaunchRepairPowerAction} from '@/utils/apex-launch-repair-actions.ts';

export type ApexLaunchRepairPhase =
  | 'idle'
  | 'scanning'
  | 'ready'
  | 'refreshing'
  | 'repairing';

export const INITIAL_APEX_LAUNCH_REPAIR_PHASE: ApexLaunchRepairPhase = 'idle';

export const APEX_LAUNCH_REPAIR_CHECK_IDS = [
  'installation',
  'processes',
  'game_files',
  'anti_cheat',
  'crash_logs',
  'configuration',
  'launch_options',
  'apex_cache',
  'shader_cache',
  'runtime',
  'conflicts',
] as const;

export function apexLaunchRepairLoadPhase(hasReport: boolean): ApexLaunchRepairPhase {
  return hasReport ? 'refreshing' : 'scanning';
}

export function apexLaunchRepairLoadFailurePhase(hasReport: boolean): ApexLaunchRepairPhase {
  return hasReport ? 'ready' : 'idle';
}

/**
 * A finished check needs no attention when it passed, or only reports
 * information whose batch repairs are all power repairs (maintenance that is
 * not a fault). Such checks fold into the collapsed "healthy" group of the
 * repair window; their power repairs live in the separate power section.
 */
export function isApexLaunchRepairResultHealthy(
  result: ApexLaunchRepairCheckResult | undefined,
): boolean {
  if (!result) return false;
  return result.status === 'pass'
    || (result.status === 'info' && !result.actions.some(action => (
      action.mode === 'batch' && !isApexLaunchRepairPowerAction(action.id)
    )));
}
