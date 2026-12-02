import {describe, expect, it, vi} from 'vitest';

vi.mock('@tauri-apps/plugin-opener', () => ({openUrl: vi.fn()}));

import {onlinePresetShareUrl, parseOnlinePresetReference} from '@/utils/game/apex_online_preset_link.ts';

const ID = 'cabcdefghijklmnopqrstuvwx';

describe('online preset share links', () => {
  it('builds the public website share link', () => {
    expect(onlinePresetShareUrl(ID)).toBe(`https://mxtools.0w0.online/presets/${ID}`);
    expect(onlinePresetShareUrl('../evil')).toBeNull();
  });

  it('parses ids, share links and deep links', () => {
    expect(parseOnlinePresetReference(ID)).toBe(ID);
    expect(parseOnlinePresetReference(` https://mxtools.0w0.online/presets/${ID}#comments `)).toBe(ID);
    expect(parseOnlinePresetReference(`mxtools://preset/${ID}`)).toBe(ID);
    expect(parseOnlinePresetReference(`mxtools://presets/${ID}/`)).toBe(ID);
  });

  it('treats everything else as a search keyword', () => {
    for (const text of [
      '120hz 压枪',
      `https://evil.example/presets/${ID}`,
      `http://mxtools.0w0.online/presets/${ID}`,
      `https://mxtools.0w0.online/other/${ID}`,
      `https://u:p@mxtools.0w0.online/presets/${ID}`,
      `mxtools://other/${ID}`,
      'mxtools://preset/c123',
    ]) {
      expect(parseOnlinePresetReference(text), text).toBeNull();
    }
  });
});
