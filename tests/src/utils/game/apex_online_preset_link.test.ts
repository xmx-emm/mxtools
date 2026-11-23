import {readFileSync} from 'node:fs';
import {beforeEach, describe, expect, it, vi} from 'vitest';
const opener = vi.hoisted(() => ({openUrl: vi.fn()}));
vi.mock('@tauri-apps/plugin-opener', () => opener);
import {openOnlinePresetComments} from '@/utils/game/apex_online_preset_link.ts';

beforeEach(() => vi.resetAllMocks());

describe('online preset reply continuation', () => {
  it('opens only the public preset comments URL through the existing opener IPC', async () => {
    const id = 'c' + 'a'.repeat(24);
    expect(await openOnlinePresetComments(id)).toBe(true);
    expect(opener.openUrl).toHaveBeenCalledExactlyOnceWith('https://mxtools.0w0.online/presets/' + id + '#comments');
  });

  it.each(['', '../account', 'https://evil.example', 'c' + 'a'.repeat(24) + '?token=secret', 'c' + 'a'.repeat(24) + '/other', '%2f%2fevil.example', 'c' + 'a'.repeat(23), 'C' + 'a'.repeat(24)])('rejects unsafe or malformed preset IDs without opening anything: %s', async id => {
    expect(await openOnlinePresetComments(id)).toBe(false);
    expect(opener.openUrl).not.toHaveBeenCalled();
  });

  it('keeps opener failures observable to the dialog', async () => {
    opener.openUrl.mockRejectedValueOnce(new Error('opening failed'));
    await expect(openOnlinePresetComments('c' + 'a'.repeat(24))).rejects.toThrow('opening failed');
  });

  it('exposes a continuation for truncated replies and grants only the preset website path', () => {
    const dialog = readFileSync(new URL('../../../../src/components/game/apex/preset/ApexOnlinePresetsDialog.vue', import.meta.url), 'utf8');
    expect(dialog).toMatch(/<button\s+v-if="comment.childrenHasMore === true"[\s\S]*?@click="view_remaining_replies\(preset.id\)"[\s\S]*?remainingRepliesOnWebsite[\s\S]*?<\/button>/);
    const capability = JSON.parse(readFileSync(new URL('../../../../src-tauri/capabilities/permissions.json', import.meta.url), 'utf8'));
    const urls = capability.permissions.find((entry: {identifier?: string}) => entry.identifier === 'opener:allow-open-url').allow.map((entry: {url: string}) => entry.url);
    expect(urls.filter((url: string) => url.includes('mxtools.0w0.online'))).toEqual(['https://mxtools.0w0.online/presets/*']);
  });
});
