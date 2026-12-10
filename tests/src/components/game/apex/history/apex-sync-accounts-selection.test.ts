import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {apexMessages as zhApex} from '@/i18n/locales/zh-CN/apex.ts';
import {apexMessages as enApex} from '@/i18n/locales/en-US/apex.ts';

const read = (path: string) => readFileSync(new URL(`../../../../../../${path}`, import.meta.url), 'utf8');
const dialog = read('src/components/game/apex/history/ApexSyncAccountsDialog.vue');
const store = read('src/stores/game/apex/actions_launch.ts');

describe('apex sync accounts selection', () => {
  it('lists one checkbox per source launch option, all checked on open', () => {
    expect(dialog).toContain('splitApexLaunchSyncItems(sourceLaunchOptions.value)');
    expect(dialog).toMatch(/v-for="\(item, index\) in sourceItems"[\s\S]*?v-model="selectedItemIndices"/);
    expect(dialog).toMatch(/selectedKeys\.value = otherAccounts\.value\.map\(accountKey\);\s*toggleAllItems\(true\);/);
  });

  it('writes the whole string when all are checked and merges a partial selection', () => {
    expect(dialog).toContain('(current: string) => mergeApexLaunchSyncItems(current, items)');
    expect(dialog).toMatch(/allItemsSelected\.value \|\| !sourceItems\.value\.length\s*\? sourceLaunchOptions\.value/);
    expect(store).toContain('launchOptions(await getApexLaunchOption({id}))');
    expect(store).toContain('launchOptions(await getApexLaunchOptionEa({eaUserId}))');
  });

  it('defines the selection strings in both locales', () => {
    for (const locale of [zhApex, enApex]) {
      const strings = locale.apex.syncAccounts as Record<string, unknown>;
      for (const key of ['launchOptionsCount', 'partialHint']) {
        expect(typeof strings[key], key).toBe('string');
      }
    }
  });
});
