import {beforeEach, describe, expect, it, vi} from 'vitest';

const ipc = vi.hoisted(() => ({onlinePresetDetail: vi.fn()}));
const windows = vi.hoisted(() => ({openApexConfigSnapshotWindow: vi.fn()}));
vi.mock('@/ipc/commands.ts', () => ipc);
vi.mock('@/utils/windows.ts', () => windows);
vi.mock('@/stores/game/apex.ts', () => ({useApexStore: () => ({launcher_selection_key: 'steam:1'})}));

import {
  openOnlinePresetPreview,
  parseOnlinePresetPayload,
} from '@/utils/game/apex_online_preset_open.ts';

const base = {kind: 'apex-config-snapshot', version: 1, exportedAt: ''};

beforeEach(() => vi.resetAllMocks());

describe('online preset payload import boundary', () => {
  it('drops monitor geometry that a non-client upload could carry', () => {
    const snapshot = parseOnlinePresetPayload({...base, videoConfig: {
      'setting.defaultres': '3840', 'setting.defaultresheight': '2160',
      'setting.last_display_width': '3840', 'setting.last_display_height': '2160',
      'setting.mat_vsync_mode': '0',
    }});
    expect(snapshot.videoConfig).toEqual({'setting.mat_vsync_mode': '0'});
  });

  it('rejects a payload that only carried monitor geometry', () => {
    expect(() => parseOnlinePresetPayload({...base, videoConfig: {'setting.defaultres': '1920'}}))
      .toThrow('apex.configSnapshot.errors.emptySnapshot');
  });

  it('keeps other scopes when only geometry is removed from video', () => {
    const snapshot = parseOnlinePresetPayload({...base, launchOptions: {raw: '-novid'}, videoConfig: {'setting.defaultres': '1920'}});
    expect(snapshot).toMatchObject({launchOptions: {raw: '-novid'}});
    expect(snapshot.videoConfig).toBeUndefined();
  });

  it('still rejects malformed or injected payloads', () => {
    expect(() => parseOnlinePresetPayload({...base, videoConfig: {'setting.a"\n': '1'}}))
      .toThrow('apex.configSnapshot.errors.invalidVideoConfig');
    expect(() => parseOnlinePresetPayload({...base, launchOptions: {raw: '-novid\r\n+exec x'}}))
      .toThrow('apex.configSnapshot.errors.invalidLaunchOptions');
  });

  it('opens the sanitized snapshot in the confirm-first import window', async () => {
    ipc.onlinePresetDetail.mockResolvedValue({payload: {...base, videoConfig: {
      'setting.defaultres': '2560', 'setting.mat_vsync_mode': '1',
    }}});
    await openOnlinePresetPreview('c' + 'a'.repeat(24));
    expect(windows.openApexConfigSnapshotWindow).toHaveBeenCalledOnce();
    const [kind, path, account, text] = windows.openApexConfigSnapshotWindow.mock.calls[0]!;
    expect([kind, path, account]).toEqual(['import', undefined, 'steam:1']);
    expect(JSON.parse(text as string).videoConfig).toEqual({'setting.mat_vsync_mode': '1'});
  });
});
