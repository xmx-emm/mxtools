import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {apexMessages as zhApex} from '@/i18n/locales/zh-CN/apex.ts';
import {apexMessages as enApex} from '@/i18n/locales/en-US/apex.ts';

const dialog = readFileSync(
  new URL('../../../../../../src/components/game/apex/preset/ApexQuickPresetDialog.vue', import.meta.url),
  'utf8',
);

describe('quick preset apply-to-all-accounts option', () => {
  it('lives at the bottom of the target account menu', () => {
    const menu = dialog.match(/<v-menu location="bottom start"[\s\S]*?<\/v-menu>/);
    expect(menu, 'account menu').not.toBeNull();
    const accounts = menu![0].indexOf('v-for="account in apex_store.apex_accounts"');
    const option = menu![0].indexOf('v-model="apply_to_all_accounts"');
    expect(accounts).toBeGreaterThan(-1);
    expect(option).toBeGreaterThan(accounts);
    expect(dialog.match(/v-model="apply_to_all_accounts"/g)).toHaveLength(1);
  });

  it('keeps the menu open while toggling and only offers it with other accounts', () => {
    expect(dialog).toMatch(/<template v-if="other_accounts\.length">[\s\S]*?<div class="quick-preset-all-accounts-row" @click\.stop>/);
  });

  it('marks the trigger when all users are selected', () => {
    expect(dialog).toContain('v-if="apply_to_all_accounts && other_accounts.length"');
    for (const locale of [zhApex, enApex]) {
      expect(typeof (locale.apexQuickPreset as Record<string, unknown>).applyAllAccountsBadge).toBe('string');
    }
  });
});
