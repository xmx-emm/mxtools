import {beforeEach, describe, expect, it, vi} from 'vitest';
import {createPinia, setActivePinia} from 'pinia';
import type {ApexGameSettingsReport} from '@/types/apex_game_settings.ts';

const mocks = vi.hoisted(() => ({
  applyApexGameSettings: vi.fn(), setApexVideoConfig: vi.fn(), getApexGameSettings: vi.fn(),
  error: vi.fn(), info: vi.fn(), success: vi.fn(),
}));
vi.mock('@/ipc/commands.ts', async () => ({
  ...await vi.importActual<typeof import('@/ipc/commands.ts')>('@/ipc/commands.ts'), ...mocks,
}));
vi.mock('vue-toastification', () => ({
  useToast: () => ({error: mocks.error, info: mocks.info, success: mocks.success}),
}));

import {useApexStore} from '@/stores/game/apex.ts';
import {adoptApexGameSettingsReport} from '@/stores/game/apex/actions_settings.ts';
import {APEX_MASTER_VOLUME_KEY} from '@/utils/game/apex_video_config.ts';

function report(settings: Record<string, string>): ApexGameSettingsReport {
  return {
    settings: {values: settings, revision: 'r1'},
    profile: {values: {}, revision: 'p1'},
    bindings: [],
  } as unknown as ApexGameSettingsReport;
}

function setup() {
  const store = useApexStore();
  adoptApexGameSettingsReport(store, report({'sound_volume_sfx': '0.5'}));
  store.video_config_values = {[APEX_MASTER_VOLUME_KEY]: '0.800000', 'setting.fullscreen': '1'};
  store.original_video_config = {...store.video_config_values};
  return store;
}

beforeEach(() => {
  vi.resetAllMocks();
  setActivePinia(createPinia());
  mocks.setApexVideoConfig.mockResolvedValue(undefined);
});

describe('master volume in the game settings audio section', () => {
  it('marks game settings dirty without blocking settings.cfg reloads', () => {
    const store = setup();
    expect(store.is_game_settings_modified).toBe(false);
    store.set_video_config_number(APEX_MASTER_VOLUME_KEY, 0.35, 'float');
    expect(store.is_game_settings_modified).toBe(true);
    expect(store.is_game_settings_files_modified).toBe(false);
    expect(store.video_config_values['setting.fullscreen']).toBe('1');
  });

  it('writes only the volume key through videoconfig on apply', async () => {
    const store = setup();
    store.set_video_config_number(APEX_MASTER_VOLUME_KEY, 0.35, 'float');
    expect(await store.apply_apex_game_settings()).toBe(true);
    expect(mocks.applyApexGameSettings).not.toHaveBeenCalled();
    expect(mocks.setApexVideoConfig).toHaveBeenCalledWith(expect.objectContaining({
      updates: {[APEX_MASTER_VOLUME_KEY]: '0.35'},
      historySource: 'apply',
    }));
    expect(store.original_video_config[APEX_MASTER_VOLUME_KEY]).toBe('0.35');
    expect(store.is_game_settings_modified).toBe(false);
    expect(store.is_video_config_modified).toBe(false);
  });

  it('shares one history transaction with settings.cfg changes', async () => {
    const store = setup();
    store.game_settings_values.settings.sound_volume_sfx = '0.2';
    store.set_video_config_number(APEX_MASTER_VOLUME_KEY, 0.6, 'float');
    mocks.applyApexGameSettings.mockResolvedValue(report({'sound_volume_sfx': '0.2'}));
    expect(await store.apply_apex_game_settings()).toBe(true);
    const settingsCall = mocks.applyApexGameSettings.mock.calls[0]![0];
    expect(settingsCall.settingsUpdates).toEqual({'sound_volume_sfx': '0.2'});
    expect(mocks.setApexVideoConfig.mock.calls[0]![0].transactionId).toBe(settingsCall.transactionId);
  });

  it('keeps the staged volume when the videoconfig write fails', async () => {
    const store = setup();
    store.set_video_config_number(APEX_MASTER_VOLUME_KEY, 0.1, 'float');
    mocks.setApexVideoConfig.mockRejectedValue('apex.apexRunningVideoConfig');
    expect(await store.apply_apex_game_settings()).toBe(false);
    expect(store.original_video_config[APEX_MASTER_VOLUME_KEY]).toBe('0.800000');
    expect(store.is_game_settings_modified).toBe(true);
    expect(mocks.error).toHaveBeenCalled();
  });
});
