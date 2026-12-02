import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe, expect, it} from 'vitest';
import {apexMessages as zh} from '@/i18n/locales/zh-CN/apex.ts';
import {apexMessages as en} from '@/i18n/locales/en-US/apex.ts';

const dialog = readFileSync(
  resolve(__dirname, '../../../../../../src/components/game/apex/preset/ApexOnlinePresetsPanel.vue'),
  'utf8',
);

describe('Apex online presets login entry', () => {
  it('starts the shared login flow instead of only hinting at settings', () => {
    expect(dialog).toContain("import {useOnlineAccount} from '@/composables/useOnlineAccount.ts';");
    expect(dialog).toContain('const {account: shared_account, startLogin: start_login, refreshAccount: refresh_shared_account} = useOnlineAccount();');
    expect(dialog).not.toContain('online-presets-login-hint');
    // 工具栏发布、「我的发布」空状态、评论区各一个入口。
    expect(dialog.match(/@click="start_login"/g)?.length).toBe(3);
  });

  it('labels the publish login action in both locales', () => {
    expect(JSON.stringify(zh)).toContain('登录后发布');
    expect(JSON.stringify(en)).toContain('Sign in to publish');
  });
});
