import {describe, expect, it} from 'vitest';
import {onlinePresetErrorText} from '@/utils/game/apex_online_preset_errors.ts';

describe('online preset error text', () => {
  it.each([
    ['online_presets.rate_limited', '请求过于频繁', 'apex.onlinePresets.errors.rateLimited'],
    ['online_presets.unavailable', 'HTTP 503', 'apex.onlinePresets.errors.unavailable'],
    ['online_presets.server_error', 'HTTP 500', 'apex.onlinePresets.errors.serverError'],
    ['online_presets.network', 'error sending request for url (https://…)', 'apex.onlinePresets.errors.network'],
    ['online_auth.network', 'dns error', 'apex.onlinePresets.errors.network'],
  ])('replaces transport-level %s with fixed copy', (code, message, key) => {
    expect(onlinePresetErrorText(code, message)).toEqual({key});
  });

  it('keeps the server explanation for validation, permission and conflict errors', () => {
    expect(onlinePresetErrorText('online_presets.rejected', '配置与上一版本相同')).toEqual({text: '配置与上一版本相同'});
    expect(onlinePresetErrorText('online_auth.unauthorized', '预设已被管理员下架')).toEqual({text: '预设已被管理员下架'});
    expect(onlinePresetErrorText('online_presets.conflict', '预设已下架')).toEqual({text: '预设已下架'});
    expect(onlinePresetErrorText('online_presets.invalid_publish', ' 版本说明无效 ')).toEqual({text: '版本说明无效'});
  });

  it('falls back by code when the server sent only a status line', () => {
    expect(onlinePresetErrorText('online_presets.not_found', 'HTTP 404')).toEqual({key: 'apex.onlinePresets.errors.notFound'});
    expect(onlinePresetErrorText('online_presets.conflict', '')).toEqual({key: 'apex.onlinePresets.errors.conflict'});
    expect(onlinePresetErrorText('online_auth.unauthorized', 'HTTP 403')).toEqual({key: 'apex.onlinePresets.errors.forbidden'});
    expect(onlinePresetErrorText(undefined, '')).toEqual({key: 'apex.onlinePresets.errors.serverError'});
  });
});
