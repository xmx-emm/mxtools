import {describe, expect, it} from 'vitest';
import {apexMessages as enMessages} from '@/i18n/locales/en-US/apex.ts';
import {apexMessages as zhMessages} from '@/i18n/locales/zh-CN/apex.ts';
import type {ApexLaunchRepairCheckResult} from '@/types/apex_launch_repair.ts';
import {
  APEX_LAUNCH_REPAIR_POWER_ACTION_IDS,
  formatApexLaunchRepairBytes,
  isApexLaunchRepairPowerAction,
  formatApexLaunchRepairParams,
  mergeApexLaunchRepairBatchActions,
} from '@/utils/apex-launch-repair-actions.ts';

function result(
  id: string,
  actions: ApexLaunchRepairCheckResult['actions'],
): ApexLaunchRepairCheckResult {
  return {id, status: 'info', detailCode: 'available', params: {}, actions};
}

describe('Apex launch repair action merging', () => {
  it('keeps a recommendation when a later check offers the same action unrecommended', () => {
    const merged = mergeApexLaunchRepairBatchActions([
      result('installation', [
        {id: 'close_launcher', mode: 'batch', requiresAdmin: false, restartRequired: false, recommended: true},
        {id: 'open_game_repair', mode: 'external', requiresAdmin: false, restartRequired: false, recommended: false},
      ]),
      result('processes', [
        {id: 'close_launcher', mode: 'batch', requiresAdmin: false, restartRequired: true, recommended: false},
      ]),
    ]);
    expect(merged).toEqual([
      {id: 'close_launcher', mode: 'batch', requiresAdmin: false, restartRequired: true, recommended: true},
    ]);
  });

  it('does not mutate the scan results while merging', () => {
    const first = {id: 'repair_ea_anticheat', mode: 'batch', requiresAdmin: true, restartRequired: false, recommended: false} as const;
    const source = [result('anti_cheat', [{...first}]), result('other', [{...first, recommended: true}])];
    mergeApexLaunchRepairBatchActions(source);
    expect(source[0].actions[0].recommended).toBe(false);
  });
});

describe('Apex launch repair power actions', () => {
  it('treats process closing, cache clearing and DISM/SFC as power repairs only', () => {
    expect([...APEX_LAUNCH_REPAIR_POWER_ACTION_IDS].sort()).toEqual([
      'clear_apex_assets_cache',
      'clear_apex_pso_cache',
      'clear_directx_shader_cache',
      'clear_nvidia_shader_cache',
      'close_apex',
      'close_launcher',
      'repair_windows_components',
    ]);
    for (const id of ['close_conflicting_apps', 'clear_config_readonly', 'clear_eac_cache', 'repair_eac', 'repair_ea_anticheat', 'remove_stale_eac_driver']) {
      expect(isApexLaunchRepairPowerAction(id)).toBe(false);
    }
  });
});

describe('Apex launch repair parameter formatting', () => {
  it('formats byte counts into readable sizes', () => {
    expect(formatApexLaunchRepairBytes(0, 'en-US')).toBe('0 B');
    expect(formatApexLaunchRepairBytes(512, 'en-US')).toBe('512 B');
    expect(formatApexLaunchRepairBytes(18_432_000, 'en-US')).toBe('17.6 MB');
    expect(formatApexLaunchRepairBytes(268_435_456, 'en-US')).toBe('256 MB');
  });

  it('only rewrites numeric *Bytes params', () => {
    expect(formatApexLaunchRepairParams(
      {psoBytes: 1024, dumpCount: 3, path: 'C:\\Games', launcherRunning: true},
      'en-US',
    )).toEqual({psoBytes: '1 KB', dumpCount: 3, path: 'C:\\Games', launcherRunning: true});
  });
});

describe('Apex launch repair EA Javelin copy', () => {
  for (const [locale, messages] of [['zh-CN', zhMessages], ['en-US', enMessages]] as const) {
    it(`${locale} describes Javelin diagnostics, its repair action and errors`, () => {
      const repair = messages.apexLaunchRepair;
      const antiCheat = repair.checks.anti_cheat.details;
      expect(antiCheat.javelinFilesMissing).toBeTruthy();
      expect(antiCheat.javelinServiceMissing).toBeTruthy();
      expect(antiCheat.javelinHealthy).toBeTruthy();
      expect(repair.checks.crash_logs.details.dumpsOnly).toContain('{dumpCount}');
      expect(repair.actions.repair_ea_anticheat.title).toBeTruthy();
      expect(repair.actionErrors.ea_anticheat_installer_missing).toBeTruthy();
      expect(repair.actionErrors.ea_anticheat_config_missing).toBeTruthy();
      expect(repair.actionErrors.process_still_running).toBeTruthy();
      expect(repair.checks.apex_cache.details.available).not.toMatch(/字节|bytes/);
    });
  }
});
