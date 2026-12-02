import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe, expect, it} from 'vitest';
import {apexLaunchMessages as zhLaunch} from '@/i18n/locales/zh-CN/apex-launch.ts';
import {apexLaunchMessages as enLaunch} from '@/i18n/locales/en-US/apex-launch.ts';

const source = readFileSync(
  resolve(__dirname, '../../../../../../src/components/game/apex/preset/ApexQuickPresetDialog.vue'),
  'utf8',
);

describe('Apex quick preset option hover text', () => {
  it('shows the option description with a trailing right-click hint', () => {
    expect(source).not.toContain("apexLaunchOptions.ui.rightClickTip");
    expect(source).toMatch(/return text \? `\$\{text\}\n\$\{more\}` : more;/);
    for (const hover of ['launch_option_hover(opt)', 'reticle_hover()', 'video_option_hover(opt)', 'game_setting_hover(opt[0])']) {
      expect(source).toContain(`:title="${hover}"`);
    }
  });

  it('defines the right-click hint in both locales', () => {
    expect(JSON.stringify(zhLaunch)).toContain('右键查看更多');
    expect(JSON.stringify(enLaunch)).toContain('Right-click for more');
  });
});
